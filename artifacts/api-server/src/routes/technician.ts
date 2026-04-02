import { Router } from "express";
import { db } from "@workspace/db";
import { appointmentsTable, obdConfigTable } from "@workspace/db/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { haversineDistanceKm } from "../lib/pricing.js";

const router = Router();

// Get today's appointments for current technician
router.get(
  "/technician/appointments",
  requireAuth,
  requireRole("technician", "admin", "superadmin"),
  async (req, res) => {
    try {
      const userId = req.session.userId!;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      const data = await db
        .select()
        .from(appointmentsTable)
        .where(
          and(
            eq(appointmentsTable.technicianId, userId),
            gte(appointmentsTable.scheduledAt, today),
            lte(appointmentsTable.scheduledAt, tomorrow),
          ),
        )
        .orderBy(appointmentsTable.scheduledAt);

      res.json({
        data,
        total: data.length,
        page: 1,
        limit: data.length,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  },
);

// Get today's optimized route for technician
router.get(
  "/technician/route",
  requireAuth,
  requireRole("technician", "admin", "superadmin"),
  async (req, res) => {
    try {
      const userId = req.session.userId!;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      const appointments = await db
        .select()
        .from(appointmentsTable)
        .where(
          and(
            eq(appointmentsTable.technicianId, userId),
            gte(appointmentsTable.scheduledAt, today),
            lte(appointmentsTable.scheduledAt, tomorrow),
          ),
        )
        .orderBy(appointmentsTable.scheduledAt);

      // Get base location
      const configs = await db.select().from(obdConfigTable).limit(1);
      const config = configs[0];

      // Calculate total distance (simple sequential route)
      let totalDistanceKm = 0;
      let prevLat = config?.baseLat || 48.8566;
      let prevLng = config?.baseLng || 2.3522;

      const appointmentsWithOrder = appointments.map((apt, index) => {
        if (apt.customerLat && apt.customerLng) {
          const dist = haversineDistanceKm(
            prevLat,
            prevLng,
            apt.customerLat,
            apt.customerLng,
          );
          totalDistanceKm += dist;
          prevLat = apt.customerLat;
          prevLng = apt.customerLng;
        }
        return { ...apt, order: index + 1 };
      });

      res.json({
        appointments: appointmentsWithOrder,
        totalDistanceKm: Math.round(totalDistanceKm * 10) / 10,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  },
);

export default router;
