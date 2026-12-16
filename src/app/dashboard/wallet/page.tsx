import { ArrowDownLeft, ArrowUpRight, Lock, Receipt, Wallet } from "lucide-react";
import Link from "next/link";
import { CashOut } from "@/components/dashboard/cash-out";
import { NoShop } from "@/components/dashboard/no-shop";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardHeader, StatCard } from "@/components/ui/cards";
import { PLATFORM_FEE_RATE } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { formatNaira, formatRusd } from "@/lib/money";
import type { PayoutStatus } from "@/lib/payouts";
import { formatDateTime } from "@/lib/time";
import { wallet } from "@/server/queries";
import { sellerContext } from "@/server/seller";
import { coreServices } from "@/server/services";

const PAYOUT_LABEL: Record<PayoutStatus, { text: string; tone: string }> = {
  sent: { text: "Sent", tone: "bg-success-soft text-success" },
  pending: { text: "On its way", tone: "bg-warning-soft text-warning" },
  failed: { text: "Didn't go through", tone: "bg-surface-2 text-text-2" },
};

export const metadata = { title: "Wallet" };

export default async function WalletPage() {
  const { db, seller, simulated, rusdDecimals, nairaPerRusd } = await sellerContext();
  if (!seller) return <NoShop />;
  const w = wallet(db, seller.id);
  // With live payments, cash-out is real: the balance is what's left after payouts, in the asset buyers paid with.
  const payouts = coreServices().payouts;
  const live = !simulated && payouts.enabled;
  const summary = live ? payouts.summary(seller.id) : null;
  const toNaira = (units: bigint) => Math.floor((Number(units) / 10 ** rusdDecimals) * nairaPerRusd);
  const balanceNaira = summary ? toNaira(summary.available) : w.balanceNaira;
  const history = live ? payouts.list(seller.id, 10) : [];
  const destination = live ? payouts.destination(seller.id) : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Wallet" description="Money released to you after each handover." />

      <section className="flex flex-col gap-6 rounded-card bg-ink p-6 text-on-ink dark:border dark:border-border dark:bg-surface-2 dark:text-text sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <p className="flex items-center gap-2 text-small opacity-75">
            <Wallet size={16} aria-hidden />
            Available to cash out
          </p>
          <p className="num mt-2 text-display font-bold">{formatNaira(balanceNaira)}</p>
          {summary && (
            <p className="num mt-1 text-small opacity-75">
              {formatRusd(summary.available, rusdDecimals)}
              {summary.pending > BigInt(0) ? ` · ${formatRusd(summary.pending, rusdDecimals)} on its way to your wallet` : ""}
            </p>
          )}
          {summary && summary.practice > BigInt(0) && (
            <p className="num mt-1 text-small opacity-75">
              {formatNaira(toNaira(summary.practice))} from orders paid with the demo wallet isn&apos;t included: that&apos;s Handover&apos;s test money.
            </p>
          )}
          <p className="mt-1 text-small opacity-75">
            Plus <span className="num font-medium">{formatNaira(w.lockedNaira)}</span> locked in orders waiting for handover.
          </p>
        </div>
        <CashOut
          balance={balanceNaira}
          live={
            summary && destination
              ? {
                  available: summary.available.toString(),
                  decimals: rusdDecimals,
                  wallet: {
                    walletId: destination.walletId,
                    activeAt: destination.activeAt,
                    onHold: destination.onHold,
                    holdHours: Math.round(payouts.changeHoldMs / 3_600_000),
                    pendingWalletId: destination.pendingWalletId,
                  },
                }
              : undefined
          }
        />
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 [&>*:first-child]:col-span-2 md:[&>*:first-child]:col-span-1">
        <StatCard icon={ArrowDownLeft} label="Released to you" value={formatNaira(w.releasedNaira)} hint="All time" />
        <StatCard icon={Lock} label="Locked now" value={formatNaira(w.lockedNaira)} hint="Released when you scan" />
        <StatCard icon={Receipt} label={`Fees (${PLATFORM_FEE_RATE * 100}%)`} value={formatNaira(w.feesNaira)} hint="Only on completed orders" />
      </div>

      {live && (
        <Card>
          <CardHeader title="Cash-outs" subtitle="Sent only to the Fiber wallet you confirmed by email." />
          {history.length === 0 ? (
            <p className="py-6 text-center text-small text-text-2">No cash-outs yet. Add your wallet, and when you have a balance, tap Cash out.</p>
          ) : (
            <ul className="flex flex-col">
              {history.map((p) => (
                <li key={p.id} className="flex items-center gap-3 border-t border-border py-3 first:border-t-0">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-text-2">
                    <ArrowUpRight size={18} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="num text-body font-medium">{formatRusd(p.amount_rusd, rusdDecimals)}</p>
                    <p className="num text-caption text-text-2">
                      {formatDateTime(p.created_at)}
                      <span className="hidden md:inline"> · <span className="mono">{p.id}</span></span>
                    </p>
                  </div>
                  <span className={cn("rounded-full px-2.5 py-1 text-caption font-medium", PAYOUT_LABEL[p.status].tone)}>
                    {PAYOUT_LABEL[p.status].text}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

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
                        {o.completedAt ? formatDateTime(o.completedAt) : ""}
                        <span className="hidden md:inline"> · <span className="mono">{o.id}</span></span>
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
