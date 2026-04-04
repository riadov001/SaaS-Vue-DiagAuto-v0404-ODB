import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import appointmentsRouter from "./appointments.js";
import paymentsRouter from "./payments.js";
import webhookRouter from "./webhook.js";
import usersRouter from "./users.js";
import invoicesRouter from "./invoices.js";
import interventionSheetsRouter from "./interventionSheets.js";
import obdConfigRouter from "./obdConfig.js";
import pricingRouter from "./pricing.js";
import aiRouter from "./ai.js";
import dashboardRouter from "./dashboard.js";
import technicianRouter from "./technician.js";
import timeclockRouter from "./timeclock.js";
import obdSimulatorRouter from "./obdSimulator.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(appointmentsRouter);
router.use(paymentsRouter);
router.use(usersRouter);
router.use(invoicesRouter);
router.use(interventionSheetsRouter);
router.use(obdConfigRouter);
router.use(pricingRouter);
router.use(aiRouter);
router.use(dashboardRouter);
router.use(technicianRouter);
router.use(timeclockRouter);
router.use(obdSimulatorRouter);

export { webhookRouter };
export default router;
