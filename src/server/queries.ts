import "server-only";
import { PLATFORM_FEE_RATE } from "@/lib/catalog";
import type { DB } from "@/lib/db";
import type { ReportReason } from "@/lib/orders/feedback";
import type { OrderSource } from "@/lib/orders/service";
import type { ClosedBy, OrderState } from "@/lib/orders/state";

/* ── View models (what pages receive; keep stable when the backend lands) ── */

export interface SellerSummary {
  id: string;
  name: string;
  slug: string;
  verified: boolean;
  location: string | null;
  avatarUrl: string | null;
  /** WhatsApp / phone in international digits, if the seller added one. */
  phone: string | null;
}

export interface SellerProfile extends SellerSummary {
  bio: string | null;
  coverUrl: string | null;
  memberSince: number;
}

export interface TrackRecord {
  completedOrders: number;
  volumeNaira: number;
  repeatBuyers: number;
  /** completed / (completed + refunded), or null with no history. */
  completionRate: number | null;
  /** Median hours from lock to release. */
  medianHandoverHours: number | null;
  /** Average buyer rating (1-5), or null before the first one. */
  ratingAverage: number | null;
  ratingCount: number;
  /** Buyer problem reports that didn't end in a release or the seller's own refund. */
  openReports: number;
}

export interface ProductSummary {
  id: string;
  title: string;
  priceNaira: number;
  priceRusd: string;
  stock: number;
  category: string;
  imageUrl: string | null;
  createdAt: number;
  seller: SellerSummary & { completedOrders: number };
}

export interface ProductDetail extends ProductSummary {
  description: string;
  status: "draft" | "active" | "archived";
  images: string[];
  /** Where the item is handed over. Null on listings made before it was required. */
  address: string | null;
  /** A quick sale link: reachable by its link only, not shown on the shop or in Discover. */
  unlisted: boolean;
}

export interface OrderView {
  id: string;
  state: OrderState;
  source: OrderSource;
  amountNaira: number;
  amountRusd: string;
  buyerContact: string | null;
  paymentHash: string | null;
  /** The hold invoice. Any Fiber wallet with a route to the platform node can pay it. */
  invoiceAddress: string | null;
  createdAt: number;
  paymentDueAt: number | null;
  lockedAt: number | null;
  expiresAt: number | null;
  completedAt: number | null;
  closedAt: number | null;
  /** Who ended it: the seller (scan or refund), the buyer (confirmed delivery) or the hold running out. */
  closedBy: ClosedBy | null;
  product: { id: string; title: string; category: string; imageUrl: string | null; address: string | null };
  seller: SellerSummary;
  /** Paid from Handover's demo wallet (test money). */
  testMoney: boolean;
  /** The buyer can report a problem (their browser registered a report key at checkout). */
  reportable: boolean;
  report: { reason: ReportReason; note: string | null; createdAt: number } | null;
  rating: { stars: number; comment: string | null } | null;
}

export interface SellerProductRow {
  id: string;
  title: string;
  priceNaira: number;
  priceRusd: string;
  stock: number;
  status: "draft" | "active" | "archived";
  category: string;
  imageUrl: string | null;
  unitsSold: number;
  lockedNow: number;
  updatedAt: number;
  /** No handover address yet (listings made before it was required). */
  needsAddress: number;
  /** 1 for a quick sale link. */
  unlisted: number;
}

/* ── Helpers ───────────────────────────────────────────────────────────── */

type SellerRow = {
  id: string;
  display_name: string;
  shop_slug: string;
  verified: number;
  location: string | null;
  avatar_url: string | null;
  phone: string | null;
  bio: string | null;
  cover_url: string | null;
  created_at: number;
};

const toSummary = (r: SellerRow): SellerSummary => ({
  id: r.id,
  name: r.display_name,
  slug: r.shop_slug,
  verified: r.verified === 1,
  location: r.location,
  avatarUrl: r.avatar_url,
  phone: r.phone ?? null,
});

const FIRST_IMAGE = "(SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY position LIMIT 1)";
const COMPLETED_BY_SELLER = "(SELECT COUNT(*) FROM orders c WHERE c.seller_id = s.id AND c.state = 'completed')";

type ProductRow = {
  id: string;
  title: string;
  price_naira: number;
  price_rusd: string;
  stock: number;
  category: string;
  image_url: string | null;
  created_at: number;
  seller_completed: number;
} & SellerRow;

