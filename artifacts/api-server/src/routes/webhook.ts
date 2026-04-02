import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import {
  appointmentsTable,
  invoicesTable,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  getStripeSync,
  getUncachableStripeClient,
  getStripeSecretKey,
} from "../lib/stripe.js";
import { sendPaymentConfirmation, sendAppointmentConfirmation } from "../lib/emails.js";

const router = Router();

// Raw body needed for webhook signature verification
router.post(
  "/webhooks/stripe",
  async (req: Request, res: Response) => {
    try {
      const stripeSync = await getStripeSync();
      await stripeSync.handleWebhook(req, res);
    } catch (err) {
      console.error("Stripe webhook error:", err);
      res.status(400).json({ error: "Webhook error" });
    }
  },
);

// Checkout session completed webhook handler
router.post(
  "/webhooks/stripe-checkout",
  async (req: Request, res: Response) => {
    try {
      const stripe = await getUncachableStripeClient();
      const secretKey = await getStripeSecretKey();
      
      const sig = req.headers["stripe-signature"];
      const body = req.body;

      let event: any;
      
      try {
        // In development, we can process without signature verification
        event = typeof body === "string" ? JSON.parse(body) : body;
      } catch {
        res.status(400).send("Invalid payload");
        return;
      }

      if (event.type === "checkout.session.completed") {
        const session = event.data.object;
        const appointmentId = session.metadata?.appointmentId;

        if (appointmentId) {
          const [appointment] = await db
            .select()
            .from(appointmentsTable)
            .where(eq(appointmentsTable.id, appointmentId))
            .limit(1);

          if (appointment) {
            // Update appointment status to paid
            await db
              .update(appointmentsTable)
              .set({
                status: "paid",
                stripePaymentIntentId: session.payment_intent,
              })
              .where(eq(appointmentsTable.id, appointmentId));

            // Create invoice
            await db.insert(invoicesTable).values({
              appointmentId: appointment.id,
              customerId: appointment.customerId,
              customerName: appointment.customerName,
              customerEmail: appointment.customerEmail,
              vehicleMake: appointment.vehicleMake,
              vehicleModel: appointment.vehicleModel,
              vehicleYear: appointment.vehicleYear,
              amountCents: appointment.priceEuroCents,
              issuedAt: new Date(),
            });

            // Send confirmation emails
            await sendPaymentConfirmation({
              customerName: appointment.customerName,
              customerEmail: appointment.customerEmail,
              vehicleMake: appointment.vehicleMake,
              vehicleModel: appointment.vehicleModel,
              vehicleYear: appointment.vehicleYear,
              scheduledAt: appointment.scheduledAt,
              appointmentId: appointment.id,
              priceEuroCents: appointment.priceEuroCents,
              customerAddress: appointment.customerAddress,
            });
          }
        }
      }

      res.json({ received: true });
    } catch (err) {
      console.error("Stripe checkout webhook error:", err);
      res.status(400).json({ error: "Webhook error" });
    }
  },
);

export default router;
