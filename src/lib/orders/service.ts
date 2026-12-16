import type { Config } from "../config";
import type { DB } from "../db";
import type { Escrow } from "../escrow";
import type { Hash256 } from "../fiber/types";
import { newOrderId } from "../ids";
import { isHash256, parseCode, paymentHashFor } from "../secret";
import { isSealedCode, openSecret, parseShortCode, type SealedCode } from "../short-code";
import { buyerKeyHash, MAX_RATING_COMMENT, MAX_REPORT_NOTE, REPORT_REASONS, type ReportReason } from "./feedback";
import { canTransition, releasesStock, type ClosedBy, type OrderState } from "./state";

export const ORDER_SOURCES = ["whatsapp", "instagram", "x", "direct"] as const;

/**
 * The hosted demo wallet is Handover's own money. It only pays orders up to this price,
 * and what it pays never counts toward a seller's cash-out (see PayoutService.summary).
 */
export const DEMO_WALLET_MAX_NAIRA = 200_000;
export type OrderSource = (typeof ORDER_SOURCES)[number];

export interface OrderRow {
  id: string;
  source: OrderSource;
  product_id: string;
  seller_id: string;
  buyer_contact: string | null;
  payment_hash: Hash256 | null;
  state: OrderState;
  amount_naira: number;
  amount_rusd: string;
  invoice_address: string | null;
  stock_reserved: 0 | 1;
  created_at: number;
  payment_due_at: number | null;
  expires_at: number | null;
  locked_at: number | null;
  completed_at: number | null;
  closed_at: number | null;
  closed_by: ClosedBy | null;
  buyer_key_hash?: string | null;
}

/** Sent after an order changes state (or the buyer reports a problem), for emails. Must not throw or block. */
/** "reported": the buyer reported a problem. "rated": the buyer rated the seller for the first time. */
export type OrderNotifier = (event: { orderId: string; to: OrderState | "reported" | "rated"; by: ClosedBy | null }) => void;

export type OrderErrorCode =
  | "not_found"
  | "forbidden"
  | "out_of_stock"
  | "invalid_hash"
  | "hash_in_use"
  | "bad_state"
  | "wrong_code"
  | "too_many_attempts"
  | "expired"
  | "settling"
  | "payment_failed"
  | "over_limit";

export class OrderError extends Error {
  constructor(public readonly code: OrderErrorCode, message: string) {
    super(message);
    this.name = "OrderError";
  }
}

type Policy = Pick<
  Config,
  "PAYMENT_WINDOW_MINUTES" | "ORDER_HOLD_HOURS" | "CODE_ATTEMPT_LIMIT" | "CODE_ATTEMPT_WINDOW_MINUTES"
>;

export class OrderService {
  constructor(
    private readonly db: DB,
    private readonly escrow: Escrow,
    private readonly policy: Policy,
    private readonly now: () => number = Date.now,
    /** Seeded demo orders never touched a real node; leave them out of reconciliation unless payments are simulated. */
    private readonly options: { reconcileSeeded: boolean; notify?: OrderNotifier } = { reconcileSeeded: true },
  ) {}

  get(id: string): OrderRow {
    const row = this.db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as OrderRow | undefined;
    if (!row) throw new OrderError("not_found", "Order not found");
    return row;
  }

  events(id: string) {
    return this.db
      .prepare("SELECT type, payload_json, created_at FROM events WHERE order_id = ? ORDER BY id")
      .all(id) as { type: string; payload_json: string; created_at: number }[];
  }

  private log(orderId: string, type: string, payload: Record<string, unknown> = {}) {
    this.db
      .prepare("INSERT INTO events (order_id, type, payload_json, created_at) VALUES (?, ?, ?, ?)")
      .run(orderId, type, JSON.stringify(payload), this.now());
  }

  /**
   * Compare-and-set state change with its stock side effect and event, in one
   * transaction. Returns false if another worker already moved the order.
   */
  private transition(order: OrderRow, to: OrderState, fields: Partial<OrderRow> = {}, payload = {}): boolean {
    if (!canTransition(order.state, to)) {
      throw new OrderError("bad_state", `Can't move an order from ${order.state} to ${to}`);
    }
    const changed = this.db.transaction(() => {
      const sets = ["state = @to", ...Object.keys(fields).map((k) => `${k} = @${k}`)];
      const restock = releasesStock(to) && order.stock_reserved === 1;
      if (restock) sets.push("stock_reserved = 0");
      const res = this.db
        .prepare(`UPDATE orders SET ${sets.join(", ")} WHERE id = @id AND state = @from`)
        .run({ ...fields, id: order.id, from: order.state, to });
      if (res.changes === 0) return false;
      if (restock) {
        this.db.prepare("UPDATE products SET stock = stock + 1 WHERE id = ?").run(order.product_id);
      }
      this.log(order.id, to, { from: order.state, ...payload });
      return true;
    })();
    if (changed) this.notify(order.id, to, fields.closed_by ?? null);
    return changed;
  }

