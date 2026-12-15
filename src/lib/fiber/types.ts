/**
 * Fiber JSON-RPC types, from crates/fiber-lib/src/rpc/README.md (develop
 * branch, read 11 Dec 2026). Verify against the fnn version you deploy:
 * `node_info` returns `version` and `commit_hash`.
 *
 * Encoding notes:
 * - Hash256 is 0x-prefixed hex. Pubkey is hex WITHOUT 0x.
 * - Integers: CKB convention is 0x-prefixed hex strings. The README only says
 *   so explicitly for node_info fields, so `scripts/fiber-spike.ts` checks it.
 */

export type Hex = `0x${string}`;
export type Hash256 = Hex;
export type Pubkey = string;

export type Currency = "Fibb" | "Fibt" | "Fibd";
export type HashAlgorithm = "ckb_hash" | "sha256";

/** Open → Received (TLC held) → Paid (settled), or Cancelled / Expired. */
export type InvoiceStatus = "Open" | "Cancelled" | "Expired" | "Received" | "Paid";

/** Created → Inflight → Success | Failed */
export type PaymentStatus = "Created" | "Inflight" | "Success" | "Failed";

export interface Script {
  code_hash: Hex;
  hash_type: "type" | "data" | "data1" | "data2";
  args: Hex;
}

export interface NewInvoiceParams {
  amount: Hex;
  currency: Currency;
  description?: string;
  /** Set exactly one of payment_preimage / payment_hash. payment_hash => hold invoice. */
  payment_preimage?: Hash256;
  payment_hash?: Hash256;
  /** Invoice validity, seconds. */
  expiry?: Hex;
  /** TLC hold window, milliseconds. Documented range: 16 hours to 14 days. */
  final_expiry_delta?: Hex;
  udt_type_script?: Script;
  hash_algorithm?: HashAlgorithm;
  allow_mpp?: boolean;
}

export interface CkbInvoice {
  currency: Currency;
  amount?: Hex;
  signature?: string;
  data: {
    timestamp: Hex;
    payment_hash: Hash256;
    attrs: Record<string, unknown>[];
  };
}

export interface InvoiceResult {
  invoice_address: string;
  invoice: CkbInvoice;
}

export interface GetInvoiceResult extends InvoiceResult {
  status: InvoiceStatus;
}

export interface SendPaymentParams {
  invoice?: string;
  target_pubkey?: Pubkey;
  amount?: Hex;
  payment_hash?: Hash256;
  final_tlc_expiry_delta?: Hex;
  tlc_expiry_limit?: Hex;
  /** Seconds. */
  timeout?: Hex;
  max_fee_amount?: Hex;
  udt_type_script?: Script;
  allow_self_payment?: boolean;
  /** Pay target_pubkey directly, with no invoice; the node picks the secret and payment hash. */
  keysend?: boolean;
  dry_run?: boolean;
}

export interface PaymentResult {
  payment_hash: Hash256;
  payment_preimage?: Hash256 | null;
  status: PaymentStatus;
  created_at: Hex;
  last_updated_at: Hex;
  failed_error?: string | null;
  fee: Hex;
}

export interface NodeInfo {
  version: string;
  commit_hash: string;
  pubkey: Pubkey;
  node_name?: string | null;
  addresses: string[];
  chain_hash: Hash256;
  tlc_expiry_delta: Hex;
  tlc_min_value: Hex;
  channel_count: Hex;
  pending_channel_count: Hex;
  peers_count: Hex;
  [key: string]: unknown;
}

/** One entry of list_peers. Field names vary by fnn version, so all are optional. */
export interface PeerInfo {
  pubkey?: Pubkey;
  peer_id?: string;
  address?: string;
  [key: string]: unknown;
}

export interface Channel {
  channel_id: Hash256;
  is_public: boolean;
  pubkey: Pubkey;
  funding_udt_type_script?: Script | null;
  /** Adjacently tagged, e.g. { state_name: "ChannelReady" }. Logged by the spike to confirm shape. */
  state: unknown;
  local_balance: Hex;
  remote_balance: Hex;
  offered_tlc_balance: Hex;
  received_tlc_balance: Hex;
  enabled: boolean;
  tlc_expiry_delta: Hex;
  [key: string]: unknown;
}
