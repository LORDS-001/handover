/**
 * The buyer's handover code.
 *
 * The code is a 32-byte random preimage. Its sha256 hash is the Fiber payment
 * hash. The browser generates the code before paying; the server only ever
 * sees the hash until the seller scans the code at handover.
 *
 * Works in the browser and in Node 20+ (both expose Web Crypto on globalThis).
 */

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (const b of bytes) out += b.toString(16).padStart(2, "0");
  return out;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
    throw new Error("Invalid hex string");
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/** A fresh 32-byte preimage, 0x-prefixed hex (Fiber's Hash256 format). */
export function generatePreimage(): `0x${string}` {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return `0x${bytesToHex(bytes)}`;
}

/** sha256(preimage) as 0x-prefixed hex — the Fiber payment hash. */
export async function paymentHashFor(preimageHex: string): Promise<`0x${string}`> {
  const bytes = hexToBytes(preimageHex);
  if (bytes.length !== 32) throw new Error("Preimage must be 32 bytes");
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes as BufferSource);
  return `0x${bytesToHex(new Uint8Array(digest))}`;
}

export function isHash256(value: string): boolean {
  return /^0x[0-9a-f]{64}$/.test(value);
}

/**
 * Human-readable form of the code: Crockford base32, grouped in fours.
 * 32 bytes -> 52 characters -> 13 groups. Used for the "recovery copy" and
 * manual entry when a camera isn't available.
 */
export function preimageToCode(preimageHex: string): string {
  const bytes = hexToBytes(preimageHex);
  let bits = 0;
  let value = 0;
  let out = "";
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += CROCKFORD[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
    value &= (1 << bits) - 1;
  }
  if (bits > 0) out += CROCKFORD[(value << (5 - bits)) & 31];
  return out.match(/.{1,4}/g)!.join("-");
}

/**
 * Parse anything the seller might submit: a 0x hex preimage (from the QR) or
 * a typed Crockford code (dashes, spaces, lowercase, and I/L/O confusions are
 * tolerated). Returns 0x-prefixed hex, or null if it isn't a 32-byte value.
 */
export function parseCode(input: string): `0x${string}` | null {
  const trimmed = input.trim();
  if (/^(0x)?[0-9a-fA-F]{64}$/.test(trimmed)) {
    return `0x${trimmed.replace(/^0x/, "").toLowerCase()}`;
  }
  const normalised = trimmed
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/[IL]/g, "1")
    .replace(/O/g, "0");
  if (normalised.length !== 52) return null;
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of normalised) {
    const idx = CROCKFORD.indexOf(ch);
    if (idx === -1) return null;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
    value &= (1 << bits) - 1;
  }
  // 52 * 5 = 260 bits: 32 bytes plus 4 padding bits, which must be zero.
  if (bytes.length !== 32 || value !== 0) return null;
  return `0x${bytesToHex(Uint8Array.from(bytes))}`;
}