const PRODUCT_SELECT = `
  SELECT p.id, p.title, p.price_naira, p.price_rusd, p.stock, p.category, p.created_at,
         ${FIRST_IMAGE} AS image_url,
         s.id AS seller_id, s.display_name, s.shop_slug, s.verified, s.location, s.avatar_url, s.phone,
         ${COMPLETED_BY_SELLER} AS seller_completed
  FROM products p JOIN sellers s ON s.id = p.seller_id`;

const toProduct = (r: ProductRow & { seller_id: string }): ProductSummary => ({
  id: r.id,
  title: r.title,
  priceNaira: r.price_naira,
  priceRusd: r.price_rusd,
  stock: r.stock,
  category: r.category,
  imageUrl: r.image_url,
  createdAt: r.created_at,
  seller: { ...toSummary({ ...r, id: r.seller_id }), completedOrders: r.seller_completed },
});

/* ── Storefront ────────────────────────────────────────────────────────── */

/** Discover feed: every active listing, newest first (PRD B7). Small enough to filter client-side. */
export function feed(db: DB): ProductSummary[] {
  return (
    db.prepare(`${PRODUCT_SELECT} WHERE p.status = 'active' AND p.unlisted = 0 ORDER BY p.created_at DESC`).all() as (ProductRow & {
      seller_id: string;
    })[]
  ).map(toProduct);
}

export function featuredSellers(db: DB, limit = 6): (SellerProfile & TrackRecord)[] {
  const rows = db
    .prepare(
      `SELECT s.*, ${COMPLETED_BY_SELLER} AS n FROM sellers s ORDER BY s.verified DESC, n DESC LIMIT ?`,
    )
    .all(limit) as SellerRow[];
  return rows.map((r) => ({ ...profile(r), ...trackRecord(db, r.id) }));
}

const profile = (r: SellerRow): SellerProfile => ({
  ...toSummary(r),
  bio: r.bio,
  coverUrl: r.cover_url,
  memberSince: r.created_at,
});

export function trackRecord(db: DB, sellerId: string): TrackRecord {
  const totals = db
    .prepare(
      `SELECT
         SUM(state = 'completed') AS completed,
         SUM(state = 'expired_refunded') AS refunded,
         COALESCE(SUM(CASE WHEN state = 'completed' THEN amount_naira END), 0) AS volume
       FROM orders WHERE seller_id = ?`,
    )
    .get(sellerId) as { completed: number | null; refunded: number | null; volume: number };
  const repeat = db
    .prepare(
      `SELECT COUNT(*) AS n FROM (
         SELECT buyer_contact FROM orders
         WHERE seller_id = ? AND state = 'completed' AND buyer_contact IS NOT NULL
         GROUP BY buyer_contact HAVING COUNT(*) >= 2)`,
    )
    .get(sellerId) as { n: number };
  const durations = (
    db
      .prepare(
        `SELECT completed_at - locked_at AS d FROM orders
         WHERE seller_id = ? AND state = 'completed' AND locked_at IS NOT NULL
         ORDER BY completed_at DESC LIMIT 200`,
      )
      .all(sellerId) as { d: number }[]
  )
    .map((r) => r.d)
    .sort((a, b) => a - b);

  const ratings = db.prepare("SELECT AVG(stars) AS avg, COUNT(*) AS n FROM ratings WHERE seller_id = ?").get(sellerId) as { avg: number | null; n: number };
  const reports = db
    .prepare(
      `SELECT COUNT(*) AS n FROM order_reports r JOIN orders o ON o.id = r.order_id
       WHERE o.seller_id = ? AND o.state != 'completed' AND NOT (o.state = 'expired_refunded' AND o.closed_by = 'seller')`,
    )
    .get(sellerId) as { n: number };

  const completed = totals.completed ?? 0;
  const refunded = totals.refunded ?? 0;
  return {
    completedOrders: completed,
    volumeNaira: totals.volume,
    repeatBuyers: repeat.n,
    completionRate: completed + refunded > 0 ? completed / (completed + refunded) : null,
    medianHandoverHours: durations.length ? durations[Math.floor(durations.length / 2)] / 3_600_000 : null,
    ratingAverage: ratings.n > 0 ? ratings.avg : null,
    ratingCount: ratings.n,
    openReports: reports.n,
  };
}

export interface RatingView {
  stars: number;
  comment: string | null;
  createdAt: number;
  item: string;
}

