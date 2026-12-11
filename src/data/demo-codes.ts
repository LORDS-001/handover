/**
 * DEMO ONLY. Buyer codes for the seeded demo orders, so the buyer order page
 * can show a QR and the seller scan page can verify it without a real checkout.
 *
 * In the real flow the code is generated in the buyer's browser and never
 * reaches the server before handover. These values exist only for seeded
 * orders in a demo database; real orders are never in this list.
 */
export const DEMO_CODES: Record<string, `0x${string}`> = {
  "HO-DEMOLCK1": "0x7ee547cbffe582a368a7171d5c2df8867e9c2e7e18c81a6167efb530f9713207",
  "HO-DEMOLCK2": "0x107bda65fc4d01089ca31dcf0f9d8d24debac4ab51414795c97f97147ede5786",
  "HO-DEMOLCK3": "0xc88d78b5352dc1d111e9e5a068b693b518c0567caea3a8cc8df2d9d513423713",
  "HO-DEMOPAY1": "0x845362322836009dc6822e80b941fa6ecf2deb119447d3bfeb386583cf1830c6",
  "HO-DEMODONE": "0x993c7f1bffaa0bfe695c9bbc26c73040a751ae665e15eb5fe1a1d600bb97a9e8",
  "HO-DEMORFND": "0x0d0927152eb3e96a2fdf4831e696d3e87e95d4abf93c67e2cdcc9ca7675a6d43",
};

export const isDemoOrder = (id: string) => id in DEMO_CODES;