  private notify(orderId: string, to: OrderState | "reported" | "rated", by: ClosedBy | null) {
    if (!this.options.notify) return;
    try {
      this.options.notify({ orderId, to, by });
    } catch (error) {
      console.error(`[orders] notify ${orderId}`, error);
    }
  }

  /** Buyer opens checkout (B1: guest, no account). */
  start(input: { productId: string; buyerContact?: string; source?: OrderSource }): OrderRow {
    const product = this.db
      .prepare("SELECT id, seller_id, price_naira, price_rusd, stock, status FROM products WHERE id = ?")
      .get(input.productId) as
      | { id: string; seller_id: string; price_naira: number; price_rusd: string; stock: number; status: string }
      | undefined;
    if (!product || product.status !== "active") throw new OrderError("not_found", "Product not available");
    if (product.stock < 1) throw new OrderError("out_of_stock", "Sold out");

    const id = newOrderId();
    this.db
      .prepare(
        `INSERT INTO orders (id, product_id, seller_id, buyer_contact, state, amount_naira, amount_rusd, created_at, source)
         VALUES (?, ?, ?, ?, 'created', ?, ?, ?, ?)`,
      )
      .run(
        id,
        product.id,
        product.seller_id,
        input.buyerContact ?? null,
        product.price_naira,
        product.price_rusd,
        this.now(),
        input.source ?? "direct",
      );
    this.log(id, "created");
    return this.get(id);
  }

  /**
   * Buyer registers the hash of the code their browser generated (B2, Y1).
   * Reserves stock atomically (Y5), then asks the seller node for a hold invoice.
   */
  async commit(orderId: string, paymentHash: string, buyerKey?: string): Promise<OrderRow> {
    const hash = paymentHash.toLowerCase();
    if (!isHash256(hash)) throw new OrderError("invalid_hash", "Payment hash must be 32 bytes of 0x hex");
    const keyHash = buyerKey?.toLowerCase();
    if (keyHash !== undefined && !isHash256(keyHash)) throw new OrderError("invalid_hash", "Buyer key must be 32 bytes of 0x hex");
    const order = this.get(orderId);
    if (order.state !== "created") throw new OrderError("bad_state", "Order already has a payment");

    const now = this.now();
    const reserved = this.db.transaction(() => {
      const taken = this.db
        .prepare("UPDATE products SET stock = stock - 1 WHERE id = ? AND stock > 0 AND status = 'active'")
        .run(order.product_id);
      if (taken.changes === 0) return false;
      try {
        const res = this.db
          .prepare(
            `UPDATE orders SET state = 'awaiting_payment', payment_hash = ?, stock_reserved = 1, payment_due_at = ?, buyer_key_hash = ?
             WHERE id = ? AND state = 'created'`,
          )
          .run(hash, now + this.policy.PAYMENT_WINDOW_MINUTES * 60_000, keyHash ?? null, orderId);
        if (res.changes === 0) throw new OrderError("bad_state", "Order already has a payment");
      } catch (e) {
        if (e instanceof Error && /UNIQUE/.test(e.message)) {
          throw new OrderError("hash_in_use", "That code is already used by another order");
        }
        throw e;
      }
      this.log(orderId, "awaiting_payment", { from: "created", payment_hash: hash });
      return true;
    })();
    if (!reserved) {
      this.transition(order, "cancelled", { closed_at: now }, { reason: "out_of_stock" });
      throw new OrderError("out_of_stock", "Sold out");
    }

    try {
      const { invoiceAddress } = await this.escrow.createHold({
        paymentHash: hash as Hash256,
        amount: BigInt(order.amount_rusd),
        description: `Handover order ${orderId}`,
        expirySeconds: this.policy.PAYMENT_WINDOW_MINUTES * 60,
      });
      this.db.prepare("UPDATE orders SET invoice_address = ? WHERE id = ?").run(invoiceAddress, orderId);
      this.log(orderId, "invoice_created", { invoice_address: invoiceAddress });
    } catch (error) {
      this.transition(this.get(orderId), "cancelled", { closed_at: this.now() }, { reason: "invoice_failed", error: String(error) });
      throw error;
    }
    return this.get(orderId);
  }

