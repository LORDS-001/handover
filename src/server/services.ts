import "server-only";
import { connection } from "next/server";
import { getConfig } from "@/lib/config";
import { getDb } from "@/lib/db";
import { FiberEscrow } from "@/lib/escrow";
import { OrderService } from "@/lib/orders/service";

const globalForServices = globalThis as unknown as { __handoverServices?: { orders: OrderService; escrow: FiberEscrow } };

/** Database only (no Fiber), deferred to request time. */
export async function database() {
  await connection();
  return getDb(getConfig().DATABASE_PATH);
}

/** Read-only page data: the database plus display settings the client needs. */
export async function pageData() {
  const db = await database();
  const config = getConfig();
  return { db, rusdDecimals: config.RUSD_DECIMALS, nairaPerRusd: config.NAIRA_PER_RUSD };
}

/**
 * Entry point for pages and route handlers that touch the database or Fiber.
 *
 * better-sqlite3 is synchronous, so with cacheComponents on, Next.js would run
 * its queries at build time and bake the results into the static shell.
 * `await connection()` defers everything after it to request time.
 */
export async function services() {
  await connection();
  if (!globalForServices.__handoverServices) {
    const config = getConfig();
    const escrow = new FiberEscrow(config);
    globalForServices.__handoverServices = {
      escrow,
      orders: new OrderService(getDb(config.DATABASE_PATH), escrow, config),
    };
  }
  return globalForServices.__handoverServices;
}
