import { Router } from "express";
import { requireSuperadmin } from "../middleware/auth.js";

const router = Router();

const mockOBDData = () => ({
  rpm: Math.floor(Math.random() * 5000),
  speed: Math.floor(Math.random() * 200),
  coolantTemp: Math.floor(Math.random() * 100),
  fuelLevel: Math.floor(Math.random() * 100),
});

router.get("/obd-data", requireSuperadmin, (_req, res) => {
  res.json(mockOBDData());
});

export default router;
