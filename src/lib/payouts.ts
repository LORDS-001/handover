import type { DB } from "./db";
import type { Escrow } from "./escrow";
import type { Hash256, PaymentStatus } from "./fiber/types";
import { shortId } from "./ids";

/**
 * Seller cash-out over Fiber (PRD S7). The seller asks their own Fiber wallet for
 * a payment request (an invoice), pastes it in, and the platform node pays it
 * from the money released to them. Only with real nodes: simulated mode keeps
 * the bank cash-out preview.
 *
 * Balance = released orders, less the platform fee, less payouts that are sent
 * or still in flight. A payout reserves its amount the moment its row is
 * written, in the same synchronous step as the balance check, so two requests
 * can't spend the same money.
 */

export type PayoutStatus = "pending" | "sent" | "failed";

export interface PayoutRow {
  id: string;
  seller_id: string;
  amount_rusd: string;
  payment_hash: string;
  invoice: string;
  status: PayoutStatus;
  error: string | null;
  created_at: number;
  updated_at: number;
}

export type PayoutErrorCode =
  | "unavailable"
  | "invalid_request"
  | "wrong_network"
  | "no_amount"
  | "too_much"
  | "duplicate"
  | "failed";

export class PayoutError extends Error {
  constructor(
    public readonly code: PayoutErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "PayoutError";
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class PayoutService {
  constructor(
    private readonly db: DB,
    private readonly escrow: Escrow,
    private readonly opts: { currency: string; feeBps: number; pollMs?: number; pollTries?: number },
    private readonly now: () => number = Date.now,
  ) {}

  /** Whether this deployment can pay sellers out for real. */
  get enabled() {
    return Boolean(this.escrow.readPaymentRequest && this.escrow.sendPayout);
  }

  /** In base units of the payment asset. Seeded demo orders never moved real money, so they don't count. */
  summary(sellerId: string) {
    const rows = this.db
      .prepare(
        `SELECT amount_rusd FROM orders WHERE seller_id = ? AND state = 'completed'
           AND id NOT IN (SELECT order_id FROM events WHERE type = 'seeded_demo_data')`,
      )
      .all(sellerId) as { amount_rusd: string }[];
    const gross = rows.reduce((sum, r) => sum + BigInt(r.amount_rusd), BigInt(0));
    const earned = gross - (gross * BigInt(this.opts.feeBps)) / BigInt(10_000);
    const out = this.db
      .prepare("SELECT amount_rusd, status FROM payouts WHERE seller_id = ? AND status != 'failed'")
      .all(sellerId) as { amount_rusd: string; status: PayoutStatus }[];
    let sent = BigInt(0);
    let pending = BigInt(0);
    for (const p of out) {
      if (p.status === "sent") sent += BigInt(p.amount_rusd);
      else pending += BigInt(p.amount_rusd);
    }
    const available = earned - sent - pending;
    return { earned, sent, pending, available: available > BigInt(0) ? available : BigInt(0) };
  }

  list(sellerId: string, limit = 10) {
    return this.db
      .prepare("SELECT * FROM payouts WHERE seller_id = ? ORDER BY created_at DESC LIMIT ?")
      .all(sellerId, limit) as PayoutRow[];
  }

  get(id: string) {
    return this.db.prepare("SELECT * FROM payouts WHERE id = ?").get(id) as PayoutRow;
  }

  private mark(id: string, status: PayoutStatus, error?: string) {
    this.db
      .prepare("UPDATE payouts SET status = ?, error = ?, updated_at = ? WHERE id = ? AND status = 'pending'")
      .run(status, error ?? null, this.now(), id);
  }

  async request(sellerId: string, invoiceInput: string): Promise<PayoutRow> {
    const { readPaymentRequest, sendPayout } = this.escrow;
    if (!readPaymentRequest || !sendPayout) {
      throw new PayoutError("unavailable", "Cash-out to a wallet needs the live payment network. This server is in preview mode.");
    }
    const invoice = invoiceInput.trim();
    let request;
    try {
      request = await readPaymentRequest.call(this.escrow, invoice);
    } catch {
      throw new PayoutError("invalid_request", "That isn't a payment request we can read. Copy it again from your wallet.");
    }
    if (request.currency !== this.opts.currency) {
      throw new PayoutError("wrong_network", "That request is for a different network. Use a wallet on the same network as Handover (testnet).");
    }
    if (!request.amount || request.amount <= BigInt(0)) {
      throw new PayoutError("no_amount", "That request has no amount. In your wallet, set the amount you want to cash out, then copy it again.");
    }
    const amount = request.amount;

    const id = shortId("PO");
    const now = this.now();
    this.db.transaction(() => {
      if (amount > this.summary(sellerId).available) {
        throw new PayoutError("too_much", "That's more than you have available. Ask your wallet for a smaller amount.");
      }
      try {
        this.db
          .prepare(
            `INSERT INTO payouts (id, seller_id, amount_rusd, payment_hash, invoice, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`,
          )
          .run(id, sellerId, amount.toString(), request.paymentHash, invoice, now, now);
      } catch (e) {
        if (e instanceof Error && /UNIQUE/.test(e.message)) {
          throw new PayoutError("duplicate", "That payment request was already used. Make a new one in your wallet.");
        }
        throw e;
      }
    })();

    let result: { status: PaymentStatus; error?: string };
    try {
      result = await sendPayout.call(this.escrow, invoice);
    } catch (error) {
      this.mark(id, "failed", String(error));
      throw new PayoutError("failed", "The payment couldn't be sent. Nothing left your balance. Try again shortly.");
    }
    await this.settle(id, request.paymentHash, result);
    const row = this.get(id);
    if (row.status === "failed") {
      throw new PayoutError(
        "failed",
        "We couldn't reach your wallet, so nothing was sent and your balance is unchanged. Check your wallet is online and connected to the network, then try again.",
      );
    }
    return row;
  }

  /** Follow a just-sent payout for a few seconds; the watcher picks up anything still in flight. */
  private async settle(id: string, hash: Hash256, first: { status: PaymentStatus; error?: string }) {
    let current = first;
    for (let i = 0; ; i++) {
      if (current.status === "Success") return this.mark(id, "sent");
      if (current.status === "Failed") return this.mark(id, "failed", current.error ?? "failed");
      if (i >= (this.opts.pollTries ?? 10) || !this.escrow.payoutStatus) return;
      await sleep(this.opts.pollMs ?? 1000);
      try {
        current = await this.escrow.payoutStatus(hash);
      } catch {
        return;
      }
    }
  }

  /** Watcher: finish payouts that were still in flight. */
  async reconcile() {
    if (!this.escrow.payoutStatus) return;
    const pending = this.db.prepare("SELECT id, payment_hash FROM payouts WHERE status = 'pending'").all() as {
      id: string;
      payment_hash: Hash256;
    }[];
    for (const p of pending) {
      try {
        const s = await this.escrow.payoutStatus(p.payment_hash);
        if (s.status === "Success") this.mark(p.id, "sent");
        else if (s.status === "Failed") this.mark(p.id, "failed", s.error ?? "failed");
      } catch {
        /* node unreachable: try again next round */
      }
    }
  }
}
