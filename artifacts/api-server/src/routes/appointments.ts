import { Router } from "express";
import { db } from "@workspace/db";
import {
  appointmentsTable,
  interventionSheetsTable,
  invoicesTable,
  usersTable,
  obdConfigTable,
} from "@workspace/db/schema";
import { eq, desc, and, count } from "drizzle-orm";
import { requireAuth, requireAdminOrAbove } from "../middleware/auth.js";
import { geocodeAddress } from "../lib/geocoding.js";
import { calculatePrice, haversineDistanceKm } from "../lib/pricing.js";
import { sendAppointmentConfirmation } from "../lib/emails.js";

const router = Router();

type AppointmentRow = typeof appointmentsTable.$inferSelect;

function sanitizeAppointment(a: AppointmentRow) {
  return {
    id: a.id,
    customerId: a.customerId,
    technicianId: a.technicianId,
    vehicleMake: a.vehicleMake,
    vehicleModel: a.vehicleModel,
    vehicleYear: a.vehicleYear,
    vehiclePlate: a.vehiclePlate,
    customerName: a.customerName,
    customerEmail: a.customerEmail,
    customerPhone: a.customerPhone,
    customerAddress: a.customerAddress,
    customerLat: a.customerLat,
    customerLng: a.customerLng,
    distanceKm: a.distanceKm,
    priceEuroCents: a.priceEuroCents,
    status: a.status,
    scheduledAt: a.scheduledAt,
    notes: a.notes,
    stripePaymentIntentId: a.stripePaymentIntentId,
    createdAt: a.createdAt,
  };
}

