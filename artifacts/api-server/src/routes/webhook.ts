import express, { Router, type Request, type Response } from "express";
import type Stripe from "stripe";
import { db } from "@workspace/db";
import { appointmentsTable, invoicesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { getStripeSync } from "../lib/stripe.js";
import { sendPaymentConfirmation } from "../lib/emails.js";

const router = Router();
const rawBodyParser = express.raw({ type: "application/json" });

// Unified Stripe webhook handler — signature verified via stripe-replit-sync managed webhook
router.post(
  "/webhooks/stripe",
  rawBodyParser,
  async (req: Request, res: Response) => {
    const sig = req.headers["stripe-signature"];
    const rawBody = req.body as Buffer;

    if (!Buffer.isBuffer(rawBody) || rawBody.length === 0) {
      res.status(400).json({ error: "Corps de requête invalide" });
      return;
    }

    const sigHeader = Array.isArray(sig) ? sig[0] : sig;

    try {
      const stripeSync = await getStripeSync();
      // Verifies the Stripe signature using the managed webhook signing secret
      // stored in the database by findOrCreateManagedWebhook during startup
      await stripeSync.processWebhook(rawBody, sigHeader);
    } catch (err) {
      console.error("Stripe webhook signature verification failed:", err);
      res.status(400).json({ error: "Signature webhook invalide" });
      return;
    }

    // Signature verified — safe to parse and execute custom business logic
    let event: Stripe.Event;
    try {
      event = JSON.parse(rawBody.toString()) as Stripe.Event;
    } catch {
      res.status(400).json({ error: "Payload invalide" });
      return;
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const appointmentId = session.metadata?.appointmentId;

      if (appointmentId) {
        try {
          const [appointment] = await db
            .select()
            .from(appointmentsTable)
            .where(eq(appointmentsTable.id, appointmentId))
            .limit(1);

          if (appointment) {
            await db
              .update(appointmentsTable)
              .set({
                status: "paid",
                stripePaymentIntentId:
                  typeof session.payment_intent === "string"
                    ? session.payment_intent
                    : null,
              })
              .where(eq(appointmentsTable.id, appointmentId));

            // Idempotent invoice creation — skip if already exists
            const [existingInvoice] = await db
              .select()
              .from(invoicesTable)
              .where(eq(invoicesTable.appointmentId, appointmentId))
              .limit(1);

            if (!existingInvoice) {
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
            }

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
        } catch (err) {
          console.error("Error processing checkout.session.completed:", err);
        }
      }
    }

    res.json({ received: true });
  },
);

export default router;
