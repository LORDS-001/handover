"use client";

import { CheckCircle2, CircleSlash, Clock, Loader2, Lock, ReceiptText, RotateCcw, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { PhoneButtons } from "@/components/ui/contact-buttons";
import { StatusChip } from "@/components/ui/chips";
import { PreviewBadge } from "@/components/ui/preview-badge";
import { ProductImage } from "@/components/ui/product-image";
import { api, errorMessage } from "@/lib/client/api";
import { useI18n } from "@/lib/i18n/client";
import { fmt, INTL_TAG } from "@/lib/i18n/locales";
import { formatNaira } from "@/lib/money";
import type { BuyerOrderView } from "@/lib/orders/buyer-view";
import type { OrderState } from "@/lib/orders/state";
import { formatDateTimeIn, formatSpan } from "@/lib/time";
import { HandoverProgress } from "@/components/dashboard/handover-progress";
import { formatDuration, useNow } from "./countdown";
import { LockedPanel } from "./locked-panel";
import { OwnWalletPay } from "./own-wallet-pay";
import { RateSeller } from "./rate-seller";

export type BuyerOrderData = BuyerOrderView;

/** States that can still change on their own (payment arriving, handover, refund). */
const LIVE: OrderState[] = ["created", "awaiting_payment", "locked"];
const POLL_MS = 5000;

const HOLD_MS = 12 * 3_600_000;

function Shell({ children }: { children: ReactNode }) {
  return <section className="rounded-window bg-surface p-6 shadow-1 sm:p-8 dark:border dark:border-border">{children}</section>;
}

/**
 * The order at a glance on a dark card: the item, the amount and the four steps (ordered, paid,
 * handover, released), the same tracker the seller sees.
 */
function OrderCard({ order, now }: { order: BuyerOrderData; now: number | null }) {
  const { m } = useI18n();
  const st = m.common.states;
  return (
    <section aria-label={fmt(m.order.orderId, { id: order.id })} className="rounded-[26px] bg-night p-4 text-white shadow-3 sm:p-5 dark:ring-1 dark:ring-white/10">
      <Link href={`/p/${order.product.id}`} className="flex items-center gap-3 rounded-[18px] transition-opacity active:opacity-80">
        <span className="photo-frame size-12 shrink-0 overflow-hidden rounded-[14px] bg-white/10">
          <ProductImage src={order.product.imageUrl} category={order.product.category} iconSize={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="mono block truncate text-caption text-white/55">{fmt(m.order.orderId, { id: order.id })}</span>
          <span className="block truncate text-[15px] font-semibold leading-5">{order.product.title}</span>
          <span className="block truncate text-caption text-white/55">{fmt(m.order.from, { seller: order.seller.name })}</span>
        </span>
        <span className="num shrink-0 text-[17px] font-semibold">{formatNaira(order.amountNaira)}</span>
      </Link>
      <div className="mt-4 border-t border-night-line" />
      <HandoverProgress
        state={order.state}
        lockedAt={order.lockedAt}
        // Until the clock is known (after hydration), no "time left" bubble.
        expiresAt={now === null ? null : order.expiresAt}
        now={now ?? 0}
        tone="night"
        labels={{ ...m.order.steps, released: st.completed, refunded: st.expired_refunded, cancelled: st.cancelled }}
        className="mt-1"
      />
    </section>
  );
}

function Outcome({
  icon,
  tone,
  state,
  title,
  children,
  actions,
}: {
  icon: ReactNode;
  tone: "success" | "accent" | "muted";
  state: OrderState;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const { m } = useI18n();
  const ring = { success: "bg-success-soft text-success", accent: "bg-accent-soft text-accent-ink", muted: "bg-surface-2 text-text-2" }[tone];
  return (
    <Shell>
      <div className="flex flex-col items-center gap-3 text-center">
        <span className={`grid size-14 animate-rise place-items-center rounded-full ${ring}`}>{icon}</span>
        <StatusChip state={state} label={m.common.states[state]} />
        <h1 className="text-h1 font-bold">{title}</h1>
        <div className="max-w-sm text-body text-text-2">{children}</div>
        {actions && <div className="mt-3 flex w-full max-w-sm flex-col gap-2">{actions}</div>}
      </div>
    </Shell>
  );
}

/** PRD B3: awaiting payment, e.g. the buyer left checkout before paying. */
function AwaitingPayment({
  order,
  preview,
  onChange,
}: {
  order: BuyerOrderData;
  preview?: boolean;
  onChange: (o: BuyerOrderData) => void;
}) {
  const { m } = useI18n();
  const now = useNow();
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const due = order.paymentDueAt ?? order.createdAt + 15 * 60_000;
  const left = now === null ? null : due - now;
  const lapsed = left !== null && left <= 0;

  return (
    <Shell>
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-warning-soft text-warning">
          <Clock size={26} strokeWidth={1.75} aria-hidden />
        </span>
        <StatusChip state="awaiting_payment" label={m.common.states.awaiting_payment} />
        <h1 className="text-h1 font-bold">{lapsed ? m.order.windowClosedTitle : m.order.finishPayingTitle}</h1>
        <p className="max-w-sm text-body text-text-2">
          {lapsed ? m.order.windowClosedBody : m.order.finishPayingBody}
        </p>
        {!lapsed && (
          <p className="num rounded-full bg-surface-2 px-3 py-1 text-small font-medium" role="timer">
            {fmt(m.order.leftToPay, { time: left === null ? "--:--" : formatDuration(left) })}
          </p>
        )}
        <div className="mt-3 flex w-full max-w-sm flex-col gap-2">
          {lapsed ? (
            <Link
              href={`/p/${order.product.id}`}
              className="inline-flex h-12 items-center justify-center rounded-control bg-accent px-5 font-medium text-on-accent hover:bg-accent-hover"
            >
              {m.order.backToItem}
            </Link>
          ) : (
            <>
              <Button
                size="lg"
                block
                loading={paying}
                disabled={cancelling}
                icon={<Lock size={18} strokeWidth={2} aria-hidden />}
                onClick={async () => {
                  setPaying(true);
                  setError(null);
                  try {
                    onChange((await api<{ order: BuyerOrderData }>(`/api/orders/${order.id}/pay`, {})).order);
                  } catch (e) {
                    setError(errorMessage(e));
                  } finally {
                    setPaying(false);
                  }
                }}
              >
                {fmt(m.order.payWithDemo, { amount: formatNaira(order.amountNaira) })}
              </Button>
              {!preview && order.invoiceAddress && <OwnWalletPay invoice={order.invoiceAddress} />}
              <Button
                variant="ghost"
                block
                loading={cancelling}
                disabled={paying}
                onClick={async () => {
                  setCancelling(true);
                  setError(null);
                  try {
                    onChange((await api<{ order: BuyerOrderData }>(`/api/orders/${order.id}/cancel`, {})).order);
                  } catch (e) {
                    setError(errorMessage(e));
                  } finally {
                    setCancelling(false);
                  }
                }}
              >
                {m.order.cancelOrder}
              </Button>
              {error && (
                <p className="text-small text-danger" role="alert">
                  {error}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </Shell>
  );
}

/** One view per order state (PRD B4-B6). */
export function BuyerOrder({
  order: initial,
  fallbackCode,
  preview,
}: {
  order: BuyerOrderData;
  fallbackCode?: `0x${string}` | null;
  preview?: boolean;
}) {
  const { m, locale } = useI18n();
  const [order, setOrder] = useState(initial);
  const now = useNow(60_000);
  const s = order.seller;
  const dateTime = (ms: number) => formatDateTimeIn(INTL_TAG[locale], ms);
  const live = LIVE.includes(order.state);

  // Follow the order while it can still change: payment landing, the seller scanning, or the refund.
  useEffect(() => {
    if (!live) return;
    let stopped = false;
    const refresh = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const next = (await api<{ order: BuyerOrderData }>(`/api/orders/${order.id}`)).order;
        if (!stopped) setOrder(next);
      } catch {
        /* keep showing the last known state */
      }
    };
    const timer = setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [live, order.id]);

  let body: ReactNode;
  switch (order.state) {
    case "created":
    case "awaiting_payment":
      body = <AwaitingPayment order={order} preview={preview} onChange={setOrder} />;
      break;
    case "locked": {
      const ended = now !== null && order.expiresAt !== null && now >= order.expiresAt;
      body = ended ? (
        <Outcome icon={<Loader2 size={26} className="animate-spin" aria-hidden />} tone="muted" state="locked" title={m.order.returningTitle}>
          {fmt(m.order.returningBody, { amount: formatNaira(order.amountNaira) })}
        </Outcome>
      ) : (
        <Shell>
          <LockedPanel
            fallbackCode={fallbackCode}
            order={{
              id: order.id,
              amountNaira: order.amountNaira,
              item: order.product.title,
              sellerName: s.name,
              lockedAt: order.lockedAt ?? order.createdAt,
              expiresAt: order.expiresAt ?? (order.lockedAt ?? order.createdAt) + HOLD_MS,
              paymentHash: order.paymentHash,
              sellerPhone: s.phone,
              address: order.product.address,
              reportable: order.reportable,
              report: order.report,
            }}
            onReported={setOrder}
            onRelease={async (code) => {
              setOrder((await api<{ order: BuyerOrderData }>(`/api/orders/${order.id}/release`, { code })).order);
            }}
          />
        </Shell>
      );
      break;
    }
    case "completed":
      body = (
        <Outcome
          icon={<CheckCircle2 size={28} strokeWidth={1.75} aria-hidden />}
          tone="success"
          state="completed"
          title={m.order.completeTitle}
          actions={
            <>
              <RateSeller order={order} fallbackCode={fallbackCode} onRated={setOrder} />
              <Link
                href={`/o/${order.id}/receipt`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-control border border-border bg-surface-2 px-4 font-medium hover:bg-border/60"
              >
                <ReceiptText size={18} aria-hidden />
                {m.order.viewReceipt}
              </Link>
              <Link
                href={`/p/${order.product.id}`}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-control bg-accent px-5 font-medium text-on-accent hover:bg-accent-hover"
              >
                <ShoppingBag size={18} aria-hidden />
                {m.order.buyAgain}
              </Link>
              <Link
                href={`/s/${s.slug}`}
                className="inline-flex h-11 items-center justify-center rounded-control border border-border bg-surface-2 px-4 font-medium hover:bg-border/60"
              >
                {fmt(m.order.moreFrom, { seller: s.name })}
              </Link>
            </>
          }
        >
          <p>
            {order.closedBy === "buyer" ? m.order.releasedBuyerBefore : m.order.releasedCodeBefore}
            <span className="num font-medium text-text">{formatNaira(order.amountNaira)}</span>
            {order.completedAt
              ? fmt(m.order.releasedAfterOn, { seller: s.name, date: dateTime(order.completedAt) })
              : fmt(m.order.releasedAfter, { seller: s.name })}
          </p>
          {order.lockedAt && order.completedAt && (
            <p className="mt-2 text-small">
              {fmt(m.order.protectedFor, {
                time: order.completedAt - order.lockedAt < 60_000 ? m.common.underAMinute : formatSpan(order.completedAt - order.lockedAt),
              })}
            </p>
          )}
        </Outcome>
      );
      break;
    case "expired_refunded":
      body = (
        <Outcome
          icon={<RotateCcw size={26} strokeWidth={1.75} aria-hidden />}
          tone="accent"
          state="expired_refunded"
          title={m.order.backTitle}
          actions={
            <Link
              href={`/s/${s.slug}`}
              className="inline-flex h-11 items-center justify-center rounded-control border border-border bg-surface-2 px-4 font-medium hover:bg-border/60"
            >
              {fmt(m.order.visit, { seller: s.name })}
            </Link>
          }
        >
          <p>
            {order.closedBy === "seller" ? fmt(m.order.refundedSellerBefore, { seller: s.name }) : m.order.refundedTimeBefore}
            <span className="num font-medium text-text">{formatNaira(order.amountNaira)}</span>
            {order.closedAt
              ? fmt(m.order.refundedAfterOn, { seller: s.name, date: dateTime(order.closedAt) })
              : fmt(m.order.refundedAfter, { seller: s.name })}
          </p>
        </Outcome>
      );
      break;
    case "cancelled":
      body = (
        <Outcome icon={<CircleSlash size={26} strokeWidth={1.75} aria-hidden />} tone="muted" state="cancelled" title={m.order.cancelledTitle}>
          {m.order.cancelledBody}
        </Outcome>
      );
      break;
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      {preview && (
        <div className="flex justify-end">
          <PreviewBadge label={m.order.preview} />
        </div>
      )}
      <OrderCard order={order} now={now} />
      {body}
      {s.phone && order.state === "awaiting_payment" && (
        <div className="flex flex-col items-center gap-2 rounded-card border border-border p-4 text-center">
          <p className="text-small font-medium">{fmt(m.order.arrangeWith, { seller: s.name })}</p>
          <PhoneButtons m={m} phone={s.phone} message={fmt(m.order.whatsappMessage, { seller: s.name, id: order.id, item: order.product.title })} />
        </div>
      )}
      <p className="text-center text-caption text-text-3">
        {fmt(m.order.placed, { date: dateTime(order.createdAt) })} ·{" "}
        {fmt(s.phone ? m.order.questionsWhatsapp : m.order.questionsChat, { seller: s.name })}
      </p>
    </div>
  );
}
