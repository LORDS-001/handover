import { ArrowDownLeft, Lock, Receipt, Wallet } from "lucide-react";
import Link from "next/link";
import { CashOut } from "@/components/dashboard/cash-out";
import { NoShop } from "@/components/dashboard/no-shop";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardHeader, StatCard } from "@/components/ui/cards";
import { PLATFORM_FEE_RATE } from "@/lib/catalog";
import { formatNaira } from "@/lib/money";
import { formatDateTime } from "@/lib/time";
import { wallet } from "@/server/queries";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Wallet" };

export default async function WalletPage() {
  const { db, seller } = await sellerContext();
  if (!seller) return <NoShop />;
  const w = wallet(db, seller.id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Wallet" description="Money released to you after each handover." />

      <section className="flex flex-col gap-6 rounded-card bg-ink p-6 text-on-ink dark:border dark:border-border dark:bg-surface-2 dark:text-text sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <p className="flex items-center gap-2 text-small opacity-75">
            <Wallet size={16} aria-hidden />
            Available to cash out
          </p>
          <p className="num mt-2 text-display font-bold">{formatNaira(w.balanceNaira)}</p>
          <p className="mt-1 text-small opacity-75">
            Plus <span className="num font-medium">{formatNaira(w.lockedNaira)}</span> locked in orders waiting for handover.
          </p>
        </div>
        <CashOut balance={w.balanceNaira} />
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard icon={ArrowDownLeft} label="Released to you" value={formatNaira(w.releasedNaira)} hint="All time" />
        <StatCard icon={Lock} label="Locked now" value={formatNaira(w.lockedNaira)} hint="Released when you scan" />
        <StatCard icon={Receipt} label={`Fees (${PLATFORM_FEE_RATE * 100}%)`} value={formatNaira(w.feesNaira)} hint="Only on completed orders" />
      </div>

      <Card>
        <CardHeader title="Recent releases" subtitle="Each one is an order you handed over." />
        {w.recent.length === 0 ? (
          <p className="py-8 text-center text-small text-text-2">Nothing released yet. Your first handover will show up here.</p>
        ) : (
          <ul className="flex flex-col">
            {w.recent.map((o) => {
              const fee = Math.round(o.amountNaira * PLATFORM_FEE_RATE);
              return (
                <li key={o.id} className="border-t border-border first:border-t-0">
                  <Link href={`/dashboard/orders/${o.id}`} className="-mx-2 flex items-center gap-3 rounded-stat px-2 py-3 hover:bg-surface-2">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success-soft text-success">
                      <ArrowDownLeft size={18} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-body font-medium">{o.product.title}</p>
                      <p className="num text-caption text-text-2">
                        {o.completedAt ? formatDateTime(o.completedAt) : ""} · <span className="mono">{o.id}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="num text-body font-bold text-success">+{formatNaira(o.amountNaira - fee)}</p>
                      <p className="num text-caption text-text-3">fee {formatNaira(fee)}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
