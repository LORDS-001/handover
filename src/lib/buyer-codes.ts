/**
 * The buyer's codes live only in their browser (PRD B2). This keeps them in
 * localStorage keyed by order id, and builds the QR payload and recovery copy.
 * Client-only: every function guards against storage being unavailable.
 */
import { preimageToCode } from "./secret";

const KEY = "handover.codes";

type Store = Record<string, { code: `0x${string}`; savedAt: number; productId?: string; shortCode?: string }>;

function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function saveCode(orderId: string, code: `0x${string}`, productId?: string) {
  try {
    const store = read();
    productId ??= store[orderId]?.productId;
    localStorage.setItem(KEY, JSON.stringify({ ...store, [orderId]: { ...store[orderId], code, savedAt: Date.now(), productId } }));
  } catch {
    /* private mode: the recovery copy is the fallback */
  }
}

export function loadCode(orderId: string): `0x${string}` | null {
  return read()[orderId]?.code ?? null;
}

/** The optional short code (lib/short-code.ts), kept next to the long one. */
export function saveShortCode(orderId: string, shortCode: string) {
  try {
    const store = read();
    if (!store[orderId]) return;
    localStorage.setItem(KEY, JSON.stringify({ ...store, [orderId]: { ...store[orderId], shortCode } }));
  } catch {
    /* private mode: the page still shows it until it's closed */
  }
}

export function loadShortCode(orderId: string): string | null {
  return read()[orderId]?.shortCode ?? null;
}

/** Long enough to cover the payment window plus the hold. */
const RECENT_MS = 48 * 3_600_000;

/** The newest order this device started for a product in the last two days, so the buyer can get back to it. */
export function recentOrderFor(productId: string, now = Date.now()): string | null {
  let best: { id: string; at: number } | null = null;
  for (const [id, v] of Object.entries(read())) {
    if (v.productId === productId && now - v.savedAt < RECENT_MS && (!best || v.savedAt > best.at)) best = { id, at: v.savedAt };
  }
  return best?.id ?? null;
}

/** What the seller's camera reads: version, order id, preimage. */
export function qrPayload(orderId: string, code: `0x${string}`) {
  return `HO1.${orderId}.${code.slice(2)}`;
}

/** Parse a scanned QR payload. Returns null for anything else (a typed code is handled by parseCode). */
export function parseQrPayload(text: string): { orderId: string; code: `0x${string}` } | null {
  const m = /^HO1\.(HO-[0-9A-Z]{8})\.([0-9a-f]{64})$/i.exec(text.trim());
  return m ? { orderId: m[1].toUpperCase(), code: `0x${m[2].toLowerCase()}` } : null;
}

export function recoveryText(args: { orderId: string; code: `0x${string}`; shortCode?: string | null; item: string; seller: string; amount: string; link: string }) {
  return [
    "HANDOVER — RECOVERY COPY",
    "",
    `Order:  ${args.orderId}`,
    `Item:   ${args.item}`,
    `Seller: ${args.seller}`,
    `Amount: ${args.amount}`,
    "",
    "Your code (show it only after you have checked the item):",
    preimageToCode(args.code),
    ...(args.shortCode ? ["", `Short code (works the same): ${args.shortCode}`] : []),
    "",
    `Order page: ${args.link}`,
    "",
    "Keep this private. Anyone with this code can release your payment to the seller.",
    "If the handover doesn't happen, you don't need this: your money comes back automatically.",
  ].join("\n");
}

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
