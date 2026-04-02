import { Router } from "express";
import { db } from "@workspace/db";
import {
  interventionSheetsTable,
  appointmentsTable,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

type SheetRow = typeof interventionSheetsTable.$inferSelect;

// Checks whether the current user is allowed to access an intervention sheet
// Admins/superadmins: unrestricted. Technicians: only their assigned appointments.
// Customers: no access.
async function canAccessSheet(
  sheetOrAppointmentId: string,
  byAppointmentId: boolean,
  role: string | undefined,
  userId: string,
): Promise<boolean> {
  if (role === "superadmin" || role === "admin") return true;
  if (role !== "technician") return false;

  const appointmentId = byAppointmentId
    ? sheetOrAppointmentId
    : (
        await db
          .select({ appointmentId: interventionSheetsTable.appointmentId })
          .from(interventionSheetsTable)
          .where(eq(interventionSheetsTable.id, sheetOrAppointmentId))
          .limit(1)
      )[0]?.appointmentId;

  if (!appointmentId) return false;

  const [appt] = await db
    .select({ technicianId: appointmentsTable.technicianId })
    .from(appointmentsTable)
    .where(eq(appointmentsTable.id, appointmentId))
    .limit(1);

  return appt?.technicianId === userId;
}

// List intervention sheets — admin/superadmin see all; technicians see their own
router.get("/intervention-sheets", requireAuth, async (req, res) => {
  try {
    const role = req.session.userRole;
    const userId = req.session.userId!;

    if (role === "customer") {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }

    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
    const offset = (page - 1) * limit;

    const baseQuery = db
      .select({ sheet: interventionSheetsTable })
      .from(interventionSheetsTable)
      .innerJoin(
        appointmentsTable,
        eq(interventionSheetsTable.appointmentId, appointmentsTable.id),
      );

    const data = await (role === "technician"
      ? baseQuery.where(eq(appointmentsTable.technicianId, userId)).limit(limit).offset(offset)
      : baseQuery.limit(limit).offset(offset));

    res.json({
      data: data.map((d) => d.sheet),
      total: data.length,
      page,
      limit,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Get intervention sheet by ID
router.get("/intervention-sheets/:id", requireAuth, async (req, res) => {
  try {
    const role = req.session.userRole;
    const userId = req.session.userId!;

    const allowed = await canAccessSheet(String(req.params["id"]), false, role, userId);
    if (!allowed) {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }

    const [sheet] = await db
      .select()
      .from(interventionSheetsTable)
      .where(eq(interventionSheetsTable.id, String(req.params["id"])))
      .limit(1);

    if (!sheet) {
      res.status(404).json({ error: "Fiche d'intervention non trouvée" });
      return;
    }

    res.json(sheet);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Create or upsert intervention sheet — admin/superadmin/technician only
router.post("/intervention-sheets", requireAuth, async (req, res) => {
  try {
    const role = req.session.userRole;
    const userId = req.session.userId!;

    const { appointmentId, obdCodes, technicianNotes, vehicleCondition, recommendations, aiAnalysis } =
      req.body;

    if (!appointmentId) {
      res.status(400).json({ error: "appointmentId requis" });
      return;
    }

    const allowed = await canAccessSheet(appointmentId as string, true, role, userId);
    if (!allowed) {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }

    const existing = await db
      .select()
      .from(interventionSheetsTable)
      .where(eq(interventionSheetsTable.appointmentId, appointmentId as string))
      .limit(1);

    if (existing.length > 0) {
      type SheetUpdate = Partial<Pick<SheetRow, "obdCodes" | "technicianNotes" | "vehicleCondition" | "recommendations" | "aiAnalysis">>;
      const updateData: SheetUpdate = {};
      if (obdCodes !== undefined) updateData.obdCodes = obdCodes as string | null;
      if (technicianNotes !== undefined) updateData.technicianNotes = technicianNotes as string | null;
      if (vehicleCondition !== undefined) updateData.vehicleCondition = vehicleCondition as string | null;
      if (recommendations !== undefined) updateData.recommendations = recommendations as string | null;
      if (aiAnalysis !== undefined) updateData.aiAnalysis = aiAnalysis as string | null;
      const [updated] = await db
        .update(interventionSheetsTable)
        .set(updateData)
        .where(eq(interventionSheetsTable.id, existing[0].id))
        .returning();
      res.json(updated);
      return;
    }

    const [sheet] = await db
      .insert(interventionSheetsTable)
      .values({
        appointmentId: appointmentId as string,
        obdCodes: (obdCodes as string | undefined) ?? null,
        technicianNotes: (technicianNotes as string | undefined) ?? null,
        vehicleCondition: (vehicleCondition as string | undefined) ?? null,
        recommendations: (recommendations as string | undefined) ?? null,
        aiAnalysis: (aiAnalysis as string | undefined) ?? null,
      })
      .returning();

    res.status(201).json(sheet);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Update intervention sheet — admin/superadmin/assigned technician only
router.put("/intervention-sheets/:id", requireAuth, async (req, res) => {
  try {
    const role = req.session.userRole;
    const userId = req.session.userId!;

    const allowed = await canAccessSheet(String(req.params["id"]), false, role, userId);
    if (!allowed) {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }

    const { obdCodes, technicianNotes, vehicleCondition, recommendations, completedAt, aiAnalysis } =
      req.body;

    type SheetUpdate = Partial<Pick<SheetRow, "obdCodes" | "technicianNotes" | "vehicleCondition" | "recommendations" | "aiAnalysis" | "completedAt">>;
    const updateData: SheetUpdate = {};
    if (obdCodes !== undefined) updateData.obdCodes = obdCodes as string | null;
    if (technicianNotes !== undefined) updateData.technicianNotes = technicianNotes as string | null;
    if (vehicleCondition !== undefined) updateData.vehicleCondition = vehicleCondition as string | null;
    if (recommendations !== undefined) updateData.recommendations = recommendations as string | null;
    if (aiAnalysis !== undefined) updateData.aiAnalysis = aiAnalysis as string | null;
    if (completedAt !== undefined)
      updateData.completedAt = completedAt ? new Date(completedAt as string) : null;

    const [updated] = await db
      .update(interventionSheetsTable)
      .set(updateData)
      .where(eq(interventionSheetsTable.id, String(req.params["id"])))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Fiche d'intervention non trouvée" });
      return;
    }

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
