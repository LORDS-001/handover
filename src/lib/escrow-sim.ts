import type { DB } from "./db";
import type { Escrow } from "./escrow";
import type { Hash256, InvoiceStatus } from "./fiber/types";
import { paymentHashFor } from "./secret";

const PREFIX = "sim:";

/**
 * [SIMULATED] Hold invoices kept in SQLite instead of on a Fiber node.
 * Follows the same rules as the real rail: the invoice is created from the hash
 * only, payment moves it to Received, and settling needs the matching preimage.
 * Used when ESCROW_MODE=simulated so the whole app runs before the nodes exist.
 */
export class SimulatedEscrow implements Escrow {
  constructor(
    private readonly db: DB,
    private readonly now: () => number = Date.now,
  ) {}

  private row(hash: Hash256) {
    return this.db.prepare("SELECT status, expires_at FROM sim_invoices WHERE payment_hash = ?").get(hash) as
      | { status: InvoiceStatus; expires_at: number }
      | undefined;
  }

  private set(hash: Hash256, from: InvoiceStatus[], to: InvoiceStatus) {
    const marks = from.map(() => "?").join(", ");
    return this.db
      .prepare(`UPDATE sim_invoices SET status = ?, updated_at = ? WHERE payment_hash = ? AND status IN (${marks})`)
      .run(to, this.now(), hash, ...from).changes;
  }

  async createHold({ paymentHash, amount, expirySeconds }: Parameters<Escrow["createHold"]>[0]) {
    const now = this.now();
    this.db
      .prepare(
        "INSERT INTO sim_invoices (payment_hash, amount, status, created_at, expires_at, updated_at) VALUES (?, ?, 'Open', ?, ?, ?)",
      )
      .run(paymentHash, amount.toString(), now, now + expirySeconds * 1000, now);
    return { invoiceAddress: `${PREFIX}${paymentHash}` };
  }

  async status(paymentHash: Hash256): Promise<InvoiceStatus> {
    const inv = this.row(paymentHash);
    if (!inv) throw new Error(`No simulated invoice for ${paymentHash}`);
    if (inv.status === "Open" && this.now() > inv.expires_at) {
      this.set(paymentHash, ["Open"], "Expired");
      return "Expired";
    }
    return inv.status;
  }

  async settle(paymentHash: Hash256, preimage: Hash256) {
    if ((await paymentHashFor(preimage)) !== paymentHash) throw new Error("Preimage doesn't match the payment hash");
    if (this.set(paymentHash, ["Received"], "Paid") === 0 && this.row(paymentHash)?.status !== "Paid") {
      throw new Error("Invoice isn't holding a payment");
    }
  }

  async cancel(paymentHash: Hash256) {
    this.set(paymentHash, ["Open", "Received", "Expired"], "Cancelled");
  }

  async payFromDemoWallet(invoiceAddress: string) {
    if (!invoiceAddress.startsWith(PREFIX)) return { status: "Failed" as const, error: "Not a simulated invoice" };
    const hash = invoiceAddress.slice(PREFIX.length) as Hash256;
    if ((await this.status(hash)) !== "Open") return { status: "Failed" as const, error: "Invoice isn't open" };
    this.set(hash, ["Open"], "Received");
    // A held payment stays in flight for the payer until it is settled or cancelled.
    return { status: "Inflight" as const };
  }
}
