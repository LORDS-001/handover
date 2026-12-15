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
import { formatNaira } from "@/lib/money";
import type { BuyerOrderView } from "@/lib/orders/buyer-view";
import type { OrderState } from "@/lib/orders/state";
import { formatDateTime, formatElapsed } from "@/lib/time";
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

function ItemRow({ order }: { order: BuyerOrderData }) {
  return (
    <Link
      href={`/p/${order.product.id}`}
      className="flex items-center gap-4 rounded-card bg-surface p-4 shadow-1 transition-colors hover:bg-surface-2 dark:border dark:border-border"
    >
      <div className="photo-frame size-14 shrink-0 overflow-hidden rounded-image bg-surface-2">
        <ProductImage src={order.product.imageUrl} category={order.product.category} iconSize={20} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-body font-medium">{order.product.title}</p>
        <p className="text-small text-text-2">from {order.seller.name}</p>
      </div>
      <p className="num text-body font-bold">{formatNaira(order.amountNaira)}</p>
    </Link>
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
  const ring = { success: "bg-success-soft text-success", accent: "bg-accent-soft text-accent-ink", muted: "bg-surface-2 text-text-2" }[tone];
  return (
    <Shell>
      <div className="flex flex-col items-center gap-3 text-center">
        <span className={`grid size-14 animate-rise place-items-center rounded-full ${ring}`}>{icon}</span>
        <StatusChip state={state} />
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
        <StatusChip state="awaiting_payment" />
        <h1 className="text-h1 font-bold">{lapsed ? "Payment window closed" : "Finish paying to lock your money"}</h1>
        <p className="max-w-sm text-body text-text-2">
          {lapsed
            ? "Nothing was charged. The item has been put back on sale. You can start again from the listing."
            : "The item is held for you while you pay. Your code is already saved on this device."}
        </p>
        {!lapsed && (
          <p className="num rounded-full bg-surface-2 px-3 py-1 text-small font-medium" role="timer">
            {left === null ? "--:--" : formatDuration(left)} left to pay
          </p>
        )}
        <div className="mt-3 flex w-full max-w-sm flex-col gap-2">
          {lapsed ? (
            <Link
              href={`/p/${order.product.id}`}
              className="inline-flex h-12 items-center justify-center rounded-control bg-accent px-5 font-medium text-on-accent hover:bg-accent-hover"
            >
              Back to the item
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
                Pay {formatNaira(order.amountNaira)} with demo wallet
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
                Cancel this order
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
  const [order, setOrder] = useState(initial);
  const now = useNow(60_000);
  const s = order.seller;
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
        <Outcome icon={<Loader2 size={26} className="animate-spin" aria-hidden />} tone="muted" state="locked" title="Returning your money">
          The hold ended before the handover. Your {formatNaira(order.amountNaira)} is on its way back. This usually takes a
          few minutes, and you don&apos;t need to do anything.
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
          title="Handover complete"
          actions={
            <>
              <RateSeller order={order} fallbackCode={fallbackCode} onRated={setOrder} />
              <Link
                href={`/o/${order.id}/receipt`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-control border border-border bg-surface-2 px-4 font-medium hover:bg-border/60"
              >
                <ReceiptText size={18} aria-hidden />
                View receipt
              </Link>
              <Link
                href={`/p/${order.product.id}`}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-control bg-accent px-5 font-medium text-on-accent hover:bg-accent-hover"
              >
                <ShoppingBag size={18} aria-hidden />
                Buy again
              </Link>
              <Link
                href={`/s/${s.slug}`}
                className="inline-flex h-11 items-center justify-center rounded-control border border-border bg-surface-2 px-4 font-medium hover:bg-border/60"
              >
                More from {s.name}
              </Link>
            </>
          }
        >
          <p>
            {order.closedBy === "buyer" ? "You confirmed you received it, and " : "You showed your code and "}
            <span className="num font-medium text-text">{formatNaira(order.amountNaira)}</span> was released to {s.name}
            {order.completedAt ? <> on {formatDateTime(order.completedAt)}</> : null}.
          </p>
          {order.lockedAt && order.completedAt && (
            <p className="mt-2 text-small">Your money was protected for {formatElapsed(order.completedAt - order.lockedAt)}.</p>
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
          title="Your money is back"
          actions={
            <Link
              href={`/s/${s.slug}`}
              className="inline-flex h-11 items-center justify-center rounded-control border border-border bg-surface-2 px-4 font-medium hover:bg-border/60"
            >
              Visit {s.name}
            </Link>
          }
        >
          <p>
            {order.closedBy === "seller" ? `${s.name} couldn’t complete this order and refunded it, so ` : "The handover didn’t happen in time, so "}
            <span className="num font-medium text-text">{formatNaira(order.amountNaira)}</span> went back to your wallet{order.closedAt ? <> on {formatDateTime(order.closedAt)}</> : null}. {s.name} never received it.
          </p>
        </Outcome>
      );
      break;
    case "cancelled":
      body = (
        <Outcome icon={<CircleSlash size={26} strokeWidth={1.75} aria-hidden />} tone="muted" state="cancelled" title="Order cancelled">
          This order was cancelled before any money was locked. Nothing was charged.
        </Outcome>
      );
      break;
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="mono text-small text-text-2">Order {order.id}</p>
        {preview && <PreviewBadge label="Preview" />}
      </div>
      {body}
      <ItemRow order={order} />
      {s.phone && order.state === "awaiting_payment" && (
        <div className="flex flex-col items-center gap-2 rounded-card border border-border p-4 text-center">
          <p className="text-small font-medium">Arrange the handover with {s.name}</p>
          <PhoneButtons phone={s.phone} message={`Hi ${s.name}, it's about my Handover order ${order.id} for "${order.product.title}".`} />
        </div>
      )}
      <p className="text-center text-caption text-text-3">
        Placed {formatDateTime(order.createdAt)} ·{" "}
        {s.phone ? `Questions about the item? Message ${s.name} on WhatsApp.` : `Questions about the item? Ask ${s.name} in the chat where you found it.`}
      </p>
    </div>
  );
}
