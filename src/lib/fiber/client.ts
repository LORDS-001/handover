import type {
  Channel,
  CkbInvoice,
  GetInvoiceResult,
  Hash256,
  Hex,
  InvoiceResult,
  NewInvoiceParams,
  NodeInfo,
  PeerInfo,
  PaymentResult,
  SendPaymentParams,
} from "./types";

export class FiberRpcError extends Error {
  constructor(
    public readonly method: string,
    public readonly code: number | undefined,
    message: string,
    public readonly data?: unknown,
  ) {
    super(`Fiber ${method} failed: ${message}`);
    this.name = "FiberRpcError";
  }
}

export function toHex(value: bigint | number): Hex {
  const n = typeof value === "bigint" ? value : BigInt(value);
  if (n < BigInt(0)) throw new Error("Negative values can't be hex-encoded");
  return `0x${n.toString(16)}`;
}

/** Accepts 0x hex strings, decimal strings or numbers (encoding is unconfirmed). */
export function fromHex(value: string | number | bigint): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") return BigInt(value);
  return BigInt(value);
}

export interface FiberClientOptions {
  url: string;
  /** Optional bearer token if the node's RPC is protected (biscuit auth). */
  token?: string;
  timeoutMs?: number;
  /** Hook for the demo video: log every call and result. */
  onCall?: (entry: { method: string; params: unknown; result?: unknown; error?: unknown; ms: number }) => void;
}

/** Minimal JSON-RPC 2.0 client for one Fiber node (fnn). */
export class FiberClient {
  private nextId = 1;

  constructor(private readonly opts: FiberClientOptions) {}

  async call<T>(method: string, params: unknown[] = []): Promise<T> {
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.opts.timeoutMs ?? 15_000);
    try {
      const res = await fetch(this.opts.url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(this.opts.token ? { authorization: `Bearer ${this.opts.token}` } : {}),
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: this.nextId++, method, params }),
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new FiberRpcError(method, res.status, `HTTP ${res.status} ${res.statusText}`);
      }
      const body = (await res.json()) as {
        result?: T;
        error?: { code: number; message: string; data?: unknown };
      };
      if (body.error) {
        throw new FiberRpcError(method, body.error.code, body.error.message, body.error.data);
      }
      this.opts.onCall?.({ method, params, result: body.result, ms: Date.now() - started });
      return body.result as T;
    } catch (error) {
      this.opts.onCall?.({ method, params, error, ms: Date.now() - started });
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  nodeInfo() {
    return this.call<NodeInfo>("node_info");
  }

  listPeers() {
    return this.call<{ peers: PeerInfo[] }>("list_peers", []);
  }

  /** Connect by multiaddr, or by pubkey (the node looks the address up in its network map). */
  connectPeer(params: { address?: string; pubkey?: string }) {
    return this.call<null>("connect_peer", [params]);
  }

  listChannels(params: { pubkey?: string; include_closed?: boolean } = {}) {
    return this.call<{ channels: Channel[] }>("list_channels", [params]);
  }

  newInvoice(params: NewInvoiceParams) {
    if (params.payment_hash && params.payment_preimage) {
      throw new Error("Set payment_hash or payment_preimage, not both");
    }
    return this.call<InvoiceResult>("new_invoice", [params]);
  }

  /** Decodes an invoice string (amount, currency, payment hash) without paying it. */
  parseInvoice(invoice: string) {
    return this.call<{ invoice: CkbInvoice }>("parse_invoice", [{ invoice }]);
  }

  getInvoice(paymentHash: Hash256) {
    return this.call<GetInvoiceResult>("get_invoice", [{ payment_hash: paymentHash }]);
  }

  /** Releases a held payment to the invoice owner. */
  settleInvoice(paymentHash: Hash256, paymentPreimage: Hash256) {
    return this.call<null>("settle_invoice", [
      { payment_hash: paymentHash, payment_preimage: paymentPreimage },
    ]);
  }

  /** Cancels an Open/Expired invoice, or a Received one whose preimage isn't stored. Held TLCs fail back to the payer. */
  cancelInvoice(paymentHash: Hash256) {
    return this.call<GetInvoiceResult>("cancel_invoice", [{ payment_hash: paymentHash }]);
  }

  sendPayment(params: SendPaymentParams) {
    return this.call<PaymentResult>("send_payment", [params]);
  }

  getPayment(paymentHash: Hash256) {
    return this.call<PaymentResult>("get_payment", [{ payment_hash: paymentHash }]);
  }
}
