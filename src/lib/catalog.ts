export const CATEGORIES = [
  { id: "fashion", label: "Fashion" },
  { id: "gadgets", label: "Phones & gadgets" },
  { id: "food", label: "Food" },
  { id: "beauty", label: "Beauty" },
  { id: "home", label: "Home" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? "Other";

/** Platform fee on completed orders (PRD §14). */
export const PLATFORM_FEE_RATE = 0.01;

/** Shared-link sources (?ref=) the seller can generate. */
export const SHARE_SOURCES = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "instagram", label: "Instagram" },
  { id: "x", label: "X" },
  { id: "direct", label: "Direct link" },
] as const;
