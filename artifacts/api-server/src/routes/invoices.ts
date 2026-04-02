import { Router } from "express";
import { db } from "@workspace/db";
import { invoicesTable, appointmentsTable } from "@workspace/db/schema";
import { eq, desc, and, count } from "drizzle-orm";
import { requireAuth, requireAdminOrAbove } from "../middleware/auth.js";

const router = Router();

// List invoices — admin/superadmin only, or customer seeing their own
router.get("/invoices", requireAuth, async (req, res) => {
  try {
    const role = req.session.userRole;
    const userId = req.session.userId!;

    // Technicians have no access to financial records
    if (role === "technician") {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }

    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
    const offset = (page - 1) * limit;

    const conditions = [];
    if (role === "customer") {
      conditions.push(eq(invoicesTable.customerId, userId));
    }
    if (req.query.customerId && role !== "customer") {
      conditions.push(eq(invoicesTable.customerId, req.query.customerId as string));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(invoicesTable)
        .where(whereClause)
        .orderBy(desc(invoicesTable.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: count() }).from(invoicesTable).where(whereClause),
    ]);

    res.json({
      data,
      total: totalResult[0].count,
      page,
      limit,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Get invoice by ID — admin/superadmin or the invoice's own customer
router.get("/invoices/:id", requireAuth, async (req, res) => {
  try {
    const role = req.session.userRole;
    const userId = req.session.userId!;

    if (role === "technician") {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }

    const [invoice] = await db
      .select()
      .from(invoicesTable)
      .where(eq(invoicesTable.id, String(req.params["id"])))
      .limit(1);

    if (!invoice) {
      res.status(404).json({ error: "Facture non trouvée" });
      return;
    }

    if (role === "customer" && invoice.customerId !== userId) {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }

    res.json(invoice);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Get invoice PDF (HTML for frontend rendering) — admin/superadmin or invoice owner
router.get("/invoices/:id/pdf", requireAuth, async (req, res) => {
  try {
    const role = req.session.userRole;
    const userId = req.session.userId!;

    if (role === "technician") {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }

    const [invoice] = await db
      .select()
      .from(invoicesTable)
      .where(eq(invoicesTable.id, String(req.params["id"])))
      .limit(1);

    if (!invoice) {
      res.status(404).json({ error: "Facture non trouvée" });
      return;
    }

    if (role === "customer" && invoice.customerId !== userId) {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }

    const formatPrice = (cents: number) =>
      (cents / 100).toFixed(2).replace(".", ",") + " €";

    const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Facture ${invoice.id.slice(0, 8).toUpperCase()} — DiagAuto</title>
  <style>
    body { font-family: 'Inter', system-ui, sans-serif; color: #1a2e4e; margin: 0; padding: 40px; background: white; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
    .logo { font-size: 28px; font-weight: 800; color: #1a3a6b; }
    .logo span { color: #2563eb; }
    .invoice-meta { text-align: right; }
    .invoice-meta h2 { font-size: 32px; font-weight: 700; color: #1a3a6b; margin: 0; }
    .invoice-meta p { color: #6b7280; margin: 4px 0; font-size: 14px; }
    .divider { border: none; border-top: 2px solid #e5eaf3; margin: 24px 0; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #f4f7fb; padding: 12px 16px; text-align: left; font-size: 13px; color: #6b7280; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
    td { padding: 12px 16px; font-size: 14px; border-bottom: 1px solid #f0f4f8; }
    .total-row td { font-weight: 700; font-size: 16px; color: #1a3a6b; background: #f4f7fb; }
    .footer { margin-top: 48px; color: #9ca3af; font-size: 12px; text-align: center; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">Diag<span>Auto</span></div>
      <p style="color: #6b7280; font-size: 14px; margin-top: 4px;">Diagnostic automobile à domicile</p>
    </div>
    <div class="invoice-meta">
      <h2>FACTURE</h2>
      <p>N° ${invoice.id.slice(0, 8).toUpperCase()}</p>
      <p>Date : ${new Date(invoice.issuedAt).toLocaleDateString("fr-FR")}</p>
    </div>
  </div>
  
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px;">
    <div>
      <h3 style="font-size: 13px; font-weight: 600; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 8px;">Client</h3>
      <p style="margin: 0; font-weight: 600;">${invoice.customerName}</p>
      <p style="margin: 0; color: #6b7280; font-size: 14px;">${invoice.customerEmail}</p>
    </div>
  </div>
  
  <hr class="divider">
  
  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th>Montant HT</th>
        <th>TVA (20%)</th>
        <th>Total TTC</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Diagnostic OBD — ${invoice.vehicleYear} ${invoice.vehicleMake} ${invoice.vehicleModel}</td>
        <td>${formatPrice(Math.round(invoice.amountCents / 1.2))}</td>
        <td>${formatPrice(invoice.amountCents - Math.round(invoice.amountCents / 1.2))}</td>
        <td>${formatPrice(invoice.amountCents)}</td>
      </tr>
      <tr class="total-row">
        <td colspan="3">Total TTC</td>
        <td>${formatPrice(invoice.amountCents)}</td>
      </tr>
    </tbody>
  </table>
  
  <div class="footer">
    <p>DiagAuto — Service de diagnostic OBD à domicile</p>
  </div>
</body>
</html>`;

    res.json({ html, invoice });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
