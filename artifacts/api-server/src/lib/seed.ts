// Default seed: superadmin, one technician, one OBD config
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import {
  usersTable,
  obdConfigTable,
} from "@workspace/db/schema";
import { eq, count } from "drizzle-orm";
import { logger } from "./logger.js";

export async function runSeed(): Promise<void> {
  try {
    // Check if superadmin already exists
    const existing = await db
      .select({ count: count() })
      .from(usersTable)
      .where(eq(usersTable.role, "superadmin"));

    if (existing[0].count > 0) {
      logger.info("Seed already applied, skipping");
      return;
    }

    const hashedAdmin = await bcrypt.hash("Admin123!", 10);
    const hashedTech = await bcrypt.hash("Tech123!", 10);

    // Create superadmin
    await db.insert(usersTable).values({
      email: "admin@diagauto.fr",
      passwordHash: hashedAdmin,
      name: "Administrateur",
      role: "superadmin",
    });

    // Create a technician
    await db.insert(usersTable).values({
      email: "tech@diagauto.fr",
      passwordHash: hashedTech,
      name: "Jean Dupont",
      phone: "+33 6 12 34 56 78",
      role: "technician",
    });

    // Create default OBD config
    const configCount = await db
      .select({ count: count() })
      .from(obdConfigTable);
    if (configCount[0].count === 0) {
      await db.insert(obdConfigTable).values({
        cableName: "ELM327",
        cableModel: "v2.1",
        adapterType: "Bluetooth",
        baseAddress: "Paris, France",
        baseLat: 48.8566,
        baseLng: 2.3522,
      });
    }

    logger.info("Seed applied: superadmin@diagauto.fr / Admin123!, tech@diagauto.fr / Tech123!");
  } catch (err) {
    logger.error({ err }, "Seed failed");
  }
}
