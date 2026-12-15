import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import type { DB } from "./db";
import type { Escrow } from "./escrow";
import type { Hash256, PaymentStatus } from "./fiber/types";
import { shortId } from "./ids";
import { RateLimiter } from "./rate-limit";

/**
 * Seller cash-out over Fiber (PRD S7). The seller saves their own Fiber wallet ID once,
 * and the platform node pays it directly (keysend, so no payment request per cash-out).
 *
 * Who can move the money:
 * - A wallet only counts once the seller types a 6-digit code we emailed to their sign-in
 *   address. A stolen session alone can't add or change it.
 * - After a change (not the first wallet) cash-outs wait CHANGE_HOLD, so a seller has
 *   time to notice the email and react.
 * - Cash-outs only ever go to the confirmed wallet.
 *
 * Which money counts: released orders that were paid for real. Seeded demo orders,
 * orders from simulated mode ("sim:" invoices) and orders paid from the hosted demo
 * wallet are Handover's own test money and can't be cashed out.
 *
 * Balance = that, less the platform fee, less payouts sent or in flight. A payout reserves
 * its amount in the same synchronous step as the balance check, so two requests can't
 * spend the same money.
 */

export type PayoutStatus = "pending" | "sent" | "failed";

export interface PayoutRow {
  id: string;
  seller_id: string;
  amount_rusd: string;
  payment_hash: string;
  invoice: string;
  destination: string | null;
  status: PayoutStatus;
  error: string | null;
  created_at: number;
  updated_at: number;
}

export interface PayoutDestination {
  /** Confirmed wallet, or null before the first one. */
  walletId: string | null;
  /** When cash-outs to it may start. */
  activeAt: number | null;
  /** Cash-outs are paused because the wallet was changed recently. */
  onHold: boolean;
  /** A wallet waiting for its emailed code. */
  pendingWalletId: string | null;
  codeExpiresAt: number | null;
}

export type PayoutErrorCode =
  | "unavailable"
  | "invalid_wallet"
  | "same_wallet"
  | "rate_limited"
  | "no_code"
  | "wrong_code"
  | "no_wallet"
  | "on_hold"
  | "no_amount"
  | "too_much"
  | "failed"
  | "uncertain";

export class PayoutError extends Error {
  constructor(
    public readonly code: PayoutErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "PayoutError";
  }
}

export const CODE_TTL_MS = 15 * 60_000;
export const MAX_CODE_TRIES = 5;
const CODES_PER_HOUR = 5;
const HOUR = 3_600_000;

/** A Fiber node ID: a compressed public key, 33 bytes of hex starting 02 or 03. */
export function normaliseWalletId(input: string): string | null {
  const id = input.trim().toLowerCase().replace(/^0x/, "");
  return /^0[23][0-9a-f]{64}$/.test(id) ? id : null;
}

/** "02ab12…9f3c04": enough to recognise, short enough to read. */
export const shortWalletId = (id: string) => `${id.slice(0, 6)}…${id.slice(-6)}`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const codeHash = (sellerId: string, walletId: string, code: string) =>
  createHash("sha256").update(`${sellerId}:${walletId}:${code}`).digest();

interface DestinationRow {
  seller_id: string;
  wallet_id: string | null;
  confirmed_at: number | null;
  active_at: number | null;
  pending_wallet_id: string | null;
  code_hash: string | null;
  code_expires_at: number | null;
  code_attempts: number;
}

export class PayoutService {
  private readonly limits: RateLimiter;

  constructor(
    private readonly db: DB,
    private readonly escrow: Escrow,
    private readonly opts: {
      feeBps: number;
      /** How long cash-outs wait after the wallet is changed. */
      changeHoldMs?: number;
      /** Amount used to check a new wallet can be reached (one whole unit by default). */
      probeAmount?: bigint;
      pollMs?: number;
      pollTries?: number;
    },
    private readonly now: () => number = Date.now,
  ) {
    this.limits = new RateLimiter(db, now);
  }

  /** Whether this deployment can pay sellers out for real. */
  get enabled() {
    return Boolean(this.escrow.sendPayout);
  }

  get changeHoldMs() {
    return this.opts.changeHoldMs ?? 24 * HOUR;
  }