  /** [MOCK wallet] Pay through the hosted buyer node, then pick up the lock. */
  async payFromDemoWallet(orderId: string): Promise<OrderRow> {
    const order = this.get(orderId);
    if (order.state !== "awaiting_payment" || !order.invoice_address) {
      throw new OrderError("bad_state", "Order isn't waiting for payment");
    }
    if (this.now() > (order.payment_due_at ?? 0)) throw new OrderError("expired", "Payment window has closed");
    if (order.amount_naira > DEMO_WALLET_MAX_NAIRA) {
      throw new OrderError(
        "over_limit",
        `The demo wallet pays up to ₦${DEMO_WALLET_MAX_NAIRA.toLocaleString("en-NG")} per order. Pay from your own Fiber wallet instead.`,
      );
    }
    // Marked before sending: if this lands, the seller was paid with Handover's test money.
    this.log(orderId, "demo_wallet_paid", {});
    const result = await this.escrow.payFromDemoWallet(order.invoice_address);
    this.log(orderId, "payment_sent", { status: result.status, error: result.error });
    if (result.status === "Failed") {
      // The buyer may have paid the same invoice from their own Fiber wallet meanwhile.
      const latest = await this.reconcile(orderId);
      if (latest.state === "locked") return latest;
      throw new OrderError("payment_failed", "The payment didn't go through. Nothing was charged. Try again.");
    }
    return this.reconcile(orderId);
  }

  /**
   * Bring one order in line with the invoice state on the seller node.
   * Called by the watcher (Y2, Y4), on status polls, and on startup.
   */
  async reconcile(orderId: string): Promise<OrderRow> {
    const order = this.get(orderId);
    if (!order.payment_hash || (order.state !== "awaiting_payment" && order.state !== "locked")) return order;
    if (!this.options.reconcileSeeded && this.isSeeded(orderId)) return order;
    const hash = order.payment_hash;
    const now = this.now();
    const status = await this.escrow.status(hash);

    if (order.state === "awaiting_payment") {
      if (status === "Received") {
        this.transition(order, "locked", { locked_at: now, expires_at: now + this.policy.ORDER_HOLD_HOURS * 3_600_000 });
      } else if (status === "Cancelled" || status === "Expired" || now > (order.payment_due_at ?? 0)) {
        if (status === "Open") await this.escrow.cancel(hash);
        this.transition(order, "cancelled", { closed_at: now }, { reason: "not_paid", invoice: status });
      }
      return this.get(orderId);
    }

    // locked
    if (status === "Paid") {
      // Settled but we crashed before recording it.
      this.transition(order, "completed", { completed_at: now }, { reason: "reconciled" });
    } else if (status === "Cancelled") {
      this.transition(order, "expired_refunded", { closed_at: now }, { reason: "cancelled_on_node" });
    } else if (now >= (order.expires_at ?? Infinity)) {
      // Fail the held TLC back to the buyer before the TLC itself times out.
      await this.escrow.cancel(hash);
      this.transition(order, "expired_refunded", { closed_at: now, closed_by: "timeout" }, { reason: "hold_expired" });
    }
    return this.get(orderId);
  }

