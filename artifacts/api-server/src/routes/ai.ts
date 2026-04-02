import { Router } from "express";
import { db } from "@workspace/db";
import { interventionSheetsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { analyzeObdCodes } from "../lib/ai.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/ai/analyze-obd", requireAuth, async (req, res) => {
  try {
    const { obdCodes, vehicleMake, vehicleModel, vehicleYear, mileage } =
      req.body;

    if (!obdCodes || !vehicleMake || !vehicleModel || !vehicleYear) {
      res.status(400).json({ error: "Champs obligatoires manquants" });
      return;
    }

    const result = await analyzeObdCodes({
      obdCodes,
      vehicleMake,
      vehicleModel,
      vehicleYear: parseInt(vehicleYear),
      mileage: mileage ? parseInt(mileage) : undefined,
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur lors de l'analyse OBD" });
  }
});

export default router;
