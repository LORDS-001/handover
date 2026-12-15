import { bytesToHex, hexToBytes } from "../secret";

/*
 * What a buyer can say about an order, with no account:
 *   - a problem report while the money is locked, proven with a key derived from their code;
 *   - a 1-5 star rating once it's released, proven with the code itself (by then the seller has it anyway).
 * Shared by the browser and the server.
 */

export const REPORT_REASONS = ["not_as_described", "not_received", "seller_unresponsive", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_LABEL: Record<ReportReason, string> = {
  not_as_described: "The item isn't as described",
  not_received: "I haven't received it",
  seller_unresponsive: "The seller isn't responding",
  other: "Something else",
};

export const MAX_REPORT_NOTE = 280;
export const MAX_RATING_COMMENT = 200;

async function sha256(bytes: Uint8Array): Promise<`0x${string}`> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes as BufferSource);
  return `0x${bytesToHex(new Uint8Array(digest))}`;
}

/**
 * The buyer's report key, derived from their code so there's nothing extra to keep.
 * It's a one-way hash, so sending it never reveals the code (which would let anyone release the money).
 */
export function buyerKeyFor(preimageHex: string): Promise<`0x${string}`> {
  const bytes = hexToBytes(preimageHex);
  if (bytes.length !== 32) throw new Error("Code must be 32 bytes");
  return sha256(new TextEncoder().encode(`handover-buyer-key:${bytesToHex(bytes)}`));
}

/** What the server stores at checkout: the hash of the key, so a database leak can't be used to file reports. */
export function buyerKeyHash(keyHex: string): Promise<`0x${string}`> {
  return sha256(hexToBytes(keyHex));
}