  /**
   * Release the locked payment with the buyer's code (S5, Y3, Y7). Either the seller
   * scans it at a meetup (pass sellerId), or the buyer submits it themselves after a
   * delivery (no sellerId). The code is the proof either way: only the buyer's
   * device has it, and it must hash to the payment hash.
   */
  async complete(input: { orderId: string; sellerId?: string; code: string }): Promise<OrderRow> {
    const order = this.get(input.orderId);
    if (input.sellerId !== undefined && order.seller_id !== input.sellerId) throw new OrderError("forbidden", "Not your order");
    const by: ClosedBy = input.sellerId === undefined ? "buyer" : "seller";
    if (order.state === "completed") return order;
    if (order.state !== "locked" || !order.payment_hash) {
      throw new OrderError("bad_state", "This order isn't locked");
    }
    if (this.now() >= (order.expires_at ?? 0)) throw new OrderError("expired", "This order has expired and is being refunded");

    const since = this.now() - this.policy.CODE_ATTEMPT_WINDOW_MINUTES * 60_000;
    const { n } = this.db
      .prepare("SELECT COUNT(*) AS n FROM events WHERE order_id = ? AND type = 'code_rejected' AND created_at >= ?")
      .get(order.id, since) as { n: number };
    if (n >= this.policy.CODE_ATTEMPT_LIMIT) {
      throw new OrderError("too_many_attempts", "Too many wrong codes. Try again in a few minutes.");
    }

    const preimage = parseCode(input.code);
    if (!preimage || (await paymentHashFor(preimage)) !== order.payment_hash) {
      this.log(order.id, "code_rejected");
      throw new OrderError("wrong_code", "That code doesn't match this order");
    }

    this.log(order.id, "code_accepted", { by });
    try {
      await this.escrow.settle(order.payment_hash, preimage as Hash256);
    } catch (error) {
      this.log(order.id, "settle_failed", { error: String(error) });
      throw new OrderError("settling", "Code accepted. Payment is still settling — try again in a moment.");
    }
    this.transition(order, "completed", { completed_at: this.now(), closed_by: by });
    return this.get(order.id);
  }

  /**
   * The buyer opted into a short code: their phone sealed the secret under it (lib/short-code.ts)
   * and sends only that sealed copy. Anyone with the order link could replace it, but a
   * replacement can't release anything: only the buyer's real secret matches the payment hash.
   */
  setShortCode(orderId: string, box: unknown) {
    const order = this.get(orderId);
    if (order.state !== "awaiting_payment" && order.state !== "locked") throw new OrderError("bad_state", "This order is already closed");
    if (!isSealedCode(box)) throw new OrderError("wrong_code", "That short code couldn't be saved. Try again.");
    this.db.prepare("UPDATE orders SET short_code_box = ? WHERE id = ?").run(JSON.stringify(box), order.id);
  }

  /**
   * The seller typed a short code. Try it against their locked orders that have one; the one it
   * opens gives back the buyer's secret, which then goes through the normal check and settle.
   */
  async completeWithShortCode(input: { sellerId: string; code: string; orderId?: string }): Promise<OrderRow> {
    const code = parseShortCode(input.code);
    if (!code) throw new OrderError("wrong_code", "That isn't a short code. It has 10 letters and numbers.");
    const rows = this.db
      .prepare(
        `SELECT id, short_code_box FROM orders
         WHERE seller_id = ? AND state = 'locked' AND short_code_box IS NOT NULL ${input.orderId ? "AND id = ?" : ""}
         ORDER BY locked_at DESC LIMIT 50`,
      )
      .all(...(input.orderId ? [input.sellerId, input.orderId] : [input.sellerId])) as { id: string; short_code_box: string }[];
    for (const row of rows) {
      let box: SealedCode;
      try {
        box = JSON.parse(row.short_code_box);
      } catch {
        continue;
      }
      const secret = await openSecret(box, code, row.id);
      if (secret) return this.complete({ orderId: row.id, sellerId: input.sellerId, code: secret });
    }
    throw new OrderError("wrong_code", "That short code doesn't match any of your locked orders.");
  }

  /**
   * The seller can't fulfil a paid order (sold elsewhere, can't make the meetup) and
   * sends the money back now instead of making the buyer wait for the hold to end.
   * Only the seller can do this: a buyer backing out after the seller travelled
   * would make the lock pointless.
   */
  async refund(input: { orderId: string; sellerId: string }): Promise<OrderRow> {
    const order = this.get(input.orderId);
    if (order.seller_id !== input.sellerId) throw new OrderError("forbidden", "Not your order");
    if (order.state === "expired_refunded") return order;
    if (order.state !== "locked" || !order.payment_hash) throw new OrderError("bad_state", "Only locked orders can be refunded");

    const status = await this.escrow.status(order.payment_hash);
    if (status === "Paid") {
      await this.reconcile(order.id);
      throw new OrderError("bad_state", "This order was already released");
    }
    if (status !== "Cancelled") await this.escrow.cancel(order.payment_hash);
    if (!this.transition(order, "expired_refunded", { closed_at: this.now(), closed_by: "seller" }, { reason: "seller_refunded" })) {
      // The watcher saw the cancelled invoice first and recorded the refund itself.
      const latest = this.get(order.id);
      if (latest.state !== "expired_refunded") throw new OrderError("bad_state", "Order changed while refunding");
      return latest;
    }
    return this.get(order.id);
  }

