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
<body style="font-family: 'Exo 2', -apple-system, BlinkMacSystemFont, sans-serif; background: #f7f5f3; margin: 0; padding: 32px 16px;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
    <div style="background: #0d0d0d; padding: 32px; text-align: center;">
      <h1 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase;">
        <span style="color: #ffffff;">Diag</span><span style="color: #CE1126;">Auto</span>
      </h1>
      <p style="color: rgba(255,255,255,0.3); margin: 6px 0 0; font-size: 9px; letter-spacing: 3px; text-transform: uppercase;">Diagnostics IA</p>
    </div>
    <div style="padding: 32px;">
      <h2 style="color: #171717; font-size: 20px; margin: 0 0 8px;">Votre diagnostic est confirmé</h2>
      <p style="color: #666; margin: 0 0 24px; font-size: 15px;">Bonjour ${data.customerName},</p>
      <p style="color: #666; margin: 0 0 24px; font-size: 15px;">Votre rendez-vous de diagnostic OBD a bien été enregistré. Voici le récapitulatif :</p>

      <div style="background: #f7f5f3; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 6px 0; color: #999; font-size: 14px; width: 40%;">Véhicule</td><td style="padding: 6px 0; color: #171717; font-size: 14px; font-weight: 600;">${data.vehicleYear} ${data.vehicleMake} ${data.vehicleModel}</td></tr>
          <tr><td style="padding: 6px 0; color: #999; font-size: 14px;">Date prévue</td><td style="padding: 6px 0; color: #171717; font-size: 14px; font-weight: 600;">${formatDate(data.scheduledAt)}</td></tr>
          <tr><td style="padding: 6px 0; color: #999; font-size: 14px;">Adresse</td><td style="padding: 6px 0; color: #171717; font-size: 14px; font-weight: 600;">${data.customerAddress}</td></tr>
          <tr><td style="padding: 6px 0; color: #999; font-size: 14px;">Montant réglé</td><td style="padding: 6px 0; color: #CE1126; font-size: 15px; font-weight: 700;">${formatPrice(data.priceEuroCents)}</td></tr>
        </table>
      </div>

      <p style="color: #666; font-size: 14px; margin: 0 0 8px;">Notre technicien se déplacera à votre adresse avec le matériel OBD nécessaire.</p>
      <p style="color: #666; font-size: 14px; margin: 0 0 24px;">Référence dossier : <strong style="color: #171717;">${data.appointmentId.slice(0, 8).toUpperCase()}</strong></p>

      <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">
      <p style="color: #999; font-size: 12px; margin: 0; text-align: center;">DiagAuto — Diagnostics automobiles IA<br>Pour toute question, contactez-nous.</p>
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
<body style="font-family: 'Exo 2', -apple-system, BlinkMacSystemFont, sans-serif; background: #f7f5f3; margin: 0; padding: 32px 16px;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
    <div style="background: #0d0d0d; padding: 32px; text-align: center;">
      <h1 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase;">
        <span style="color: #ffffff;">Diag</span><span style="color: #CE1126;">Auto</span>
      </h1>
      <p style="color: rgba(255,255,255,0.3); margin: 6px 0 0; font-size: 9px; letter-spacing: 3px; text-transform: uppercase;">Diagnostics IA</p>
    </div>
    <div style="padding: 32px;">
      <h2 style="color: #171717; font-size: 20px; margin: 0 0 16px;">Paiement confirmé</h2>
      <p style="color: #666; font-size: 15px; margin: 0 0 16px;">Bonjour ${data.customerName}, votre paiement de <strong style="color: #CE1126;">${formatPrice(data.priceEuroCents)}</strong> a bien été reçu.</p>
      <p style="color: #666; font-size: 14px; margin: 0 0 24px;">Diagnostic pour : <strong>${data.vehicleYear} ${data.vehicleMake} ${data.vehicleModel}</strong></p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">
      <p style="color: #999; font-size: 12px; margin: 0; text-align: center;">DiagAuto — Merci pour votre confiance.</p>
    </div>
  </div>
</body>
</html>`,
    });
  } catch (err) {
    console.error("Failed to send payment confirmation email:", err);
  }
}
