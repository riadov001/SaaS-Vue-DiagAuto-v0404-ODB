import { Router } from "express";
import { db } from "@workspace/db";
import { obdConfigTable } from "@workspace/db/schema";
import { geocodeAddress } from "../lib/geocoding.js";
import { calculatePrice, haversineDistanceKm } from "../lib/pricing.js";

const router = Router();

router.post("/pricing/calculate", async (req, res) => {
  try {
    const { customerAddress } = req.body;
    if (!customerAddress) {
      res.status(400).json({ error: "Adresse requise" });
      return;
    }

    // Get base coordinates from OBD config
    const configs = await db.select().from(obdConfigTable).limit(1);
    const config = configs[0];

    // Geocode customer address
    const geoResult = await geocodeAddress(customerAddress);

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

    const breakdown = calculatePrice(distanceKm);

    res.json({
      priceEuroCents: breakdown.totalCents,
      distanceKm: Math.round(distanceKm * 10) / 10,
      customerLat,
      customerLng,
      breakdown,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur lors du calcul du prix" });
  }
});

export default router;
