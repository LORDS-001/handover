import type { Channel } from "./types";

/** fnn reports the funding outpoint as 0x + tx hash + index, or as { tx_hash, index }, depending on version. */
export function fundingTxOf(channel: Channel): string | null {
  const out = channel.channel_outpoint as unknown;
  if (typeof out === "string" && /^0x[0-9a-f]{64}/i.test(out)) return out.slice(0, 66).toLowerCase();
  if (out && typeof out === "object" && typeof (out as { tx_hash?: unknown }).tx_hash === "string") {
    const hash = (out as { tx_hash: string }).tx_hash;
    return /^0x[0-9a-f]{64}$/i.test(hash) ? hash.toLowerCase() : null;
  }
  return null;
}

