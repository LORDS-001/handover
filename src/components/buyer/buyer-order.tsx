"use client";

import { CheckCircle2, CircleSlash, Clock, Loader2, Lock, RotateCcw, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { StatusChip } from "@/components/ui/chips";
import { PreviewBadge } from "@/components/ui/preview-badge";
import { ProductImage } from "@/components/ui/product-image";
import { loadPreviewOrder, type PreviewOrder } from "@/lib/buyer-codes";
import { formatNaira } from "@/lib/money";
import type { OrderState } from "@/lib/orders/state";
import { formatDateTime, formatSpan } from "@/lib/time";
import { formatDuration, useNow } from "./countdown";
import { LockedPanel } from "./locked-panel";

export interface BuyerOrderData {
  id: string;
  state: OrderState;
  amountNaira: number;
  createdAt: number;
  paymentDueAt: number | null;
  lockedAt: number | null;
  expiresAt: number | null;
  completedAt: number | null;
  closedAt: number | null;
  paymentHash: string | null;
  product: { id: string; title: string; category: string; imageUrl: string | null };
  seller: { name: string; slug: string };
}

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
  const ring = { success: "bg-success-soft text-success", accent: "bg-accent-soft text-accent", muted: "bg-surface-2 text-text-2" }[tone];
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

/** PRD B3: awaiting payment. [PREVIEW] paying here simulates the lock. */
function AwaitingPayment({ order, onPaid }: { order: BuyerOrderData; onPaid: () => void }) {
  const now = useNow();
  const [paying, setPaying] = useState(false);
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
            <Button
              size="lg"
              block
              loading={paying}
              icon={<Lock size={18} strokeWidth={2} aria-hidden />}
              onClick={() => {
                setPaying(true);
                setTimeout(onPaid, 1400);
              }}
            >
              Pay {formatNaira(order.amountNaira)} with protection
            </Button>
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

  let body: ReactNode;
  switch (order.state) {
    case "created":
    case "awaiting_payment":
      body = (
        <AwaitingPayment
          order={order}
          onPaid={() => {
            const t = Date.now();
            setOrder({ ...order, state: "locked", lockedAt: t, expiresAt: t + HOLD_MS });
          }}
        />
      );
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
            You showed your code and <span className="num font-medium text-text">{formatNaira(order.amountNaira)}</span> was
            released to {s.name}
            {order.completedAt ? <> on {formatDateTime(order.completedAt)}</> : null}.
          </p>
          {order.lockedAt && order.completedAt && (
            <p className="mt-2 text-small">Your money was protected for {formatSpan(order.completedAt - order.lockedAt)}.</p>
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
            The handover didn&apos;t happen in time, so <span className="num font-medium text-text">{formatNaira(order.amountNaira)}</span>{" "}
            went back to your wallet{order.closedAt ? <> on {formatDateTime(order.closedAt)}</> : null}. {s.name} never received it.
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
        {(preview || order.state === "awaiting_payment") && <PreviewBadge label="Preview" />}
      </div>
      {body}
      <ItemRow order={order} />
      <p className="text-center text-caption text-text-3">
        Placed {formatDateTime(order.createdAt)} · Questions about the item? Message {s.name} directly.
      </p>
    </div>
  );
}

/** [PREVIEW] An order from the simulated checkout lives only in this browser. */
export function PreviewOrderLoader({ id }: { id: string }) {
  const [state, setState] = useState<{ loaded: boolean; order: PreviewOrder | null }>({ loaded: false, order: null });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read from this browser's storage after mount
    setState({ loaded: true, order: loadPreviewOrder(id) });
  }, [id]);

  if (!state.loaded) return <div className="skeleton mx-auto h-[560px] w-full max-w-lg rounded-window" aria-busy="true" />;
  const o = state.order;
  if (!o) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-3 py-16 text-center">
        <h1 className="text-h1 font-bold">We can&apos;t find that order</h1>
        <p className="text-body text-text-2">Check the link, or open it on the phone you paid with.</p>
        <Link href="/discover" className="font-medium text-accent hover:underline">
          Browse shops
        </Link>
      </div>
    );
  }
  return (
    <BuyerOrder
      preview
      order={{
        id: o.id,
        state: "locked",
        amountNaira: o.amountNaira,
        createdAt: o.lockedAt,
        paymentDueAt: null,
        lockedAt: o.lockedAt,
        expiresAt: o.expiresAt,
        completedAt: null,
        closedAt: null,
        paymentHash: o.paymentHash,
        product: { id: o.productId, title: o.item, category: o.category, imageUrl: o.imageUrl },
        seller: { name: o.sellerName, slug: o.sellerSlug },
      }}
    />
  );
}
