import type { Metadata } from "next";
import { ArrowLeft, BadgeCheck, Lock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { PrintButton } from "@/components/ui/print-button";
import { formatNaira, formatRusd } from "@/lib/money";
import { formatDateTime, formatElapsed } from "@/lib/time";
import { siteHost } from "@/server/auth";
import { orderById } from "@/server/queries";
import { pageData } from "@/server/services";

export const metadata: Metadata = { title: "Receipt · Handover", robots: { index: false } };

/**
 * A receipt for a completed handover. Anyone with the order link can open it, like the order page,
 * so it carries no buyer details. It also tells whoever sees it how the payment was protected.
 */
export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, rusdDecimals, simulated } = await pageData();
  const order = orderById(db, id.toUpperCase());

  if (!order || order.state !== "completed") {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-3 px-4 py-16 text-center">
        <h1 className="text-h1 font-bold">No receipt yet</h1>
        <p className="text-body text-text-2">A receipt is ready once the handover is complete and the money is released.</p>
        {order && (
          <Link href={`/o/${order.id}`} className="font-medium text-accent-ink hover:underline">
            Back to the order
          </Link>
        )}
      </div>
    );
  }

  const rows: [string, ReactNode][] = [
    ["Order", <span key="o" className="mono">{order.id}</span>],
    ["Item", order.product.title],
    [
      "Seller",
      <Link key="s" href={`/s/${order.seller.slug}`} className="inline-flex items-center gap-1 font-medium hover:text-accent-ink">
        {order.seller.name}
        {order.seller.verified && <BadgeCheck size={15} className="text-accent-ink" aria-label="Verified seller" />}
      </Link>,
    ],
    ...(order.product.address ? ([["Handover at", order.product.address]] as [string, ReactNode][]) : []),
    ["Paid", order.lockedAt ? formatDateTime(order.lockedAt) : "—"],
    ["Released", order.completedAt ? formatDateTime(order.completedAt) : "—"],
    ["How it was released", order.closedBy === "buyer" ? "The buyer confirmed they received it" : "The seller scanned the buyer's code at the handover"],
    ["Paid with", order.testMoney ? "Handover demo wallet (test money)" : "A Fiber wallet"],
  ];

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-6 sm:py-10 print:max-w-none print:py-0">
      <Link href={`/o/${order.id}`} className="inline-flex w-fit items-center gap-1.5 text-small text-text-2 hover:text-text print:hidden">
        <ArrowLeft size={16} aria-hidden />
        Back to the order
      </Link>

      <article className="rounded-window bg-surface p-6 shadow-1 sm:p-8 dark:border dark:border-border print:shadow-none">
        <header className="flex items-start justify-between gap-4 border-b border-border pb-5">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-8 w-auto" />
            <span className="text-h2 font-bold">Handover</span>
          </div>
          <div className="text-right">
            <p className="text-caption font-medium uppercase tracking-[0.08em] text-text-2">Receipt</p>
            {simulated && <p className="text-caption text-text-3">Preview</p>}
          </div>
        </header>

        <div className="flex flex-col items-center gap-1 py-6 text-center">
          <p className="num text-display font-bold">{formatNaira(order.amountNaira)}</p>
          <p className="num text-small text-text-2">{formatRusd(order.amountRusd, rusdDecimals)} on Fiber Network testnet</p>
          <p className="mt-2 rounded-full bg-success-soft px-3 py-1 text-small font-medium text-success">Released to the seller</p>
        </div>

        <dl className="flex flex-col divide-y divide-border border-y border-border text-small">
          {rows.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[130px_minmax(0,1fr)] gap-3 py-2.5">
              <dt className="text-text-2">{label}</dt>
              <dd className="break-words text-right">{value}</dd>
            </div>
          ))}
          {order.paymentHash && (
            <div className="flex flex-col gap-1 py-2.5">
              <dt className="text-text-2">Payment ID</dt>
              <dd className="mono break-all text-caption">{order.paymentHash}</dd>
            </div>
          )}
        </dl>

        <p className="mt-5 flex items-start gap-2 text-small text-text-2">
          <Lock size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
          <span>
            The money was locked on Fiber Network from payment until the handover
            {order.lockedAt && order.completedAt ? ` (${formatElapsed(order.completedAt - order.lockedAt)})` : ""}. Nobody, not even Handover, could
            take it without the buyer&apos;s code. The payment ID is the fingerprint of that code.
          </span>
        </p>
      </article>

      <div className="flex flex-wrap justify-center gap-2">
        <PrintButton />
      </div>

      <aside className="flex flex-col items-center gap-2 rounded-card border border-border p-5 text-center">
        <p className="text-body font-medium">Bought safely with Handover</p>
        <p className="max-w-sm text-small text-text-2">
          Sell on WhatsApp, Instagram or X without asking buyers to trust you first. Their money locks until the handover.
        </p>
        <Link
          href="/signup"
          className="mt-1 inline-flex h-11 items-center justify-center rounded-control bg-accent px-5 font-medium text-on-accent hover:bg-accent-hover print:hidden"
        >
          Start selling
        </Link>
        <p className="hidden text-caption text-text-2 print:block">Start selling at {siteHost()}</p>
      </aside>
    </div>
  );
}
