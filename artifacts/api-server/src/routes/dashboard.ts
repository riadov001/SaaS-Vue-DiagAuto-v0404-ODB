import { Router } from "express";
import { db } from "@workspace/db";
import {
  appointmentsTable,
  invoicesTable,
  usersTable,
} from "@workspace/db/schema";
import { eq, count, sum, gte, and, desc } from "drizzle-orm";
import { requireAdminOrAbove } from "../middleware/auth.js";

const router = Router();

router.get("/dashboard/stats", requireAdminOrAbove, async (_req, res) => {
  try {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalResult,
      pendingResult,
      confirmedResult,
      completedResult,
      cancelledResult,
      paidResult,
      revenueMonthResult,
      totalRevenueResult,
      customersResult,
      techniciansResult,
    ] = await Promise.all([
      db.select({ count: count() }).from(appointmentsTable),
      db
        .select({ count: count() })
        .from(appointmentsTable)
        .where(eq(appointmentsTable.status, "pending")),
      db
        .select({ count: count() })
        .from(appointmentsTable)
        .where(eq(appointmentsTable.status, "confirmed")),
      db
        .select({ count: count() })
        .from(appointmentsTable)
        .where(eq(appointmentsTable.status, "completed")),
      db
        .select({ count: count() })
        .from(appointmentsTable)
        .where(eq(appointmentsTable.status, "cancelled")),
      db
        .select({ count: count() })
        .from(appointmentsTable)
        .where(eq(appointmentsTable.status, "paid")),
      db
        .select({ total: sum(invoicesTable.amountCents) })
        .from(invoicesTable)
        .where(gte(invoicesTable.issuedAt, firstOfMonth)),
      db
        .select({ total: sum(invoicesTable.amountCents) })
        .from(invoicesTable),
      db
        .select({ count: count() })
        .from(usersTable)
        .where(eq(usersTable.role, "customer")),
      db
        .select({ count: count() })
        .from(usersTable)
        .where(eq(usersTable.role, "technician")),
    ]);

    res.json({
      totalAppointments: totalResult[0].count,
      pendingAppointments: pendingResult[0].count,
      confirmedAppointments: confirmedResult[0].count + paidResult[0].count,
      completedAppointments: completedResult[0].count,
      cancelledAppointments: cancelledResult[0].count,
      revenueThisMonthCents: parseInt(revenueMonthResult[0].total || "0"),
      totalRevenueCents: parseInt(totalRevenueResult[0].total || "0"),
      totalCustomers: customersResult[0].count,
      activeTechnicians: techniciansResult[0].count,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get(
  "/dashboard/recent-appointments",
  requireAdminOrAbove,
  async (req, res) => {
    try {
      const limit = Math.min(50, parseInt(req.query.limit as string) || 10);

      const data = await db
        .select()
        .from(appointmentsTable)
        .orderBy(desc(appointmentsTable.createdAt))
        .limit(limit);

      res.json({
        data,
        total: data.length,
        page: 1,
        limit,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  },
);

export default router;
