import type { Metadata } from "next";
import { ArrowLeft, BadgeCheck, Lock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { ReceiptCheck } from "@/components/proof/receipt-check";
import { LanguageMenu } from "@/components/ui/language-menu";
import { PrintButton } from "@/components/ui/print-button";
import { I18nProvider } from "@/lib/i18n/client";
import { fmt, INTL_TAG } from "@/lib/i18n/locales";
import { formatNaira, formatRusd } from "@/lib/money";
import { formatDateTimeIn, formatSpan } from "@/lib/time";
import { siteHost } from "@/server/auth";
import { i18n } from "@/server/i18n";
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
  const { locale, m } = await i18n();
  const t = m.receipt;

  if (!order || order.state !== "completed") {
    return (
      <I18nProvider locale={locale} messages={m}>
        <div lang={INTL_TAG[locale]} className="mx-auto flex max-w-lg flex-col items-center gap-3 px-4 py-16 text-center">
          <LanguageMenu className="self-end" />
          <h1 className="text-h1 font-bold">{t.notReadyTitle}</h1>
          <p className="text-body text-text-2">{t.notReadyBody}</p>
          {order && (
            <Link href={`/o/${order.id}`} className="font-medium text-accent-ink hover:underline">
              {t.backToOrder}
            </Link>
          )}
        </div>
      </I18nProvider>
    );
  }

  const when = (ms?: number | null) => (ms ? formatDateTimeIn(INTL_TAG[locale], ms) : "—");
  const lockedFor = order.lockedAt && order.completedAt ? order.completedAt - order.lockedAt : null;
  const rows: [string, ReactNode][] = [
    [t.rows.order, <span key="o" className="mono">{order.id}</span>],
    [t.rows.item, order.product.title],
    [
      t.rows.seller,
      <Link key="s" href={`/s/${order.seller.slug}`} className="inline-flex items-center gap-1 font-medium hover:text-accent-ink">
        {order.seller.name}
        {order.seller.verified && <BadgeCheck size={15} className="text-accent-ink" aria-label={t.verifiedSeller} />}
      </Link>,
    ],
    ...(order.product.address ? ([[t.rows.handoverAt, order.product.address]] as [string, ReactNode][]) : []),
    [t.rows.paid, when(order.lockedAt)],
    [t.rows.released, when(order.completedAt)],
    [t.rows.howReleased, order.closedBy === "buyer" ? t.releasedByBuyer : t.releasedByScan],
    [t.rows.paidWith, order.testMoney ? t.demoWallet : t.fiberWallet],
  ];

  return (
    <I18nProvider locale={locale} messages={m}>
      <div lang={INTL_TAG[locale]} className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-6 sm:py-10 print:max-w-none print:py-0">
        <div className="flex items-center justify-between gap-3 print:hidden">
          <Link href={`/o/${order.id}`} className="inline-flex w-fit items-center gap-1.5 text-small text-text-2 hover:text-text">
            <ArrowLeft size={16} aria-hidden />
            {t.backToOrder}
          </Link>
          <LanguageMenu />
        </div>

        <article className="rounded-window bg-surface p-6 shadow-1 sm:p-8 dark:border dark:border-border print:shadow-none">
          <header className="flex items-start justify-between gap-4 border-b border-border pb-5">
            <div className="flex items-center gap-2.5">
              <LogoMark className="h-8 w-auto" />
              <span className="text-h2 font-bold">Handover</span>
            </div>
            <div className="text-right">
              <p className="text-caption font-medium uppercase tracking-[0.08em] text-text-2">{t.receipt}</p>
              {simulated && <p className="text-caption text-text-3">{t.preview}</p>}
            </div>
          </header>

          <div className="flex flex-col items-center gap-1 py-6 text-center">
            <p className="num text-display font-bold">{formatNaira(order.amountNaira)}</p>
            <p className="num text-small text-text-2">{fmt(t.onFiberTestnet, { amount: formatRusd(order.amountRusd, rusdDecimals) })}</p>
            <p className="mt-2 rounded-full bg-success-soft px-3 py-1 text-small font-medium text-success">{t.releasedToSeller}</p>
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
                <dt className="text-text-2">{t.rows.paymentId}</dt>
                <dd className="mono break-all text-caption">{order.paymentHash}</dd>
              </div>
            )}
          </dl>

          <p className="mt-5 flex items-start gap-2 text-small text-text-2">
            <Lock size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
            <span>
              {fmt(t.lockedNote, {
                elapsed:
                  lockedFor === null
                    ? ""
                    : fmt(t.lockedFor, { time: lockedFor < 60_000 ? m.common.underAMinute : formatSpan(lockedFor) }),
              })}
            </span>
          </p>
          {order.paymentHash && (
            <div className="mt-3">
              <ReceiptCheck orderId={order.id} paymentHash={order.paymentHash} />
            </div>
          )}
        </article>

        <div className="flex flex-wrap justify-center gap-2">
          <PrintButton label={t.print} />
        </div>

        <aside className="flex flex-col items-center gap-2 rounded-card border border-border p-5 text-center">
          <p className="text-body font-medium">{t.boughtSafely}</p>
          <p className="max-w-sm text-small text-text-2">{t.sellPitch}</p>
          <Link
            href="/signup"
            className="mt-1 inline-flex h-11 items-center justify-center rounded-control bg-accent px-5 font-medium text-on-accent hover:bg-accent-hover print:hidden"
          >
            {t.startSelling}
          </Link>
          <p className="hidden text-caption text-text-2 print:block">{fmt(t.startSellingAt, { host: siteHost() })}</p>
        </aside>
      </div>
    </I18nProvider>
  );
}
