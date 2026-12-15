import { NoShop } from "@/components/dashboard/no-shop";
import { PageHeader } from "@/components/dashboard/page-header";
import { RecordCardShare } from "@/components/dashboard/record-card-share";
import { ShareLinks } from "@/components/dashboard/share-links";
import { Card, CardHeader } from "@/components/ui/cards";
import { SourceChip } from "@/components/ui/chips";
import { ORDER_SOURCES, type OrderSource } from "@/lib/orders/service";
import { formatNaira } from "@/lib/money";
import { sellerProducts, trackRecord } from "@/server/queries";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Share links" };

export default async function SharePage() {
  const { db, seller } = await sellerContext();
  if (!seller) return <NoShop />;

  const products = sellerProducts(db, seller.id).filter((p) => p.status === "active" && p.stock > 0);
  const bySource = db
    .prepare(
      `SELECT source, COUNT(*) AS orders, COALESCE(SUM(CASE WHEN state = 'completed' THEN amount_naira END), 0) AS sold
       FROM orders WHERE seller_id = ? AND state != 'created' GROUP BY source`,
    )
    .all(seller.id) as { source: OrderSource; orders: number; sold: number }[];
  const total = bySource.reduce((n, r) => n + r.orders, 0) || 1;
  const record = trackRecord(db, seller.id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Share links" description="Paste these where your buyers already are." />
      <ShareLinks
        shop={{ name: seller.display_name, slug: seller.shop_slug }}
        products={products.map((p) => ({ id: p.id, title: p.title, priceNaira: p.priceNaira, category: p.category, imageUrl: p.imageUrl }))}
      />
      <Card>
        <CardHeader title="Your track-record card" subtitle="A picture sized for WhatsApp Status and Instagram Stories." />
        <RecordCardShare
          slug={seller.shop_slug}
          name={seller.display_name}
          version={`${record.completedOrders}-${record.ratingCount}-${record.openReports}`}
        />
      </Card>
      <Card>
        <CardHeader title="Where your orders come from" subtitle="All time, by the link the buyer used." />
        <ul className="flex flex-col gap-4">
          {ORDER_SOURCES.map((s) => {
            const row = bySource.find((r) => r.source === s) ?? { orders: 0, sold: 0 };
            const pct = Math.round((row.orders / total) * 100);
            return (
              <li key={s} className="grid grid-cols-[110px_minmax(0,1fr)_auto] sm:grid-cols-[130px_minmax(0,1fr)_auto] items-center gap-4">
                <span>
                  <SourceChip source={s} />
                </span>
                <div className="h-2.5 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={`${pct}% of orders`}>
                  <div className="h-full rounded-full bg-[var(--chart-1)]" style={{ width: `${pct}%` }} />
                </div>
                <p className="num whitespace-nowrap text-right text-small">
                  <span className="font-bold">{row.orders}</span> orders · <span className="text-text-2">{formatNaira(row.sold)}</span>
                </p>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
