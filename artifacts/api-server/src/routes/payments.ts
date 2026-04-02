import { Router } from "express";
import { db } from "@workspace/db";
import {
  appointmentsTable,
  invoicesTable,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  getUncachableStripeClient,
  getStripePublishableKey,
} from "../lib/stripe.js";
import { sendPaymentConfirmation } from "../lib/emails.js";

const router = Router();

router.get("/payments/stripe-key", async (_req, res) => {
  try {
    const publishableKey = await getStripePublishableKey();
    res.json({ publishableKey });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur lors de la récupération de la clé Stripe" });
  }
});

router.post("/payments/create-checkout", async (req, res) => {
  try {
    const { appointmentId } = req.body;
    if (!appointmentId) {
      res.status(400).json({ error: "appointmentId requis" });
      return;
    }

    const [appointment] = await db
      .select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.id, appointmentId))
      .limit(1);

    if (!appointment) {
      res.status(404).json({ error: "Rendez-vous non trouvé" });
      return;
    }

    if (appointment.status !== "pending") {
      res.status(400).json({ error: "Ce rendez-vous a déjà été payé" });
      return;
    }

    const stripe = await getUncachableStripeClient();

    const baseUrl = process.env.REPLIT_DEV_DOMAIN
      ? `https://${process.env.REPLIT_DEV_DOMAIN}`
      : "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "eur",
            unit_amount: appointment.priceEuroCents,
            product_data: {
              name: `Diagnostic OBD — ${appointment.vehicleYear} ${appointment.vehicleMake} ${appointment.vehicleModel}`,
              description: `Diagnostic à domicile • ${appointment.customerAddress}`,
            },
          },
          quantity: 1,
        },
      ],
      success_url: `${baseUrl}/paiement/succes?appointment=${appointmentId}`,
      cancel_url: `${baseUrl}/paiement/annule?appointment=${appointmentId}`,
      customer_email: appointment.customerEmail,
      metadata: {
        appointmentId: appointment.id,
      },
    });

    // Store session ID
    await db
      .update(appointmentsTable)
      .set({ stripeCheckoutSessionId: session.id })
      .where(eq(appointmentsTable.id, appointmentId));

    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur lors de la création du paiement" });
  }
});

export default router;