/** A shop's newest buyer ratings. Every one comes from a buyer who paid and released the money. */
export function recentRatings(db: DB, sellerId: string, limit = 6): RatingView[] {
  return db
    .prepare(
      `SELECT r.stars, r.comment, r.created_at AS createdAt, p.title AS item
       FROM ratings r JOIN orders o ON o.id = r.order_id JOIN products p ON p.id = o.product_id
       WHERE r.seller_id = ? ORDER BY r.created_at DESC LIMIT ?`,
    )
    .all(sellerId, limit) as RatingView[];
}

export function shopBySlug(db: DB, slug: string) {
  const row = db.prepare("SELECT * FROM sellers WHERE shop_slug = ?").get(slug) as SellerRow | undefined;
  if (!row) return null;
  const products = (
    db
      .prepare(`${PRODUCT_SELECT} WHERE p.seller_id = ? AND p.status = 'active' AND p.unlisted = 0 ORDER BY p.stock = 0, p.created_at DESC`)
      .all(row.id) as (ProductRow & { seller_id: string })[]
  ).map(toProduct);
  return { seller: profile(row), record: trackRecord(db, row.id), products };
}

export function productById(db: DB, id: string) {
  const row = db
    .prepare(`${PRODUCT_SELECT.replace("SELECT p.id,", "SELECT p.description, p.status, p.handover_address, p.unlisted, p.id,")} WHERE p.id = ?`)
    .get(id) as
    | (ProductRow & { seller_id: string; description: string; status: ProductDetail["status"]; handover_address: string | null; unlisted: number })
    | undefined;
  if (!row) return null;
  const images = (
    db.prepare("SELECT url FROM product_images WHERE product_id = ? ORDER BY position").all(id) as { url: string }[]
  ).map((r) => r.url);
  const product: ProductDetail = {
    ...toProduct(row),
    description: row.description,
    status: row.status,
    images,
    address: row.handover_address,
    unlisted: row.unlisted === 1,
  };
  const more = (
    db
      .prepare(`${PRODUCT_SELECT} WHERE p.seller_id = ? AND p.id != ? AND p.status = 'active' AND p.unlisted = 0 AND p.stock > 0 ORDER BY p.created_at DESC LIMIT 4`)
      .all(row.seller_id, id) as (ProductRow & { seller_id: string })[]
  ).map(toProduct);
  return { product, record: trackRecord(db, row.seller_id), more };
}

/* ── Orders ────────────────────────────────────────────────────────────── */

const ORDER_SELECT = `
  SELECT o.*, p.title AS product_title, p.category AS product_category, p.handover_address AS product_address,
         (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY position LIMIT 1) AS product_image,
         s.display_name, s.shop_slug, s.verified, s.location, s.avatar_url, s.phone,
         EXISTS (SELECT 1 FROM events e WHERE e.order_id = o.id AND e.type = 'demo_wallet_paid') AS test_money,
         rp.reason AS report_reason, rp.note AS report_note, rp.created_at AS report_at,
         rt.stars AS rating_stars, rt.comment AS rating_comment
  FROM orders o JOIN products p ON p.id = o.product_id JOIN sellers s ON s.id = o.seller_id
       LEFT JOIN order_reports rp ON rp.order_id = o.id
       LEFT JOIN ratings rt ON rt.order_id = o.id`;

type OrderRowJoined = {
  id: string;
  state: OrderState;
  source: OrderSource;
  amount_naira: number;
  amount_rusd: string;
  buyer_contact: string | null;
  payment_hash: string | null;
  invoice_address: string | null;
  created_at: number;
  payment_due_at: number | null;
  locked_at: number | null;
  expires_at: number | null;
  completed_at: number | null;
  closed_at: number | null;
  closed_by: ClosedBy | null;
  product_id: string;
  product_title: string;
  product_category: string;
  product_image: string | null;
  product_address: string | null;
  seller_id: string;
  buyer_key_hash: string | null;
  test_money: number;
  report_reason: ReportReason | null;
  report_note: string | null;
  report_at: number | null;
  rating_stars: number | null;
  rating_comment: string | null;
} & Omit<SellerRow, "id" | "bio" | "cover_url" | "created_at">;

