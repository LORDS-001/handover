/**
 * The optional short code: 10 characters a seller can type at a handover instead of the
 * 52-character code. The full secret still never leaves the buyer's phone in the clear:
 * the phone encrypts it with a key derived from the short code and uploads only that
 * sealed copy. Typing the short code lets the server open it and release the payment.
 *
 * Trade-off, stated in the UI: with a short code, Handover holds a sealed copy of the
 * secret. 50 random bits behind PBKDF2 make opening it without the code impractical,
 * and online guesses are rate-limited. Buyers who don't want that keep the long code.
 *
 * Works in the browser and in Node (both have Web Crypto).
 */

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32: no I, L, O, U
const LENGTH = 10; // 50 bits
const ITERATIONS = 150_000;

export interface SealedCode {
  v: 1;
  iv: string; // base64, 12 bytes
  ct: string; // base64, AES-GCM ciphertext of the 32-byte secret plus tag
}

/** A fresh short code, shown as "K7Q2M-9XH4P". */
export function generateShortCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(LENGTH));
  const chars = Array.from(bytes, (b) => ALPHABET[b & 31]).join("");
  return `${chars.slice(0, 5)}-${chars.slice(5)}`;
}

/** Normalises what a seller typed (any case, spaces or dashes, I/L→1, O→0). Null if it isn't a short code. */
export function parseShortCode(input: string): string | null {
  const s = input
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/[IL]/g, "1")
    .replace(/O/g, "0");
  if (s.length !== LENGTH || [...s].some((c) => !ALPHABET.includes(c))) return null;
  return s;
}

const toB64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hexToBytes = (hex: string) => Uint8Array.from(hex.replace(/^0x/, "").match(/../g) ?? [], (h) => parseInt(h, 16));
const bytesToHex = (b: Uint8Array) => `0x${Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("")}` as const;

async function keyFor(shortCode: string, orderId: string) {
  const canonical = parseShortCode(shortCode);
  if (!canonical) throw new Error("Not a short code");
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey("raw", enc.encode(canonical), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: enc.encode(`handover-short-code:${orderId}`), iterations: ITERATIONS },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** Seals the buyer's 32-byte secret under the short code, bound to this order. */
export async function sealSecret(secret: `0x${string}`, shortCode: string, orderId: string): Promise<SealedCode> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFor(shortCode, orderId);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(orderId) }, key, hexToBytes(secret)));
  return { v: 1, iv: toB64(iv), ct: toB64(ct) };
}

/** Opens a sealed secret. Null when the code is wrong (the AES-GCM tag fails) or the box is malformed. */
export async function openSecret(box: SealedCode, shortCode: string, orderId: string): Promise<`0x${string}` | null> {
  try {
    const key = await keyFor(shortCode, orderId);
    const plain = new Uint8Array(
      await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(box.iv), additionalData: new TextEncoder().encode(orderId) }, key, fromB64(box.ct)),
    );
    return plain.length === 32 ? bytesToHex(plain) : null;
  } catch {
    return null;
  }
}

/** Shape check for a box arriving from a browser. */
export function isSealedCode(x: unknown): x is SealedCode {
  if (!x || typeof x !== "object") return false;
  const b = x as Record<string, unknown>;
  return b.v === 1 && typeof b.iv === "string" && b.iv.length === 16 && typeof b.ct === "string" && b.ct.length === 64;
}
