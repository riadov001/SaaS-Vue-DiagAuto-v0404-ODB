import { Router } from "express";
import { db } from "@workspace/db";
import { timeclockEntriesTable, appointmentsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

// Clock in
router.post(
  "/timeclock/clock-in",
  requireAuth,
  requireRole("technician", "admin", "superadmin"),
  async (req, res) => {
    try {
      const { appointmentId } = req.body;
      const technicianId = req.session.userId!;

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

      if (appointment.technicianId && appointment.technicianId !== technicianId) {
        res.status(403).json({ error: "Ce rendez-vous n'est pas assigné à ce technicien" });
        return;
      }

      const existing = await db
        .select()
        .from(timeclockEntriesTable)
        .where(
          and(
            eq(timeclockEntriesTable.technicianId, technicianId),
            eq(timeclockEntriesTable.appointmentId, appointmentId),
          ),
        )
        .limit(1);

      if (existing.length > 0) {
        // Update clock-in time
        const { eq: eqDrizzle } = await import("drizzle-orm");
        const [updated] = await db
          .update(timeclockEntriesTable)
          .set({ clockedInAt: new Date(), clockedOutAt: null, durationMinutes: null })
          .where(eqDrizzle(timeclockEntriesTable.id, existing[0].id))
          .returning();

        // Update appointment status to in_progress
        await db
          .update(appointmentsTable)
          .set({ status: "in_progress" })
          .where(eq(appointmentsTable.id, appointmentId));

        res.json(updated);
        return;
      }

      const [entry] = await db
        .insert(timeclockEntriesTable)
        .values({
          technicianId,
          appointmentId,
          clockedInAt: new Date(),
        })
        .returning();

      // Update appointment status to in_progress
      await db
        .update(appointmentsTable)
        .set({ status: "in_progress" })
        .where(eq(appointmentsTable.id, appointmentId));

      res.json(entry);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  },
);

// Clock out
router.post(
  "/timeclock/clock-out",
  requireAuth,
  requireRole("technician", "admin", "superadmin"),
  async (req, res) => {
    try {
      const { appointmentId } = req.body;
      const technicianId = req.session.userId!;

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

      if (appointment.technicianId && appointment.technicianId !== technicianId) {
        res.status(403).json({ error: "Ce rendez-vous n'est pas assigné à ce technicien" });
        return;
      }

      const [existing] = await db
        .select()
        .from(timeclockEntriesTable)
        .where(
          and(
            eq(timeclockEntriesTable.technicianId, technicianId),
            eq(timeclockEntriesTable.appointmentId, appointmentId),
          ),
        )
        .limit(1);

      if (!existing) {
        res.status(404).json({ error: "Pointage non trouvé" });
        return;
      }

      const clockedOut = new Date();
      let durationMinutes: number | null = null;
      if (existing.clockedInAt) {
        durationMinutes = Math.round(
          (clockedOut.getTime() - existing.clockedInAt.getTime()) / 60000,
        );
      }

      const [updated] = await db
        .update(timeclockEntriesTable)
        .set({ clockedOutAt: clockedOut, durationMinutes })
        .where(eq(timeclockEntriesTable.id, existing.id))
        .returning();

      // Update appointment status to completed
      await db
        .update(appointmentsTable)
        .set({ status: "completed" })
        .where(eq(appointmentsTable.id, appointmentId));

      res.json(updated);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  },
);

// Get timeclock status for appointment
router.get(
  "/timeclock/status/:appointmentId",
  requireAuth,
  async (req, res) => {
    try {
      const technicianId = req.session.userId!;

      const [entry] = await db
        .select()
        .from(timeclockEntriesTable)
        .where(
          and(
            eq(timeclockEntriesTable.technicianId, technicianId),
            eq(timeclockEntriesTable.appointmentId, String(req.params["appointmentId"])),
          ),
        )
        .limit(1);

      if (!entry) {
        res.status(404).json({ error: "Pointage non trouvé" });
        return;
      }

      res.json(entry);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  },
);

export default router;