  /** In base units of the payment asset. `practice` is released money that can't be cashed out. */
  summary(sellerId: string) {
    const rows = this.db
      .prepare(
        `SELECT o.amount_rusd AS amount,
                (o.invoice_address IS NULL OR o.invoice_address LIKE 'sim:%'
                  OR EXISTS (SELECT 1 FROM events e WHERE e.order_id = o.id AND e.type = 'demo_wallet_paid')) AS practice
           FROM orders o
          WHERE o.seller_id = ? AND o.state = 'completed'
            AND o.id NOT IN (SELECT order_id FROM events WHERE type = 'seeded_demo_data')`,
      )
      .all(sellerId) as { amount: string; practice: number }[];
    const net = (gross: bigint) => gross - (gross * BigInt(this.opts.feeBps)) / BigInt(10_000);
    let real = BigInt(0);
    let test = BigInt(0);
    for (const r of rows) {
      if (r.practice) test += BigInt(r.amount);
      else real += BigInt(r.amount);
    }
    const earned = net(real);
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
    return { earned, practice: net(test), sent, pending, available: available > BigInt(0) ? available : BigInt(0) };
  }

  list(sellerId: string, limit = 10) {
    return this.db
      .prepare("SELECT * FROM payouts WHERE seller_id = ? ORDER BY created_at DESC LIMIT ?")
      .all(sellerId, limit) as PayoutRow[];
  }

  get(id: string) {
    return this.db.prepare("SELECT * FROM payouts WHERE id = ?").get(id) as PayoutRow;
  }

  private row(sellerId: string) {
    return this.db.prepare("SELECT * FROM payout_destinations WHERE seller_id = ?").get(sellerId) as DestinationRow | undefined;
  }

  destination(sellerId: string): PayoutDestination {
    const r = this.row(sellerId);
    const live = r?.pending_wallet_id && (r.code_expires_at ?? 0) > this.now();
    return {
      walletId: r?.wallet_id ?? null,
      activeAt: r?.active_at ?? null,
      onHold: (r?.active_at ?? 0) > this.now(),
      pendingWalletId: live ? r!.pending_wallet_id : null,
      codeExpiresAt: live ? r!.code_expires_at : null,
    };
  }

  private requireRail() {
    if (!this.escrow.sendPayout) {
      throw new PayoutError("unavailable", "Cash-out to a wallet needs the live payment network. This server is in preview mode.");
    }
    return this.escrow.sendPayout.bind(this.escrow);
  }

  /**
   * Step 1 of adding or changing the cash-out wallet. Returns the code for the caller to
   * email to the seller's sign-in address; it is never shown in the browser.
   */
  async startWalletChange(sellerId: string, input: string): Promise<{ walletId: string; code: string; reachable: boolean; changing: boolean }> {
    this.requireRail();
    const walletId = normaliseWalletId(input);
    if (!walletId) {
      throw new PayoutError("invalid_wallet", "That doesn't look like a Fiber wallet ID. It's 66 letters and numbers starting with 02 or 03.");
    }
    const current = this.row(sellerId);
    if (current?.wallet_id === walletId) throw new PayoutError("same_wallet", "That's already your cash-out wallet.");
    if (!this.limits.take("payout-code", sellerId, CODES_PER_HOUR, HOUR)) {
      throw new PayoutError("rate_limited", "Too many codes requested. Try again in an hour.");
    }

    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const now = this.now();
    this.db
      .prepare(
        `INSERT INTO payout_destinations (seller_id, pending_wallet_id, code_hash, code_expires_at, code_attempts, updated_at)
         VALUES (?, ?, ?, ?, 0, ?)
         ON CONFLICT(seller_id) DO UPDATE SET pending_wallet_id = excluded.pending_wallet_id, code_hash = excluded.code_hash,
           code_expires_at = excluded.code_expires_at, code_attempts = 0, updated_at = excluded.updated_at`,
      )
      .run(sellerId, walletId, codeHash(sellerId, walletId, code).toString("hex"), now + CODE_TTL_MS, now);

    const reachable = this.escrow.canReach ? await this.escrow.canReach(walletId, this.opts.probeAmount ?? BigInt(100_000_000)) : true;
    return { walletId, code, reachable, changing: Boolean(current?.wallet_id) };
  }