const toOrder = (r: OrderRowJoined): OrderView => ({
  id: r.id,
  state: r.state,
  source: r.source,
  amountNaira: r.amount_naira,
  amountRusd: r.amount_rusd,
  buyerContact: r.buyer_contact,
  paymentHash: r.payment_hash,
  invoiceAddress: r.invoice_address,
  createdAt: r.created_at,
  paymentDueAt: r.payment_due_at,
  lockedAt: r.locked_at,
  expiresAt: r.expires_at,
  completedAt: r.completed_at,
  closedAt: r.closed_at,
  closedBy: r.closed_by,
  product: { id: r.product_id, title: r.product_title, category: r.product_category, imageUrl: r.product_image, address: r.product_address },
  seller: toSummary({ ...r, id: r.seller_id, bio: null, cover_url: null, created_at: 0 }),
  testMoney: r.test_money === 1,
  reportable: r.buyer_key_hash !== null,
  report: r.report_reason ? { reason: r.report_reason, note: r.report_note, createdAt: r.report_at ?? 0 } : null,
  rating: r.rating_stars !== null ? { stars: r.rating_stars, comment: r.rating_comment } : null,
});

export function orderById(db: DB, id: string): OrderView | null {
  const row = db.prepare(`${ORDER_SELECT} WHERE o.id = ?`).get(id) as OrderRowJoined | undefined;
  return row ? toOrder(row) : null;
}

export function sellerOrders(db: DB, sellerId: string, limit = 300): OrderView[] {
  return (
    db
      .prepare(`${ORDER_SELECT} WHERE o.seller_id = ? AND o.state != 'created' ORDER BY o.created_at DESC LIMIT ?`)
      .all(sellerId, limit) as OrderRowJoined[]
  ).map(toOrder);
}

export function orderCounts(db: DB, sellerId: string): Record<OrderState | "all", number> {
  const rows = db
    .prepare("SELECT state, COUNT(*) AS n FROM orders WHERE seller_id = ? AND state != 'created' GROUP BY state")
    .all(sellerId) as { state: OrderState; n: number }[];
  const counts = { all: 0, created: 0, awaiting_payment: 0, locked: 0, completed: 0, cancelled: 0, expired_refunded: 0 };
  for (const r of rows) {
    counts[r.state] = r.n;
    counts.all += r.n;
  }
  return counts;
}

/** Orders a seller can complete at handover right now. */
export function handoverQueue(db: DB, sellerId: string): OrderView[] {
  return (
    db
      .prepare(`${ORDER_SELECT} WHERE o.seller_id = ? AND o.state = 'locked' ORDER BY o.expires_at`)
      .all(sellerId) as OrderRowJoined[]
  ).map(toOrder);
}

export function orderEvents(db: DB, orderId: string) {
  return db
    .prepare("SELECT id, type, payload_json AS payload, created_at AS createdAt FROM events WHERE order_id = ? ORDER BY id")
    .all(orderId) as { id: number; type: string; payload: string; createdAt: number }[];
}

/* ── Seller workspace ──────────────────────────────────────────────────── */

export function sellerProducts(db: DB, sellerId: string): SellerProductRow[] {
  return db
    .prepare(
      `SELECT p.id, p.title, p.price_naira AS priceNaira, p.price_rusd AS priceRusd, p.stock, p.status, p.category,
              p.updated_at AS updatedAt, ${FIRST_IMAGE} AS imageUrl,
              (SELECT COUNT(*) FROM orders o WHERE o.product_id = p.id AND o.state = 'completed') AS unitsSold,
              (SELECT COUNT(*) FROM orders o WHERE o.product_id = p.id AND o.state = 'locked') AS lockedNow,
              p.handover_address IS NULL AS needsAddress, p.unlisted
       FROM products p WHERE p.seller_id = ? AND p.status != 'archived'
       ORDER BY p.status = 'draft' DESC, p.updated_at DESC`,
    )
    .all(sellerId) as SellerProductRow[];
}

export function sellerProfileById(db: DB, sellerId: string): (SellerProfile & { email: string; handle: string }) | null {
  const row = db.prepare("SELECT * FROM sellers WHERE id = ?").get(sellerId) as (SellerRow & { email: string; handle: string }) | undefined;
  return row ? { ...profile(row), email: row.email, handle: row.handle } : null;
}

/**
 * Wallet (PRD S7). Released orders credit the balance minus the platform fee.
 * [MOCK] Cash-outs aren't modelled yet, so balance = all-time net releases.
 */
