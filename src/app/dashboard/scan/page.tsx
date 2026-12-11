import { NoShop } from "@/components/dashboard/no-shop";
import { PageHeader } from "@/components/dashboard/page-header";
import { Scanner } from "@/components/dashboard/scanner";
import { handoverQueue } from "@/server/queries";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Scan code" };

export default async function ScanPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  const { db, seller, simulated } = await sellerContext();
  if (!seller) return <NoShop />;

  const queue = handoverQueue(db, seller.id).map((o) => ({
    id: o.id,
    item: o.product.title,
    category: o.product.category,
    imageUrl: o.product.imageUrl,
    amountNaira: o.amountNaira,
    paymentHash: o.paymentHash,
    expiresAt: o.expiresAt,
    buyerContact: o.buyerContact,
  }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Scan code" description="Scan only after the buyer has checked the item. The money is released the moment the code matches." />
      <Scanner queue={queue} preselect={order?.toUpperCase()} simulated={simulated} />
    </div>
  );
}
