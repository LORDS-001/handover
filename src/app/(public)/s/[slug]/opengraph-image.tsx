import { OG_SIZE, photoDataUrl, shareCard } from "@/server/og/card";
import { shopBySlug } from "@/server/queries";
import { database } from "@/server/services";

export const alt = "A shop on Handover";
export const size = OG_SIZE;
export const contentType = "image/png";

/** The preview card for a shared shop link: the shop's photo (or newest item) and its record. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await database();
  const shop = shopBySlug(db, slug);
  if (!shop) {
    return shareCard({ photo: null, eyebrow: "Handover", title: "Shop not found", headline: "", footer: "Pay with protection on Handover" });
  }
  const { seller, record, products } = shop;
  const photo = (await photoDataUrl(products[0]?.imageUrl, { width: 550, height: 550 })) ?? (await photoDataUrl(seller.avatarUrl, { width: 550, height: 550 }));
  const items = `${products.length} item${products.length === 1 ? "" : "s"}`;
  return shareCard({
    photo,
    eyebrow: seller.location ? `Shop · ${seller.location}` : "Shop",
    title: seller.name,
    headline: record.completedOrders > 0 ? `${record.completedOrders.toLocaleString("en-NG")} safe handovers` : items,
    footer: "Every order paid with protection",
  });
}