  /** Step 2: the emailed code makes the pending wallet the cash-out wallet. */
  confirmWallet(sellerId: string, codeInput: string): { walletId: string; activeAt: number; previous: string | null } {
    this.requireRail();
    const now = this.now();
    const r = this.row(sellerId);
    if (!r?.pending_wallet_id || !r.code_hash || (r.code_expires_at ?? 0) <= now) {
      throw new PayoutError("no_code", "That code has expired. Enter your wallet ID again to get a new one.");
    }
    const code = codeInput.replace(/\s/g, "");
    const ok = /^\d{6}$/.test(code) && timingSafeEqual(codeHash(sellerId, r.pending_wallet_id, code), Buffer.from(r.code_hash, "hex"));
    if (!ok) {
      const tries = r.code_attempts + 1;
      if (tries >= MAX_CODE_TRIES) {
        this.db
          .prepare("UPDATE payout_destinations SET pending_wallet_id = NULL, code_hash = NULL, code_expires_at = NULL, code_attempts = 0, updated_at = ? WHERE seller_id = ?")
          .run(now, sellerId);
        throw new PayoutError("no_code", "Too many wrong codes. Enter your wallet ID again to get a new one.");
      }
      this.db.prepare("UPDATE payout_destinations SET code_attempts = ?, updated_at = ? WHERE seller_id = ?").run(tries, now, sellerId);
      const left = MAX_CODE_TRIES - tries;
      throw new PayoutError("wrong_code", `That code isn't right. ${left} ${left === 1 ? "try" : "tries"} left.`);
    }
    const previous = r.wallet_id;
    const activeAt = previous ? now + this.changeHoldMs : now;
    this.db
      .prepare(
        `UPDATE payout_destinations SET wallet_id = pending_wallet_id, confirmed_at = ?, active_at = ?,
           pending_wallet_id = NULL, code_hash = NULL, code_expires_at = NULL, code_attempts = 0, updated_at = ?
         WHERE seller_id = ? AND pending_wallet_id = ?`,
      )
      .run(now, activeAt, now, sellerId, r.pending_wallet_id);
    return { walletId: r.pending_wallet_id, activeAt, previous };
  }

  private mark(id: string, status: PayoutStatus, error?: string) {
    this.db
      .prepare("UPDATE payouts SET status = ?, error = ?, updated_at = ? WHERE id = ? AND status = 'pending'")
      .run(status, error ?? null, this.now(), id);
  }

  /** Sends `amount` (base units) to the seller's confirmed wallet. */
  async request(sellerId: string, amount: bigint): Promise<PayoutRow> {
    const sendPayout = this.requireRail();
    const dest = this.destination(sellerId);
    if (!dest.walletId) throw new PayoutError("no_wallet", "Add your Fiber wallet first.");
    if (dest.onHold) {
      throw new PayoutError("on_hold", `For your safety, cash-outs to a newly changed wallet start ${Math.round(this.changeHoldMs / HOUR)} hours after the change.`);
    }
    if (amount <= BigInt(0)) throw new PayoutError("no_amount", "Enter an amount to cash out.");
    const walletId = dest.walletId;

    const id = shortId("PO");
    const now = this.now();
    this.db.transaction(() => {
      if (amount > this.summary(sellerId).available) {
        throw new PayoutError("too_much", "That's more than you have available.");
      }
      // The real payment hash is only known once the node sends; until then a unique placeholder holds the row.
      this.db
        .prepare(
          `INSERT INTO payouts (id, seller_id, amount_rusd, payment_hash, invoice, destination, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, '', ?, 'pending', ?, ?)`,
        )
        .run(id, sellerId, amount.toString(), `unsent:${id}`, walletId, now, now);
    })();

    let result;
    try {
      result = await sendPayout({ walletId, amount });
    } catch (error) {
      if (error instanceof Error && error.name === "FiberRpcError") {
        // The node answered and refused (no route, not enough liquidity): nothing was sent.
        this.mark(id, "failed", error.message);
        throw new PayoutError(
          "failed",
          "We couldn't reach your wallet, so nothing was sent and your balance is unchanged. Check your wallet is online and connected to the network, then try again.",
        );
      }
      // Timed out or lost the connection: the node may still be sending. Keep the amount reserved
      // rather than risk paying twice; it's settled by hand if it never shows up.
      this.db.prepare("UPDATE payouts SET error = ?, updated_at = ? WHERE id = ?").run(`unconfirmed: ${String(error)}`, this.now(), id);
      throw new PayoutError(
        "uncertain",
        "We lost contact with the payment network while sending. The amount stays set aside until we know whether it arrived.",
      );
    }
    this.db.prepare("UPDATE payouts SET payment_hash = ?, updated_at = ? WHERE id = ?").run(result.paymentHash, this.now(), id);
    await this.settle(id, result.paymentHash, result);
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
    const pending = this.db
      .prepare("SELECT id, payment_hash FROM payouts WHERE status = 'pending' AND payment_hash LIKE '0x%'")
      .all() as { id: string; payment_hash: Hash256 }[];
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
