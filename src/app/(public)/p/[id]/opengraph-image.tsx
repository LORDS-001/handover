import { categoryLabel } from "@/lib/catalog";
import { formatNaira } from "@/lib/money";
import { OG_SIZE, photoDataUrl, shareCard } from "@/server/og/card";
import { productById } from "@/server/queries";
import { database } from "@/server/services";

export const alt = "Item for sale on Handover";
export const size = OG_SIZE;
export const contentType = "image/png";

/** The preview card for a shared product link. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await database();
  const data = productById(db, id);
  if (!data || data.product.status !== "active") {
    return shareCard({ photo: null, eyebrow: "Handover", title: "This item isn't available", headline: "", footer: "Pay with protection on Handover" });
  }
  const p = data.product;
  return shareCard({
    photo: await photoDataUrl(p.images[0] ?? p.imageUrl, { width: 550, height: 550 }),
    eyebrow: `${categoryLabel(p.category)} · ${p.seller.name}`,
    title: p.title,
    headline: p.stock > 0 ? formatNaira(p.priceNaira) : `${formatNaira(p.priceNaira)} · Sold out`,
    footer: "Money stays locked until you get it",
  });
}