  /**
   * The buyer says something is wrong while their money is locked. Nobody steps in or decides:
   * the money stays locked, the seller is told, and it ends the usual ways (the buyer releases it,
   * the seller refunds, or the hold runs out). The report stays on the seller's record unless the
   * buyer releases the money or the seller refunds.
   */
  async report(input: { orderId: string; key: string; reason: string; note?: string }) {
    const order = this.get(input.orderId);
    if (order.state !== "locked") throw new OrderError("bad_state", "You can report a problem only while your money is locked");
    if (!order.buyer_key_hash) {
      throw new OrderError("bad_state", "This order was placed before problem reports existed. Message the seller instead.");
    }
    if (!isHash256(input.key.toLowerCase()) || (await buyerKeyHash(input.key)) !== order.buyer_key_hash) {
      throw new OrderError("forbidden", "Report from the phone you paid with");
    }
    if (!REPORT_REASONS.includes(input.reason as ReportReason)) throw new OrderError("bad_state", "Pick what went wrong");
    const note = input.note?.trim().replace(/\s+/g, " ").slice(0, MAX_REPORT_NOTE) || null;
    const added = this.db
      .prepare("INSERT OR IGNORE INTO order_reports (order_id, reason, note, created_at) VALUES (?, ?, ?, ?)")
      .run(order.id, input.reason, note, this.now());
    if (added.changes === 0) throw new OrderError("bad_state", "You've already reported a problem with this order");
    this.log(order.id, "problem_reported", { reason: input.reason });
    this.notify(order.id, "reported", "buyer");
  }

  /** Is this the buyer's key for the order (lib/orders/feedback.ts)? For things only the buyer's phone may do. */
  async isBuyer(orderId: string, key: string) {
    const order = this.get(orderId);
    return !!order.buyer_key_hash && isHash256(key.toLowerCase()) && (await buyerKeyHash(key)) === order.buyer_key_hash;
  }

  /** After the handover the buyer rates the seller, proving it's them with their code. They can change the rating later. */
  async rate(input: { orderId: string; code: string; stars: number; comment?: string }) {
    const order = this.get(input.orderId);
    if (order.state !== "completed" || !order.payment_hash) throw new OrderError("bad_state", "You can rate an order once it's handed over");
    const preimage = parseCode(input.code);
    if (!preimage || (await paymentHashFor(preimage)) !== order.payment_hash) {
      throw new OrderError("wrong_code", "Rate from the phone you paid with");
    }
    if (!Number.isInteger(input.stars) || input.stars < 1 || input.stars > 5) throw new OrderError("bad_state", "Pick 1 to 5 stars");
    const comment = input.comment?.trim().replace(/\s+/g, " ").slice(0, MAX_RATING_COMMENT) || null;
    const first = !this.db.prepare("SELECT 1 FROM ratings WHERE order_id = ?").get(order.id);
    this.db
      .prepare(
        `INSERT INTO ratings (order_id, seller_id, stars, comment, created_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (order_id) DO UPDATE SET stars = excluded.stars, comment = excluded.comment, created_at = excluded.created_at`,
      )
      .run(order.id, order.seller_id, input.stars, comment, this.now());
    if (first) this.notify(order.id, "rated", "buyer");
  }

  /** Buyer backs out before paying. */
  async cancel(orderId: string): Promise<OrderRow> {
    const order = this.get(orderId);
    if (order.state === "awaiting_payment" && order.payment_hash) {
      const status = await this.escrow.status(order.payment_hash);
      if (status === "Received") return this.reconcile(orderId); // they paid after all
      if (status === "Open") await this.escrow.cancel(order.payment_hash);
    }
    if (!this.transition(order, "cancelled", { closed_at: this.now() }, { reason: "buyer_cancelled" })) {
      throw new OrderError("bad_state", "Order changed while cancelling");
    }
    return this.get(orderId);
  }

  private isSeeded(orderId: string) {
    return !!this.db.prepare("SELECT 1 FROM events WHERE order_id = ? AND type = 'seeded_demo_data'").get(orderId);
  }

  /** Orders the watcher should look at. */
  openOrderIds(): string[] {
    const seeded = this.options.reconcileSeeded
      ? ""
      : "AND id NOT IN (SELECT order_id FROM events WHERE type = 'seeded_demo_data')";
    return (
      this.db.prepare(`SELECT id FROM orders WHERE state IN ('awaiting_payment', 'locked') ${seeded}`).all() as { id: string }[]
    ).map((r) => r.id);
  }
}
