import { formatVolume } from "@/components/storefront/track-record";
import { siteHost } from "@/server/auth";
import { photoDataUrl } from "@/server/og/card";
import { recordCard } from "@/server/og/record-card";
import { shopBySlug } from "@/server/queries";
import { database } from "@/server/services";

/** The seller's track record as a picture for WhatsApp Status and Instagram Stories. */
export async function GET(_req: Request, ctx: RouteContext<"/s/[slug]/card">) {
  const { slug } = await ctx.params;
  const db = await database();
  const shop = shopBySlug(db, slug);
  if (!shop) return new Response("Shop not found", { status: 404 });
  const { seller, record } = shop;
  return recordCard({
    name: seller.name,
    location: seller.location,
    verified: seller.verified,
    avatar: await photoDataUrl(seller.avatarUrl, { width: 260, height: 260 }),
    completed: record.completedOrders,
    completionRate: record.completionRate,
    ratingAverage: record.ratingAverage,
    ratingCount: record.ratingCount,
    volume: formatVolume(record.volumeNaira),
    link: `${siteHost()}/s/${seller.slug}`,
  });
}
