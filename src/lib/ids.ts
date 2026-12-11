const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Short, readable, unambiguous IDs, e.g. order "HO-7K2P9QXM". */
export function shortId(prefix: string, length = 8): string {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += ALPHABET[b & 31];
  return `${prefix}-${out}`;
}

export const newOrderId = () => shortId("HO");
export const newProductId = () => shortId("PR");
export const newSellerId = () => shortId("SL");
