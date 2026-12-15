/**
 * The seeded demo shops (npm run seed:demo). Anyone can sign in to the first one with
 * "Try the demo shop", so it is a shared account: no cash-out, no profile edits, and
 * buyers' contact details stay hidden.
 */
export const DEMO_SHOP_SLUG = "tola-thrift";

/** Products a visitor added to the demo shop are tidied away after this long. */
export const DEMO_PRODUCT_TTL_MS = 24 * 60 * 60 * 1000;

export function isDemoSeller(sellerId: string) {
  return sellerId.startsWith("SL-DEMO");
}

/** The seeded shops sign in with addresses on this made-up domain; nothing is ever sent there. */
export function isDemoEmail(email: string) {
  return email.trim().toLowerCase().endsWith("@demo.handover");
}
