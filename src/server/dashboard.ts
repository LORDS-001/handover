import "server-only";
import { signedInSeller } from "./auth";
import type { DB } from "@/lib/db";
import { buildSeries, percentChange, RANGES, type MoneyEvent, type RangeKey, type RangeSeries } from "@/lib/dashboard/series";
import type { OrderSource } from "@/lib/orders/service";
import type { OrderState } from "@/lib/orders/state";

const DAY = 86_400_000;

export interface Seller {
  id: string;
  display_name: string;
  shop_slug: string;
  avatar_url: string | null;
}

export interface Stat {
  value: number;
  delta: number | null;
}

export interface RecentOrder {
  id: string;
  item: string;
  createdAt: number;
  amountNaira: number;
  source: OrderSource;
  state: OrderState;
}

export interface TopProduct {
  id: string;
  title: string;
  priceNaira: number;
  unitsSold: number;
  imageUrl: string | null;
}

/** The signed-in seller (PRD S1). Null when signed out or before onboarding. */
export async function currentSeller(): Promise<Seller | null> {
  return signedInSeller();
}

/** Counts for the sidebar badge and top-bar bell. */
export function attentionCounts(db: DB, sellerId: string) {
  const row = db
    .prepare(
      `SELECT
         SUM(state = 'locked') AS awaitingHandover,
         SUM(state = 'awaiting_payment') AS awaitingPayment
       FROM orders WHERE seller_id = ?`,
    )
    .get(sellerId) as { awaitingHandover: number | null; awaitingPayment: number | null };
  return { awaitingHandover: row.awaitingHandover ?? 0, awaitingPayment: row.awaitingPayment ?? 0 };
}

/** The phone money card: what's locked at handovers now, and what was released (30 days, all time). */
export function moneySummary(db: DB, sellerId: string, now: number) {
  const row = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN state = 'locked' THEN amount_naira END), 0) AS locked,
         COALESCE(SUM(state = 'locked'), 0) AS waiting,
         COALESCE(SUM(CASE WHEN state = 'completed' AND completed_at >= ? THEN amount_naira END), 0) AS released30,
         COALESCE(SUM(CASE WHEN state = 'completed' THEN amount_naira END), 0) AS releasedAll
       FROM orders WHERE seller_id = ?`,
    )
    .get(now - 30 * DAY, sellerId) as { locked: number; waiting: number; released30: number; releasedAll: number };
  return row;
}

function windowCount(db: DB, sql: string, sellerId: string, now: number): Stat {
  const stmt = db.prepare(sql);
  const cur = (stmt.get(sellerId, now - 30 * DAY, now) as { n: number }).n;
  const prev = (stmt.get(sellerId, now - 60 * DAY, now - 30 * DAY) as { n: number }).n;
  return { value: cur, delta: percentChange(cur, prev) };
}

/** Stat cards: rolling 30 days vs the 30 days before. */
export function stats(db: DB, sellerId: string, now: number) {
  const activeListings = (
    db.prepare("SELECT COUNT(*) AS n FROM products WHERE seller_id = ? AND status = 'active'").get(sellerId) as { n: number }
  ).n;

  const completed = windowCount(
    db,
    "SELECT COUNT(*) AS n FROM orders WHERE seller_id = ? AND state = 'completed' AND completed_at >= ? AND completed_at < ?",
    sellerId,
    now,
  );
  const refunded = windowCount(
    db,
    "SELECT COUNT(*) AS n FROM orders WHERE seller_id = ? AND state = 'expired_refunded' AND closed_at >= ? AND closed_at < ?",
    sellerId,
    now,
  );

  // Units of the best-selling product in the window, compared with that same product's previous window.
  const top = db
    .prepare(
      `SELECT product_id, COUNT(*) AS n FROM orders
       WHERE seller_id = ? AND state = 'completed' AND completed_at >= ? AND completed_at < ?
       GROUP BY product_id ORDER BY n DESC LIMIT 1`,
    )
    .get(sellerId, now - 30 * DAY, now) as { product_id: string; n: number } | undefined;
  let topProductSales: Stat = { value: 0, delta: null };
  if (top) {
    const prev = (
      db
        .prepare(
          `SELECT COUNT(*) AS n FROM orders
           WHERE product_id = ? AND state = 'completed' AND completed_at >= ? AND completed_at < ?`,
        )
        .get(top.product_id, now - 60 * DAY, now - 30 * DAY) as { n: number }
    ).n;
    topProductSales = { value: top.n, delta: percentChange(top.n, prev) };
  }

  return { activeListings, completed, refunded, topProductSales };
}

export function salesSeries(db: DB, sellerId: string, now: number): Record<RangeKey, RangeSeries> {
  const rows = db
    .prepare(
      `SELECT amount_naira, locked_at, completed_at FROM orders
       WHERE seller_id = ? AND locked_at IS NOT NULL`,
    )
    .all(sellerId) as { amount_naira: number; locked_at: number; completed_at: number | null }[];

  const events: MoneyEvent[] = [];
  for (const r of rows) {
    events.push({ at: r.locked_at, amountNaira: r.amount_naira, kind: "locked" });
    if (r.completed_at) events.push({ at: r.completed_at, amountNaira: r.amount_naira, kind: "released" });
  }
  return Object.fromEntries(RANGES.map((r) => [r, buildSeries(events, r, now)])) as Record<RangeKey, RangeSeries>;
}

export function recentOrders(db: DB, sellerId: string, limit = 6): RecentOrder[] {
  return db
    .prepare(
      `SELECT o.id, p.title AS item, o.created_at AS createdAt, o.amount_naira AS amountNaira, o.source, o.state
       FROM orders o JOIN products p ON p.id = o.product_id
       WHERE o.seller_id = ? AND o.state != 'created'
       ORDER BY o.created_at DESC LIMIT ?`,
    )
    .all(sellerId, limit) as RecentOrder[];
}

export function topProducts(db: DB, sellerId: string, now: number, limit = 3): TopProduct[] {
  const query = (since: number) =>
    db
      .prepare(
        `SELECT p.id, p.title, p.price_naira AS priceNaira, COUNT(o.id) AS unitsSold,
                (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY position LIMIT 1) AS imageUrl
         FROM orders o JOIN products p ON p.id = o.product_id
         WHERE o.seller_id = ? AND o.state = 'completed' AND o.completed_at >= ?
         GROUP BY p.id ORDER BY unitsSold DESC, p.title LIMIT ?`,
      )
      .all(sellerId, since, limit) as TopProduct[];
  const recent = query(now - 30 * DAY);
  return recent.length ? recent : query(0);
}
