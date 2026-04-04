import Stripe from "stripe";
import type { StripeSync as StripeSyncType } from "stripe-replit-sync";

interface ConnectionSettings {
  settings: {
    publishable: string;
    secret: string;
  };
}

async function getCredentialsFromConnector(): Promise<{
  publishableKey: string;
  secretKey: string;
} | null> {
  try {
    const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
    const xReplitToken = process.env.REPL_IDENTITY
      ? "repl " + process.env.REPL_IDENTITY
      : process.env.WEB_REPL_RENEWAL
        ? "depl " + process.env.WEB_REPL_RENEWAL
        : null;

    if (!hostname || !xReplitToken) return null;

    const isProduction = process.env.REPLIT_DEPLOYMENT === "1";
    const targetEnvironment = isProduction ? "production" : "development";

    const url = new URL(`https://${hostname}/api/v2/connection`);
    url.searchParams.set("include_secrets", "true");
    url.searchParams.set("connector_names", "stripe");
    url.searchParams.set("environment", targetEnvironment);

    const response = await fetch(url.toString(), {
      headers: {
        Accept: "application/json",
        "X-Replit-Token": xReplitToken,
      },
    });

    const data = (await response.json()) as { items?: ConnectionSettings[] };
    const settings = data.items?.[0];

    if (settings?.settings.publishable && settings?.settings.secret) {
      return {
        publishableKey: settings.settings.publishable,
        secretKey: settings.settings.secret,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function getCredentials(): Promise<{
  publishableKey: string;
  secretKey: string;
}> {
  // Try Replit connector first
  const connectorCreds = await getCredentialsFromConnector();
  if (connectorCreds) return connectorCreds;

  // Fall back to direct environment variables
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY ?? "";

  if (!secretKey) {
    throw new Error(
      "Stripe not configured. Set STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY environment variables, or connect via the Stripe integration.",
    );
  }

  return { secretKey, publishableKey };
}

// WARNING: Never cache this client.
export async function getUncachableStripeClient() {
  const { secretKey } = await getCredentials();
  return new Stripe(secretKey, {
    apiVersion: "2025-11-17.clover",
  });
}

export async function getStripePublishableKey() {
  const { publishableKey } = await getCredentials();
  return publishableKey;
}

export async function getStripeSecretKey() {
  const { secretKey } = await getCredentials();
  return secretKey;
}

// StripeSync singleton for webhook processing
let stripeSync: StripeSyncType | null = null;

export async function getStripeSync(): Promise<StripeSyncType> {
  if (!stripeSync) {
    const { StripeSync } = await import("stripe-replit-sync");
    const secretKey = await getStripeSecretKey();
    stripeSync = new StripeSync({
      poolConfig: {
        connectionString: process.env.DATABASE_URL!,
        max: 2,
      },
      stripeSecretKey: secretKey,
    });
  }
  return stripeSync;
}
