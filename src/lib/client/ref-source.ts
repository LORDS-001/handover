import type { OrderSource } from "@/lib/orders/service";

/*
 * Share links carry ?ref=whatsapp|instagram|x. The buyer may land on a shop and
 * click through to a product, so the source is kept for the browser session and
 * read at checkout.
 */
const KEY = "handover.ref";
const SOURCES: readonly string[] = ["whatsapp", "instagram", "x"];

export function captureRef(search: string) {
  const ref = new URLSearchParams(search).get("ref");
  if (!ref || !SOURCES.includes(ref)) return;
  try {
    sessionStorage.setItem(KEY, ref);
  } catch {
    /* storage blocked: the order is recorded as direct */
  }
}

export function readRef(): OrderSource {
  try {
    const ref = sessionStorage.getItem(KEY);
    return ref && SOURCES.includes(ref) ? (ref as OrderSource) : "direct";
  } catch {
    return "direct";
  }
}