export function wallet(db: DB, sellerId: string) {
  const totals = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN state = 'completed' THEN amount_naira END), 0) AS released,
         COALESCE(SUM(CASE WHEN state = 'locked' THEN amount_naira END), 0) AS locked
       FROM orders WHERE seller_id = ?`,
    )
    .get(sellerId) as { released: number; locked: number };
  const fees = Math.round(totals.released * PLATFORM_FEE_RATE);
  const recent = (
    db
      .prepare(`${ORDER_SELECT} WHERE o.seller_id = ? AND o.state = 'completed' ORDER BY o.completed_at DESC LIMIT 25`)
      .all(sellerId) as OrderRowJoined[]
  ).map(toOrder);
  return {
    balanceNaira: totals.released - fees,
    lockedNaira: totals.locked,
    releasedNaira: totals.released,
    feesNaira: fees,
    recent,
  };
}

export function following(db: DB, followerId: string) {
  const sellers = db
    .prepare(
      `SELECT s.* FROM follows f JOIN sellers s ON s.id = f.seller_id
       WHERE f.follower_id = ? ORDER BY f.created_at DESC`,
    )
    .all(followerId) as SellerRow[];
  const ids = sellers.map((s) => s.id);
  const products = ids.length
    ? (
        db
          .prepare(
            `${PRODUCT_SELECT} WHERE p.status = 'active' AND p.unlisted = 0 AND p.seller_id IN (${ids.map(() => "?").join(",")})
             ORDER BY p.created_at DESC LIMIT 12`,
          )
          .all(...ids) as (ProductRow & { seller_id: string })[]
      ).map(toProduct)
    : [];
  return {
    sellers: sellers.map((s) => ({ ...profile(s), ...trackRecord(db, s.id) })),
    products,
  };
}

/* ── Public proof ──────────────────────────────────────────────────────── */

export interface ProofPayment {
  orderId: string;
  item: string;
  shop: string;
  shopSlug: string;
  amountNaira: number;
  amountRusd: string;
  state: OrderState;
  closedBy: ClosedBy | null;
  paymentHash: string;
  lockedAt: number;
  closedAt: number | null;
  testMoney: boolean;
}

export interface ProofSummary {
  locked: number;
  released: number;
  refunded: number;
  heldNow: number;
  volumeRusd: bigint;
  medianLockMs: number | null;
}

/** Real orders that locked money on this server's Fiber node. Seeded demo orders never touched a node, so they're left out. */
const PROOF_WHERE = `o.locked_at IS NOT NULL AND o.payment_hash IS NOT NULL
  AND o.id NOT IN (SELECT order_id FROM events WHERE type = 'seeded_demo_data')`;

export function proofSummary(db: DB): ProofSummary {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS locked,
              COALESCE(SUM(o.state = 'completed'), 0) AS released,
              COALESCE(SUM(o.state = 'expired_refunded'), 0) AS refunded,
              COALESCE(SUM(o.state = 'locked'), 0) AS heldNow
       FROM orders o WHERE ${PROOF_WHERE}`,
    )
    .get() as { locked: number; released: number; refunded: number; heldNow: number };
  // Summed as BigInt: amounts are base units of the payment asset and can pass 2^53.
  const amounts = db.prepare(`SELECT o.amount_rusd AS a FROM orders o WHERE ${PROOF_WHERE}`).all() as { a: string }[];
  const spans = (
    db.prepare(`SELECT o.completed_at - o.locked_at AS d FROM orders o WHERE ${PROOF_WHERE} AND o.state = 'completed'`).all() as { d: number }[]
  )
    .map((r) => r.d)
    .sort((a, b) => a - b);
  return {
    ...row,
    volumeRusd: amounts.reduce((sum, r) => sum + BigInt(r.a), BigInt(0)),
    medianLockMs: spans.length ? spans[Math.floor(spans.length / 2)] : null,
  };
}

export function proofPayments(db: DB, limit = 100): ProofPayment[] {
  return db
    .prepare(
      `SELECT o.id AS orderId, CASE WHEN p.unlisted = 1 THEN 'Private sale' ELSE p.title END AS item, s.display_name AS shop, s.shop_slug AS shopSlug,
              o.amount_naira AS amountNaira, o.amount_rusd AS amountRusd, o.state, o.closed_by AS closedBy,
              o.payment_hash AS paymentHash, o.locked_at AS lockedAt, COALESCE(o.completed_at, o.closed_at) AS closedAt,
              EXISTS (SELECT 1 FROM events e WHERE e.order_id = o.id AND e.type = 'demo_wallet_paid') AS testMoney
       FROM orders o JOIN products p ON p.id = o.product_id JOIN sellers s ON s.id = o.seller_id
       WHERE ${PROOF_WHERE}
       ORDER BY o.locked_at DESC LIMIT ?`,
    )
    .all(limit)
    .map((r) => {
      const row = r as Omit<ProofPayment, "testMoney"> & { testMoney: number };
      return { ...row, testMoney: row.testMoney === 1 };
    });
}