// List appointments
router.get("/appointments", requireAuth, async (req, res) => {
  try {
    const role = req.session.userRole;
    const userId = req.session.userId!;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
    const offset = (page - 1) * limit;

    const conditions = [];

    if (role === "customer") {
      conditions.push(eq(appointmentsTable.customerId, userId));
    } else if (role === "technician") {
      conditions.push(eq(appointmentsTable.technicianId, userId));
    }

    if (req.query.status) {
      const validStatuses = ["pending", "paid", "confirmed", "in_progress", "completed", "cancelled"] as const;
      type Status = typeof validStatuses[number];
      const status = req.query.status as string;
      if (validStatuses.includes(status as Status)) {
        conditions.push(eq(appointmentsTable.status, status as Status));
      }
    }
    if (req.query.technicianId && role !== "technician") {
      conditions.push(
        eq(appointmentsTable.technicianId, req.query.technicianId as string),
      );
    }

    const whereClause =
      conditions.length > 0 ? and(...conditions) : undefined;

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(appointmentsTable)
        .where(whereClause)
        .orderBy(desc(appointmentsTable.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: count() })
        .from(appointmentsTable)
        .where(whereClause),
    ]);

    res.json({
      data: data.map(sanitizeAppointment),
      total: totalResult[0].count,
      page,
      limit,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// My appointments (customer)
router.get("/appointments/my", requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const data = await db
      .select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.customerId, userId))
      .orderBy(desc(appointmentsTable.createdAt));

    res.json({
      data: data.map(sanitizeAppointment),
      total: data.length,
      page: 1,
      limit: data.length,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Create appointment (public) — price is always calculated server-side
router.post("/appointments", async (req, res) => {
  try {
    const {
      vehicleMake,
      vehicleModel,
      vehicleYear,
      vehiclePlate,
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      scheduledAt,
      notes,
    } = req.body;

    if (
      !vehicleMake ||
      !vehicleModel ||
      !vehicleYear ||
      !customerName ||
      !customerEmail ||
      !customerAddress
    ) {
      res.status(400).json({ error: "Champs obligatoires manquants" });
      return;
    }

    // Server-side price calculation — never trust client-provided price
    const configs = await db.select().from(obdConfigTable).limit(1);
    const config = configs[0];

    const geoResult = await geocodeAddress(customerAddress as string);
    let distanceKm = 0;
    let customerLat: number | null = null;
    let customerLng: number | null = null;

    if (geoResult) {
      customerLat = geoResult.lat;
      customerLng = geoResult.lng;
      if (config?.baseLat && config?.baseLng) {
        distanceKm = haversineDistanceKm(
          config.baseLat,
          config.baseLng,
          geoResult.lat,
          geoResult.lng,
        );
      }
    }

    const priceBreakdown = calculatePrice(distanceKm);
    const customerId = req.session?.userId ?? null;

    const [appointment] = await db
      .insert(appointmentsTable)
      .values({
        customerId,
        vehicleMake,
        vehicleModel,
        vehicleYear: parseInt(String(vehicleYear)),
        vehiclePlate,
        customerName,
        customerEmail: (customerEmail as string).toLowerCase(),
        customerPhone,
        customerAddress,
        customerLat,
        customerLng,
        distanceKm: Math.round(distanceKm * 10) / 10,
        scheduledAt: scheduledAt ? new Date(scheduledAt as string) : null,
        notes,
        priceEuroCents: priceBreakdown.totalCents,
        status: "pending",
      })
      .returning();

    // Create intervention sheet stub
    await db.insert(interventionSheetsTable).values({
      appointmentId: appointment.id,
    });

    // Send booking confirmation email (non-blocking)
    sendAppointmentConfirmation({
      customerName: appointment.customerName,
      customerEmail: appointment.customerEmail,
      vehicleMake: appointment.vehicleMake,
      vehicleModel: appointment.vehicleModel,
      vehicleYear: appointment.vehicleYear,
      scheduledAt: appointment.scheduledAt,
      appointmentId: appointment.id,
      priceEuroCents: appointment.priceEuroCents,
      customerAddress: appointment.customerAddress,
    }).catch((err) => console.error("Failed to send booking confirmation:", err));

    res.status(201).json(sanitizeAppointment(appointment));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Get appointment by ID
router.get("/appointments/:id", requireAuth, async (req, res) => {
  try {
    const id: string = String(req.params["id"]);
    const role = req.session.userRole;
    const userId = req.session.userId!;

    const [appointment] = await db
      .select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.id, id))
      .limit(1);

    if (!appointment) {
      res.status(404).json({ error: "Rendez-vous non trouvé" });
      return;
    }

    // Customers can only see their own appointments
    if (role === "customer" && appointment.customerId !== userId) {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }
    // Technicians can only see appointments assigned to them
    if (role === "technician" && appointment.technicianId !== userId) {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }

    // Fetch related data
    const [interventionSheet] = await db
      .select()
      .from(interventionSheetsTable)
      .where(eq(interventionSheetsTable.appointmentId, id))
      .limit(1);

    const [invoice] = await db
      .select()
      .from(invoicesTable)
      .where(eq(invoicesTable.appointmentId, id))
      .limit(1);

    let customer = null;
    let technician = null;

    if (appointment.customerId) {
      const [c] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, appointment.customerId))
        .limit(1);
      if (c) {
        customer = {
          id: c.id,
          email: c.email,
          name: c.name,
          phone: c.phone,
          role: c.role,
          createdAt: c.createdAt,
        };
      }
    }

    if (appointment.technicianId) {
      const [t] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, appointment.technicianId))
        .limit(1);
      if (t) {
        technician = {
          id: t.id,
          email: t.email,
          name: t.name,
          phone: t.phone,
          role: t.role,
          createdAt: t.createdAt,
        };
      }
    }

    res.json({
      ...sanitizeAppointment(appointment),
      customer,
      technician,
      interventionSheet: interventionSheet || null,
      invoice: invoice || null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Update appointment (admin/superadmin)
router.put("/appointments/:id", requireAdminOrAbove, async (req, res) => {
  try {
    const id: string = String(req.params["id"]);
    const { technicianId, status, scheduledAt, notes } = req.body;

    type UpdateData = Partial<Pick<AppointmentRow, "technicianId" | "status" | "scheduledAt" | "notes">>;
    const updateData: UpdateData = {};
    if (technicianId !== undefined) updateData.technicianId = technicianId as string | null;
    if (status !== undefined) updateData.status = status as AppointmentRow["status"];
    if (scheduledAt !== undefined)
      updateData.scheduledAt = scheduledAt ? new Date(scheduledAt as string) : null;
    if (notes !== undefined) updateData.notes = notes as string | null;

    const [updated] = await db
      .update(appointmentsTable)
      .set(updateData)
      .where(eq(appointmentsTable.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Rendez-vous non trouvé" });
      return;
    }

    res.json(sanitizeAppointment(updated));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Delete appointment (admin/superadmin)
router.delete("/appointments/:id", requireAdminOrAbove, async (req, res) => {
  try {
    const id: string = String(req.params["id"]);

    // Delete related records first to avoid foreign key constraint errors
    await db
      .delete(interventionSheetsTable)
      .where(eq(interventionSheetsTable.appointmentId, id));
    await db
      .delete(invoicesTable)
      .where(eq(invoicesTable.appointmentId, id));
    await db
      .delete(appointmentsTable)
      .where(eq(appointmentsTable.id, id));

    res.json({ message: "Rendez-vous supprimé" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
