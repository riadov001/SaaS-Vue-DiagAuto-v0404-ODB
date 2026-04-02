// Email templates for DiagAuto
import { getUncachableResendClient } from "./resend.js";

interface AppointmentEmailData {
  customerName: string;
  customerEmail: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  scheduledAt?: Date | null;
  appointmentId: string;
  priceEuroCents: number;
  customerAddress: string;
}

function formatPrice(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",") + " €";
}

function formatDate(date?: Date | null): string {
  if (!date) return "À confirmer";
  return new Date(date).toLocaleDateString("fr-FR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export async function sendAppointmentConfirmation(
  data: AppointmentEmailData,
): Promise<void> {
  try {
    const { client, fromEmail } = await getUncachableResendClient();

    await client.emails.send({
      from: fromEmail,
      to: data.customerEmail,
      subject: `DiagAuto — Confirmation de votre rendez-vous de diagnostic`,
      html: `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="font-family: Inter, system-ui, sans-serif; background: #f4f7fb; margin: 0; padding: 32px 16px;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(11,45,94,0.10);">
    <div style="background: #1a3a6b; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">DiagAuto</h1>
      <p style="color: #a8c4e8; margin: 8px 0 0; font-size: 14px;">Diagnostic automobile à domicile</p>
    </div>
    <div style="padding: 32px;">
      <h2 style="color: #0e2754; font-size: 20px; margin: 0 0 8px;">Votre diagnostic est confirmé</h2>
      <p style="color: #4a5568; margin: 0 0 24px; font-size: 15px;">Bonjour ${data.customerName},</p>
      <p style="color: #4a5568; margin: 0 0 24px; font-size: 15px;">Votre rendez-vous de diagnostic OBD a bien été enregistré. Voici le récapitulatif :</p>

      <div style="background: #f4f7fb; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 6px 0; color: #6b7280; font-size: 14px; width: 40%;">Véhicule</td><td style="padding: 6px 0; color: #1a2e4e; font-size: 14px; font-weight: 600;">${data.vehicleYear} ${data.vehicleMake} ${data.vehicleModel}</td></tr>
          <tr><td style="padding: 6px 0; color: #6b7280; font-size: 14px;">Date prévue</td><td style="padding: 6px 0; color: #1a2e4e; font-size: 14px; font-weight: 600;">${formatDate(data.scheduledAt)}</td></tr>
          <tr><td style="padding: 6px 0; color: #6b7280; font-size: 14px;">Adresse</td><td style="padding: 6px 0; color: #1a2e4e; font-size: 14px; font-weight: 600;">${data.customerAddress}</td></tr>
          <tr><td style="padding: 6px 0; color: #6b7280; font-size: 14px;">Montant réglé</td><td style="padding: 6px 0; color: #1a6fba; font-size: 15px; font-weight: 700;">${formatPrice(data.priceEuroCents)}</td></tr>
        </table>
      </div>

      <p style="color: #4a5568; font-size: 14px; margin: 0 0 8px;">Notre technicien se déplacera à votre adresse avec le matériel OBD nécessaire.</p>
      <p style="color: #4a5568; font-size: 14px; margin: 0 0 24px;">Référence dossier : <strong style="color: #1a2e4e;">${data.appointmentId.slice(0, 8).toUpperCase()}</strong></p>

      <hr style="border: none; border-top: 1px solid #e5eaf3; margin: 24px 0;">
      <p style="color: #9ca3af; font-size: 12px; margin: 0; text-align: center;">DiagAuto — Service de diagnostic OBD à domicile<br>Pour toute question, contactez-nous.</p>
    </div>
  </div>
</body>
</html>`,
    });
  } catch (err) {
    console.error("Failed to send appointment confirmation email:", err);
  }
}

export async function sendPaymentConfirmation(
  data: AppointmentEmailData,
): Promise<void> {
  try {
    const { client, fromEmail } = await getUncachableResendClient();

    await client.emails.send({
      from: fromEmail,
      to: data.customerEmail,
      subject: `DiagAuto — Paiement reçu pour votre diagnostic`,
      html: `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"></head>
<body style="font-family: Inter, system-ui, sans-serif; background: #f4f7fb; margin: 0; padding: 32px 16px;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(11,45,94,0.10);">
    <div style="background: #1a3a6b; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;">DiagAuto</h1>
      <p style="color: #a8c4e8; margin: 8px 0 0; font-size: 14px;">Diagnostic automobile à domicile</p>
    </div>
    <div style="padding: 32px;">
      <h2 style="color: #0e2754; font-size: 20px; margin: 0 0 16px;">Paiement confirmé</h2>
      <p style="color: #4a5568; font-size: 15px; margin: 0 0 16px;">Bonjour ${data.customerName}, votre paiement de <strong style="color: #1a6fba;">${formatPrice(data.priceEuroCents)}</strong> a bien été reçu.</p>
      <p style="color: #4a5568; font-size: 14px; margin: 0 0 24px;">Diagnostic pour : <strong>${data.vehicleYear} ${data.vehicleMake} ${data.vehicleModel}</strong></p>
      <hr style="border: none; border-top: 1px solid #e5eaf3; margin: 24px 0;">
      <p style="color: #9ca3af; font-size: 12px; margin: 0; text-align: center;">DiagAuto — Merci pour votre confiance.</p>
    </div>
  </div>
</body>
</html>`,
    });
  } catch (err) {
    console.error("Failed to send payment confirmation email:", err);
  }
}
