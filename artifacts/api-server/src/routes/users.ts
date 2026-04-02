import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, userRoleEnum } from "@workspace/db/schema";
import { eq, and, count } from "drizzle-orm";
import type { InferSelectModel } from "drizzle-orm";
import type { SQL } from "drizzle-orm/sql";
import {
  requireAuth,
  requireAdminOrAbove,
  requireSuperadmin,
} from "../middleware/auth.js";

type DbUser = InferSelectModel<typeof usersTable>;
type UserRole = (typeof userRoleEnum.enumValues)[number];

const router = Router();

function sanitizeUser(u: DbUser) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    phone: u.phone,
    role: u.role,
    stripeCustomerId: u.stripeCustomerId,
    createdAt: u.createdAt,
  };
}

// List all users (superadmin only)
router.get("/users", requireSuperadmin, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [];
    if (req.query.role) {
      const role = req.query.role as UserRole;
      conditions.push(eq(usersTable.role, role));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [data, totalResult] = await Promise.all([
      db.select().from(usersTable).where(whereClause).limit(limit).offset(offset),
      db.select({ count: count() }).from(usersTable).where(whereClause),
    ]);

    res.json({
      data: data.map(sanitizeUser),
      total: totalResult[0].count,
      page,
      limit,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// List technicians (admin/superadmin)
router.get("/users/technicians", requireAdminOrAbove, async (req, res) => {
  try {
    const data = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.role, "technician"));

    res.json({
      data: data.map(sanitizeUser),
      total: data.length,
      page: 1,
      limit: data.length,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Create user (superadmin only)
router.post("/users", requireSuperadmin, async (req, res) => {
  try {
    const { email, password, name, phone, role } = req.body as {
      email?: string;
      password?: string;
      name?: string;
      phone?: string;
      role?: UserRole;
    };
    if (!email || !password || !name || !role) {
      res.status(400).json({ error: "Champs obligatoires manquants" });
      return;
    }

    const existing = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email.toLowerCase()))
      .limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "Un compte existe déjà avec cet email" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await db
      .insert(usersTable)
      .values({ email: email.toLowerCase(), passwordHash, name, phone, role })
      .returning();

    res.status(201).json(sanitizeUser(user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Get user by ID (superadmin only)
router.get("/users/:id", requireSuperadmin, async (req, res) => {
  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, String(req.params["id"])))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: "Utilisateur non trouvé" });
      return;
    }

    res.json(sanitizeUser(user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Update user (superadmin only)
router.put("/users/:id", requireSuperadmin, async (req, res) => {
  try {
    const { email, name, phone, role, password } = req.body as {
      email?: string;
      name?: string;
      phone?: string;
      role?: UserRole;
      password?: string;
    };
    const updateData: Partial<Pick<DbUser, "email" | "name" | "phone" | "role" | "passwordHash">> = {};
    if (email !== undefined) updateData.email = email.toLowerCase();
    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (role !== undefined) updateData.role = role;
    if (password !== undefined) {
      updateData.passwordHash = await bcrypt.hash(password, 10);
    }

    const [updated] = await db
      .update(usersTable)
      .set(updateData)
      .where(eq(usersTable.id, String(req.params["id"])))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Utilisateur non trouvé" });
      return;
    }

    res.json(sanitizeUser(updated));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Delete user (superadmin only)
router.delete("/users/:id", requireSuperadmin, async (req, res) => {
  try {
    await db.delete(usersTable).where(eq(usersTable.id, String(req.params["id"])));
    res.json({ message: "Utilisateur supprimé" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

void requireAuth;

export default router;
