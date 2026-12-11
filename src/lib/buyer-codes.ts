/**
 * The buyer's codes live only in their browser (PRD B2). This keeps them in
 * localStorage keyed by order id, and builds the QR payload and recovery copy.
 * Client-only: every function guards against storage being unavailable.
 */
import { preimageToCode } from "./secret";

const KEY = "handover.codes";

type Store = Record<string, { code: `0x${string}`; savedAt: number }>;

function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function saveCode(orderId: string, code: `0x${string}`) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), [orderId]: { code, savedAt: Date.now() } }));
  } catch {
    /* private mode: the recovery copy is the fallback */
  }
}

export function loadCode(orderId: string): `0x${string}` | null {
  return read()[orderId]?.code ?? null;
}

/* [PREVIEW] Orders made in the simulated checkout aren't on the server yet, so
   the order page reads them from this browser. Removed when checkout is wired. */
const PREVIEW_KEY = "handover.previewOrders";

export interface PreviewOrder {
  id: string;
  amountNaira: number;
  item: string;
  sellerName: string;
  sellerSlug: string;
  productId: string;
  category: string;
  imageUrl: string | null;
  lockedAt: number;
  expiresAt: number;
  paymentHash: string;
}

export function savePreviewOrder(order: PreviewOrder) {
  try {
    const all = JSON.parse(localStorage.getItem(PREVIEW_KEY) ?? "{}");
    localStorage.setItem(PREVIEW_KEY, JSON.stringify({ ...all, [order.id]: order }));
  } catch {
    /* ignore */
  }
}

export function loadPreviewOrder(id: string): PreviewOrder | null {
  try {
    return JSON.parse(localStorage.getItem(PREVIEW_KEY) ?? "{}")[id] ?? null;
  } catch {
    return null;
  }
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

export function recoveryText(args: { orderId: string; code: `0x${string}`; item: string; seller: string; amount: string; link: string }) {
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
