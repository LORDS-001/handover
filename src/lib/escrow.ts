import type { Config } from "./config";
import { FiberClient, fromHex, toHex } from "./fiber/client";
import type { Hash256, InvoiceStatus, PaymentStatus, Script } from "./fiber/types";

/**
 * What the order service needs from the payment rail. The only production
 * implementation is FiberEscrow; tests use an in-memory fake.
 */
export interface Escrow {
  /** Create a hold invoice from the payment hash only. The server never sees the preimage. */
  createHold(args: {
    paymentHash: Hash256;
    amount: bigint;
    description: string;
    expirySeconds: number;
  }): Promise<{ invoiceAddress: string }>;
  status(paymentHash: Hash256): Promise<InvoiceStatus>;
  /** Release the held payment to the seller. */
  settle(paymentHash: Hash256, preimage: Hash256): Promise<void>;
  /** Return the held payment to the buyer (or void an unpaid invoice). */
  cancel(paymentHash: Hash256): Promise<void>;
  /** [MOCK wallet] Pay from the hosted buyer-side node. */
  payFromDemoWallet(invoiceAddress: string): Promise<{ status: PaymentStatus; error?: string }>;
  /** Whether the hosted wallet can pay right now, and how much. Only real rails implement it. */
  demoWallet?(): Promise<DemoWalletStatus>;
  /** Seller cash-out, real rails only: read a payment request from the seller's own Fiber wallet... */
  readPaymentRequest?(invoice: string): Promise<PaymentRequest>;
  /** ...pay it from the platform node... */
  sendPayout?(invoice: string): Promise<{ status: PaymentStatus; error?: string }>;
  /** ...and follow it until it lands or fails. */
  payoutStatus?(paymentHash: Hash256): Promise<{ status: PaymentStatus; error?: string }>;
}

export interface PaymentRequest {
  paymentHash: Hash256;
  /** Base units; null when the wallet left the amount open. */
  amount: bigint | null;
  currency: string;
}

export interface DemoWalletStatus {
  /** Both nodes answer and the buyer node has a ready channel. */
  ready: boolean;
  /** Spendable in the buyer node's ready channels (shannons). */
  spendable: bigint;
  /** Why it isn't ready. */
  reason?: "platform_offline" | "wallet_offline" | "no_channel" | "channel_not_ready";
}

const channelState = (c: { state: unknown }) =>
  typeof c.state === "string" ? c.state : ((c.state as { state_name?: string } | null)?.state_name ?? "");

export class FiberEscrow implements Escrow {
  readonly seller: FiberClient;
  readonly buyer: FiberClient;
  private readonly udt?: Script;

  constructor(private readonly config: Config) {
    const onCall =
      config.FIBER_LOG_CALLS === "1"
        ? (side: string) =>
            (e: { method: string; params: unknown; result?: unknown; error?: unknown; ms: number }) =>
              console.log(
                `[fiber:${side}] ${e.method} ${e.error ? "ERROR" : "ok"} ${e.ms}ms`,
                JSON.stringify(e.error ? { params: e.params, error: String(e.error) } : { params: e.params, result: e.result }),
              )
        : () => undefined;

    this.seller = new FiberClient({ url: config.FIBER_SELLER_RPC_URL, token: config.FIBER_RPC_TOKEN, onCall: onCall("seller") });
    this.buyer = new FiberClient({ url: config.FIBER_BUYER_RPC_URL, token: config.FIBER_RPC_TOKEN, onCall: onCall("buyer") });
    if (config.NEXT_PUBLIC_PAYMENT_ASSET === "RUSD" && config.RUSD_CODE_HASH && config.RUSD_ARGS) {
      this.udt = { code_hash: config.RUSD_CODE_HASH as `0x${string}`, hash_type: config.RUSD_HASH_TYPE, args: config.RUSD_ARGS as `0x${string}` };
    }
  }

  async createHold({ paymentHash, amount, description, expirySeconds }: Parameters<Escrow["createHold"]>[0]) {
    const res = await this.seller.newInvoice({
      amount: toHex(amount),
      currency: this.config.FIBER_CURRENCY,
      description,
      payment_hash: paymentHash,
      hash_algorithm: "sha256",
      expiry: toHex(expirySeconds),
      final_expiry_delta: toHex(Math.round(this.config.INVOICE_FINAL_EXPIRY_HOURS * 3_600_000)),
      ...(this.udt ? { udt_type_script: this.udt } : {}),
    });
    return { invoiceAddress: res.invoice_address };
  }

  async status(paymentHash: Hash256) {
    return (await this.seller.getInvoice(paymentHash)).status;
  }

  async settle(paymentHash: Hash256, preimage: Hash256) {
    await this.seller.settleInvoice(paymentHash, preimage);
  }

  async cancel(paymentHash: Hash256) {
    await this.seller.cancelInvoice(paymentHash);
  }

  async payFromDemoWallet(invoiceAddress: string) {
    const res = await this.buyer.sendPayment({ invoice: invoiceAddress, timeout: toHex(60) });
    return { status: res.status, error: res.failed_error ?? undefined };
  }

  async readPaymentRequest(invoice: string): Promise<PaymentRequest> {
    const { invoice: parsed } = await this.seller.parseInvoice(invoice);
    return {
      paymentHash: parsed.data.payment_hash,
      amount: parsed.amount ? fromHex(parsed.amount) : null,
      currency: parsed.currency,
    };
  }

  async sendPayout(invoice: string) {
    const res = await this.seller.sendPayment({ invoice, timeout: toHex(60) });
    return { status: res.status, error: res.failed_error ?? undefined };
  }

  async payoutStatus(paymentHash: Hash256) {
    const res = await this.seller.getPayment(paymentHash);
    return { status: res.status, error: res.failed_error ?? undefined };
  }

  async demoWallet(): Promise<DemoWalletStatus> {
    let platformKey: string;
    try {
      platformKey = (await this.seller.nodeInfo()).pubkey;
    } catch {
      return { ready: false, spendable: BigInt(0), reason: "platform_offline" };
    }
    let channels;
    try {
      ({ channels } = await this.buyer.listChannels({ pubkey: platformKey }));
    } catch {
      return { ready: false, spendable: BigInt(0), reason: "wallet_offline" };
    }
    const ready = channels.filter((c) => channelState(c) === "ChannelReady" && c.enabled !== false);
    if (ready.length === 0) {
      return { ready: false, spendable: BigInt(0), reason: channels.length ? "channel_not_ready" : "no_channel" };
    }
    return { ready: true, spendable: ready.reduce((sum, c) => sum + BigInt(c.local_balance), BigInt(0)) };
  }
}
