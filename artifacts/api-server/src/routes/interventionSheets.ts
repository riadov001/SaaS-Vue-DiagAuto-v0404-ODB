import { Router } from "express";
import { db } from "@workspace/db";
import {
  interventionSheetsTable,
  appointmentsTable,
} from "@workspace/db/schema";
import { eq, desc, count, and } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// List intervention sheets
router.get("/intervention-sheets", requireAuth, async (req, res) => {
  try {
    const role = req.session.userRole;
    const userId = req.session.userId!;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
    const offset = (page - 1) * limit;

    // Join with appointments to filter by technician
    const data = await db
      .select({
        sheet: interventionSheetsTable,
      })
      .from(interventionSheetsTable)
      .innerJoin(
        appointmentsTable,
        eq(interventionSheetsTable.appointmentId, appointmentsTable.id),
      )
      .limit(limit)
      .offset(offset);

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
    const [sheet] = await db
      .select()
      .from(interventionSheetsTable)
      .where(eq(interventionSheetsTable.id, req.params.id))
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

// Create intervention sheet for an appointment
router.post("/intervention-sheets", requireAuth, async (req, res) => {
  try {
    const { appointmentId, obdCodes, technicianNotes, vehicleCondition, recommendations, aiAnalysis } =
      req.body;

    if (!appointmentId) {
      res.status(400).json({ error: "appointmentId requis" });
      return;
    }

    // Upsert: if a sheet already exists for this appointment, update it
    const existing = await db
      .select()
      .from(interventionSheetsTable)
      .where(eq(interventionSheetsTable.appointmentId, appointmentId))
      .limit(1);

    if (existing.length > 0) {
      const updateData: any = {};
      if (obdCodes !== undefined) updateData.obdCodes = obdCodes;
      if (technicianNotes !== undefined) updateData.technicianNotes = technicianNotes;
      if (vehicleCondition !== undefined) updateData.vehicleCondition = vehicleCondition;
      if (recommendations !== undefined) updateData.recommendations = recommendations;
      if (aiAnalysis !== undefined) updateData.aiAnalysis = aiAnalysis;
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
        appointmentId,
        obdCodes: obdCodes || null,
        technicianNotes: technicianNotes || null,
        vehicleCondition: vehicleCondition || null,
        recommendations: recommendations || null,
        aiAnalysis: aiAnalysis || null,
      })
      .returning();

    res.status(201).json(sheet);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Update intervention sheet (technician fills results)
router.put("/intervention-sheets/:id", requireAuth, async (req, res) => {
  try {
    const { obdCodes, technicianNotes, vehicleCondition, recommendations, completedAt, aiAnalysis } =
      req.body;

    const updateData: any = {};
    if (obdCodes !== undefined) updateData.obdCodes = obdCodes;
    if (technicianNotes !== undefined) updateData.technicianNotes = technicianNotes;
    if (vehicleCondition !== undefined) updateData.vehicleCondition = vehicleCondition;
    if (recommendations !== undefined) updateData.recommendations = recommendations;
    if (aiAnalysis !== undefined) updateData.aiAnalysis = aiAnalysis;
    if (completedAt !== undefined)
      updateData.completedAt = completedAt ? new Date(completedAt) : null;

    const [updated] = await db
      .update(interventionSheetsTable)
      .set(updateData)
      .where(eq(interventionSheetsTable.id, req.params.id))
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
