import { Router } from "express";
import { db } from "@workspace/db";
import { obdConfigTable } from "@workspace/db/schema";
import { requireSuperadmin } from "../middleware/auth.js";

const router = Router();

// Get OBD config (superadmin only)
router.get("/obd-config", requireSuperadmin, async (_req, res) => {
  try {
    const configs = await db.select().from(obdConfigTable).limit(1);
    if (configs.length === 0) {
      res.status(404).json({ error: "Configuration OBD non trouvée" });
      return;
    }
    res.json(configs[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Update OBD config (superadmin only)
router.put("/obd-config", requireSuperadmin, async (req, res) => {
  try {
    const {
      cableName,
      cableModel,
      adapterType,
      baseLat,
      baseLng,
      baseAddress,
      settings,
    } = req.body;

    const configs = await db.select().from(obdConfigTable).limit(1);

    const updateData: any = { updatedAt: new Date() };
    if (cableName !== undefined) updateData.cableName = cableName;
    if (cableModel !== undefined) updateData.cableModel = cableModel;
    if (adapterType !== undefined) updateData.adapterType = adapterType;
    if (baseLat !== undefined) updateData.baseLat = baseLat;
    if (baseLng !== undefined) updateData.baseLng = baseLng;
    if (baseAddress !== undefined) updateData.baseAddress = baseAddress;
    if (settings !== undefined) updateData.settings = settings;

    let config;
    if (configs.length === 0) {
      const [created] = await db
        .insert(obdConfigTable)
        .values({
          cableName: cableName || "ELM327",
          cableModel: cableModel || "v2.1",
          adapterType: adapterType || "Bluetooth",
          baseLat,
          baseLng,
          baseAddress,
          settings,
        })
        .returning();
      config = created;
    } else {
      const { eq } = await import("drizzle-orm");
      const [updated] = await db
        .update(obdConfigTable)
        .set(updateData)
        .where(eq(obdConfigTable.id, configs[0].id))
        .returning();
      config = updated;
    }

    res.json(config);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
