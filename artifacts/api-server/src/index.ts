import app from "./app.js";
import { logger } from "./lib/logger.js";
import { runSeed } from "./lib/seed.js";
import { getStripeSync } from "./lib/stripe.js";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function initStripe(): Promise<void> {
  try {
    const { runMigrations } = await import("stripe-replit-sync");
    await runMigrations({ databaseUrl: process.env.DATABASE_URL! });
    logger.info("stripe-replit-sync migrations completed");

    const stripeSync = await getStripeSync();

    const baseUrl = process.env.REPLIT_DEV_DOMAIN
      ? `https://${process.env.REPLIT_DEV_DOMAIN}`
      : `http://localhost:${port}`;
    const webhookUrl = `${baseUrl}/api/webhooks/stripe`;

    await stripeSync.findOrCreateManagedWebhook(webhookUrl);
    logger.info({ webhookUrl }, "Stripe managed webhook registered");

    await stripeSync.syncBackfill();
    logger.info("Stripe backfill sync completed");
  } catch (err) {
    logger.error({ err }, "Stripe initialization failed (non-fatal)");
  }
}

app.listen(port, async (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // Run database seed first, then Stripe initialization
  await runSeed();
  await initStripe();
});
