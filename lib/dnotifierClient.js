import { DNotifier } from "@dnotifier-realtime/dnotifier";

export const DEFAULT_USER_ID = "svc-workflow";

let clientPromise = null;
let cachedKey = "";

/**
 * Lazily create and authenticate a shared DNotifier HTTP client.
 */
export async function getClient() {
  const appId = process.env.DNOTIFIER_APP_ID;
  const secret = process.env.DNOTIFIER_SECRET;

  if (!appId || !secret) {
    throw new Error("DNOTIFIER_APP_ID or DNOTIFIER_SECRET is not configured");
  }

  const key = `${appId}:${secret}`;
  if (!clientPromise || cachedKey !== key) {
    cachedKey = key;
    clientPromise = (async () => {
      const client = new DNotifier({
        appId,
        secret,
        transport: "http",
        userId: DEFAULT_USER_ID,
      });
      await client.connect();
      return client;
    })().catch((err) => {
      clientPromise = null;
      throw err;
    });
  }

  return clientPromise;
}
