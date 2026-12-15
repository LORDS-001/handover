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
  /** Seller cash-out, real rails only: can the platform node reach this wallet right now?... */
  canReach?(walletId: string, amount: bigint): Promise<boolean>;
  /** ...pay it straight from the platform node (no invoice needed)... */
  sendPayout?(to: { walletId: string; amount: bigint }): Promise<PayoutResult>;
  /** ...and follow it until it lands or fails. */
  payoutStatus?(paymentHash: Hash256): Promise<{ status: PaymentStatus; error?: string }>;
}

export interface PayoutResult {
  paymentHash: Hash256;
  status: PaymentStatus;
  error?: string;
}

export interface DemoWalletStatus {
  /** Both nodes answer and the buyer node has a ready channel. */
  ready: boolean;
  /** Spendable in the buyer node's ready channels (shannons). */
  spendable: bigint;
  /** Why it isn't ready. */
  reason?: "platform_offline" | "wallet_offline" | "no_channel" | "channel_not_ready" | "not_connected";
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
    // After either node restarts, its channels still read "ready" but nothing can travel until they reconnect.
    const platform = await this.seller.nodeInfo().catch(() => null);
    if (platform) await this.ensureConnected(platform.pubkey, platform.addresses);
    const res = await this.buyer.sendPayment({ invoice: invoiceAddress, timeout: toHex(60) });
    return { status: res.status, error: res.failed_error ?? undefined };
  }

  /** Keysend: the platform node pays the seller's wallet by its node ID. */
  private keysend(walletId: string, amount: bigint, dryRun = false) {
    return this.seller.sendPayment({
      target_pubkey: walletId,
      amount: toHex(amount),
      keysend: true,
      timeout: toHex(60),
      ...(dryRun ? { dry_run: true } : {}),
      ...(this.udt ? { udt_type_script: this.udt } : {}),
    });
  }

  async canReach(walletId: string, amount: bigint) {
    try {
      const res = await this.keysend(walletId, amount, true);
      return res.status !== "Failed";
    } catch {
      return false;
    }
  }

  async sendPayout({ walletId, amount }: { walletId: string; amount: bigint }) {
    const res = await this.keysend(walletId, amount);
    return { paymentHash: res.payment_hash, status: res.status, error: res.failed_error ?? undefined };
  }

  async payoutStatus(paymentHash: Hash256) {
    const res = await this.seller.getPayment(paymentHash);
    return { status: res.status, error: res.failed_error ?? undefined };
  }

  /**
   * The demo wallet and the platform node run side by side; when either restarts (a server
   * update reruns the setup script), the link between them drops and isn't restored on its own.
   * Reconnect if needed. Returns false only when we know they're apart and couldn't rejoin.
   */
  /** How long to wait for a reconnect, and for channels to settle after it. Tests shorten these. */
  reconnectTiming = { waitMs: 8000, pollMs: 500, settleMs: 1500 };

  async ensureConnected(platformKey: string, platformAddresses: string[] = []): Promise<boolean> {
    const { waitMs, pollMs, settleMs } = this.reconnectTiming;
    const linked = async (): Promise<boolean | null> => {
      try {
        const { peers } = await this.buyer.listPeers();
        if (peers.length === 0) return false; // connected to nobody, so not to the platform node either
        if (!peers.some((p) => typeof p.pubkey === "string")) return null; // this fnn doesn't say; don't block payments
        return peers.some((p) => p.pubkey === platformKey);
      } catch {
        return null;
      }
    };
    const now = await linked();
    if (now !== false) return true;

    // Same machine: dial the platform node's P2P port on the host its RPC uses.
    const port = platformAddresses.map((a) => a.match(/\/tcp\/(\d+)/)?.[1]).find(Boolean) ?? "8228";
    const host = new URL(this.config.FIBER_SELLER_RPC_URL).hostname;
    const address = `/${/^\d+(\.\d+){3}$/.test(host) ? "ip4" : "dns4"}/${host}/tcp/${port}`;
    console.warn(`[fiber] demo wallet isn't connected to the platform node; reconnecting via ${address}`);
    await this.buyer.connectPeer({ address }).catch(() => this.buyer.connectPeer({ pubkey: platformKey }).catch(() => null));
    for (let waited = 0; waited < waitMs; waited += pollMs) {
      await new Promise((r) => setTimeout(r, pollMs));
      if ((await linked()) !== false) {
        await new Promise((r) => setTimeout(r, settleMs)); // let the channels re-establish
        return true;
      }
    }
    return false;
  }

  async demoWallet(): Promise<DemoWalletStatus> {
    let platformKey: string;
    let platformAddresses: string[] = [];
    try {
      const info = await this.seller.nodeInfo();
      platformKey = info.pubkey;
      platformAddresses = info.addresses ?? [];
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
    if (!(await this.ensureConnected(platformKey, platformAddresses))) {
      return { ready: false, spendable: BigInt(0), reason: "not_connected" };
    }
    return { ready: true, spendable: ready.reduce((sum, c) => sum + BigInt(c.local_balance), BigInt(0)) };
  }
}
