import { NoShop } from "@/components/dashboard/no-shop";
import { PageHeader } from "@/components/dashboard/page-header";
import { Scanner } from "@/components/dashboard/scanner";
import { isDemoSeller } from "@/lib/demo";
import { handoverQueue } from "@/server/queries";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Scan code" };

export default async function ScanPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  const { db, seller, simulated } = await sellerContext();
  if (!seller) return <NoShop />;

  // Paid from the demo wallet: test money, so the success screen shouldn't promise a cash-out.
  const demoPaid = new Set(
    (
      db
        .prepare(
          `SELECT e.order_id FROM events e JOIN orders o ON o.id = e.order_id
           WHERE e.type = 'demo_wallet_paid' AND o.seller_id = ? AND o.state = 'locked'`,
        )
        .all(seller.id) as { order_id: string }[]
    ).map((r) => r.order_id),
  );
  const queue = handoverQueue(db, seller.id).map((o) => ({
    id: o.id,
    item: o.product.title,
    category: o.product.category,
    imageUrl: o.product.imageUrl,
    amountNaira: o.amountNaira,
    paymentHash: o.paymentHash,
    expiresAt: o.expiresAt,
    buyerContact: isDemoSeller(seller.id) ? null : o.buyerContact,
    testMoney: demoPaid.has(o.id),
  }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Scan code" description="Scan only after the buyer has checked the item. The money is released the moment the code matches." />
      <Scanner queue={queue} preselect={order?.toUpperCase()} simulated={simulated} />
    </div>
  );
}
