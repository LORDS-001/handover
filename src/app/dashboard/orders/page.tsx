import { ScanLine } from "lucide-react";
import Link from "next/link";
import { NoShop } from "@/components/dashboard/no-shop";
import { OrdersTable } from "@/components/dashboard/orders-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { ORDER_STATES, type OrderState } from "@/lib/orders/state";
import { orderCounts, sellerOrders } from "@/server/queries";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status, q } = await searchParams;
  const { db, seller } = await sellerContext();
  if (!seller) return <NoShop />;

  const orders = sellerOrders(db, seller.id);
  const counts = orderCounts(db, seller.id);
  const initial = (ORDER_STATES as readonly string[]).includes(status ?? "") ? (status as OrderState) : "all";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Orders"
        description={
          counts.locked > 0
            ? `${counts.locked} locked and waiting for handover. Scan the buyer's code when you meet.`
            : "Every order, from payment to handover."
        }
        actions={
          <Link
            href="/dashboard/scan"
            className="inline-flex h-11 items-center gap-2 rounded-control bg-accent px-4 font-medium text-on-accent hover:bg-accent-hover"
          >
            <ScanLine size={18} aria-hidden />
            Scan a code
          </Link>
        }
      />
      <OrdersTable
        title="All orders"
        viewAll={false}
        counts={counts}
        initialFilter={initial}
        initialQuery={typeof q === "string" ? q.slice(0, 80) : ""}
        orders={orders.map((o) => ({
          id: o.id,
          item: o.product.title,
          createdAt: o.createdAt,
          amountNaira: o.amountNaira,
          source: o.source,
          state: o.state,
        }))}
      />
    </div>
  );
}
