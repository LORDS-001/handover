import "server-only";
import { connection } from "next/server";
import { getConfig } from "@/lib/config";
import { getDb } from "@/lib/db";
import type { Escrow } from "@/lib/escrow";
import { PLATFORM_FEE_RATE } from "@/lib/catalog";
import { ListingService } from "@/lib/listings";
import { allNotifiers, createInAppNotifier, Inbox } from "@/lib/notifications";
import { createOrderNotifier } from "@/lib/orders/notify";
import { OrderService } from "@/lib/orders/service";
import { PayoutService } from "@/lib/payouts";
import { PushService, pushSubject } from "@/lib/push";
import { UploadStore } from "@/lib/uploads";
import { createEscrow } from "@/lib/payments";

type Services = { orders: OrderService; escrow: Escrow; payouts: PayoutService; push: PushService; inbox: Inbox };
const globalForServices = globalThis as unknown as { __handoverServices?: Services };

/** Order service and payment rail, created once per process. No request-time guard: callers add their own. */
export function coreServices(): Services {
  if (!globalForServices.__handoverServices) {
    const config = getConfig();
    const db = getDb(config.DATABASE_PATH);
    const escrow = createEscrow(config, db);
    const push = new PushService(db, pushSubject(config.APP_URL));
    globalForServices.__handoverServices = {
      escrow,
      push,
      inbox: new Inbox(db),
      payouts: new PayoutService(db, escrow, {
        feeBps: Math.round(PLATFORM_FEE_RATE * 10_000),
        probeAmount: BigInt(10) ** BigInt(config.RUSD_DECIMALS),
      }),
      orders: new OrderService(db, escrow, config, Date.now, {
        reconcileSeeded: config.ESCROW_MODE === "simulated",
        notify: allNotifiers(createOrderNotifier(config, db), createInAppNotifier(db, push)),
      }),
    };
  }
  return globalForServices.__handoverServices;
}

/** Seller photos on disk. */
export function uploadStore() {
  const config = getConfig();
  return new UploadStore(getDb(config.DATABASE_PATH), config.UPLOADS_DIR);
}

/** Product and shop-profile writes for the signed-in seller. */
export function listingService() {
  const config = getConfig();
  const uploads = uploadStore();
  return new ListingService(
    getDb(config.DATABASE_PATH),
    { nairaPerUnit: config.NAIRA_PER_RUSD, decimals: config.RUSD_DECIMALS },
    (url, sellerId) => uploads.ownedBy(url, sellerId),
  );
}

/** Database only (no Fiber), deferred to request time. */
export async function database() {
  await connection();
  return getDb(getConfig().DATABASE_PATH);
}

/** Read-only page data: the database plus display settings the client needs. */
export async function pageData() {
  const db = await database();
  const config = getConfig();
  return {
    db,
    rusdDecimals: config.RUSD_DECIMALS,
    nairaPerRusd: config.NAIRA_PER_RUSD,
    holdHours: config.ORDER_HOLD_HOURS,
    /** True when payments are simulated, so the UI keeps its "Preview" labels. */
    simulated: config.ESCROW_MODE === "simulated",
  };
}

/**
 * Entry point for pages that touch the database or Fiber.
 *
 * better-sqlite3 is synchronous, so with cacheComponents on, Next.js would run
 * its queries at build time and bake the results into the static shell.
 * `await connection()` defers everything after it to request time.
 */
export async function services() {
  await connection();
  return coreServices();
}
