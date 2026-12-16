import { Mail, MessageCircle, Phone, User } from "lucide-react";
import Link from "next/link";
import { StatusChip } from "@/components/ui/chips";
import { ProductImage } from "@/components/ui/product-image";
import { cn } from "@/lib/cn";
import { formatNaira, formatRusd } from "@/lib/money";
import { STATE_LABEL } from "@/lib/orders/state";
import { contactKind, formatPhone, telUrl, whatsappUrl } from "@/lib/phone";
import type { OrderView } from "@/server/queries";
import { ParcelArt } from "./art";
import { HandoverProgress } from "./handover-progress";

const WHEN = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
const when = (ms: number) => WHEN.format(ms);

/** The right-hand date on an order: the deadline while it's locked, otherwise how it ended. */
function endPoint(o: OrderView): { label: string; value: string } {
  if (o.state === "locked" && o.expiresAt) return { label: "Hand over by", value: when(o.expiresAt) };
  if (o.state === "completed" && o.completedAt) return { label: "Released", value: when(o.completedAt) };
  if (o.state === "expired_refunded" && o.closedAt) return { label: "Refunded", value: when(o.closedAt) };
  if (o.state === "cancelled" && o.closedAt) return { label: "Cancelled", value: when(o.closedAt) };
  return { label: "Status", value: STATE_LABEL[o.state] };
}

function Thumb({ o, className }: { o: OrderView; className?: string }) {
  return (
    <span className={cn("photo-frame block shrink-0 overflow-hidden bg-surface-2", className)}>
      <ProductImage src={o.product.imageUrl} category={o.product.category} iconSize={18} />
    </span>
  );
}

/**
 * Overview: the order that needs the seller next (the locked one closest to its deadline, else the
 * latest), with its progress at a glance. Tapping it opens the order.
 */
export function NextHandoverCard({ order: o, now }: { order: OrderView; now: number }) {
  const end = endPoint(o);
  return (
    <Link
      href={`/dashboard/orders/${o.id}`}
      className="@container block rounded-[24px] bg-surface p-4 shadow-2 transition-transform active:scale-[0.99] md:p-5 dark:border dark:border-border"
    >
      <span className="flex items-center gap-3">
        <Thumb o={o} className="size-12 rounded-full" />
        <span className="min-w-0 flex-1">
          <span className="mono block truncate text-[17px] font-semibold leading-6 tracking-[-0.01em]">{o.id}</span>
          <span className="block truncate text-small text-text-2">{o.product.title}</span>
        </span>
        {/* Narrow column (desktop sidebar): the tracker already shows the status. */}
        <span className="hidden shrink-0 @min-[21rem]:block">
          <StatusChip state={o.state} />
        </span>
      </span>
      <HandoverProgress state={o.state} lockedAt={o.lockedAt} expiresAt={o.expiresAt} now={now} className="mt-4" />
      <span className="mt-4 flex items-end justify-between gap-4 border-t border-border pt-3.5">
        <span>
          <span className="block text-caption text-text-3">{o.lockedAt ? `Paid ${when(o.lockedAt)}` : `Ordered ${when(o.createdAt)}`}</span>
          <span className="num mt-0.5 block text-[15px] font-semibold">{formatNaira(o.amountNaira)}</span>
        </span>
        <span className="text-right">
          <span className="block text-caption text-text-3">{end.label}</span>
          <span className="num mt-0.5 block text-[15px] font-semibold">{end.value}</span>
        </span>
      </span>
    </Link>
  );
}

/** Round contact buttons on the dark sheet: green call, white chat, like a courier card. */
function BuyerRow({ contact, hidden }: { contact: string | null; hidden: boolean }) {
  const c = contact && !hidden ? contactKind(contact) : null;
  const shown = hidden
    ? "Hidden in the demo shop"
    : !contact
      ? "No contact left"
      : c?.kind === "phone"
        ? formatPhone(c.phone)
        : contact;
  const round = "grid size-11 shrink-0 place-items-center rounded-full transition-transform active:scale-95";
  return (
    <div className="mt-5 flex items-center gap-3 rounded-[22px] bg-white/[0.07] p-2.5 pl-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
        <User size={20} strokeWidth={1.9} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-[15px] font-medium", (hidden || !contact) && "text-white/70")}>{shown}</span>
        <span className="block text-caption text-white/55">Buyer</span>
      </span>
      {c?.kind === "phone" && (
        <>
          <a href={telUrl(c.phone)} aria-label={`Call ${formatPhone(c.phone)}`} className={cn(round, "bg-accent text-on-accent")}>
            <Phone size={18} strokeWidth={2} aria-hidden />
          </a>
          <a
            href={whatsappUrl(c.phone)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Message on WhatsApp"
            className={cn(round, "bg-white text-night")}
          >
            <MessageCircle size={18} strokeWidth={2} aria-hidden />
          </a>
        </>
      )}
      {c?.kind === "email" && (
        <a href={`mailto:${c.email}`} aria-label={`Email ${c.email}`} className={cn(round, "bg-white text-night")}>
          <Mail size={18} strokeWidth={2} aria-hidden />
        </a>
      )}
    </div>
  );
}

/**
 * Order detail: everything about one order on a dark sheet. On phones it rises over the product
 * photo like a bottom sheet; on wider screens it's the first card.
 */
export function OrderSheet({
  order: o,
  now,
  fee,
  rusdDecimals,
  hideContact,
}: {
  order: OrderView;
  now: number;
  fee: number;
  rusdDecimals: number;
  hideContact: boolean;
}) {
  const end = endPoint(o);
  const receives = o.state === "expired_refunded" || o.state === "cancelled" ? 0 : o.amountNaira - fee;
  const cell = "flex min-w-0 flex-col gap-0.5";
  const label = "text-caption text-white/50";
  const value = "text-[15px] font-medium leading-5";
  return (
    <section
      aria-label="Order summary"
      className="relative overflow-hidden rounded-[28px] bg-night p-5 text-white shadow-3 md:p-6 dark:ring-1 dark:ring-white/10"
    >
      <span className="mx-auto -mt-1.5 mb-4 block h-1 w-10 rounded-full bg-white/25 md:hidden" aria-hidden />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Thumb o={o} className="hidden size-12 rounded-[14px] md:block" />
          <div className="min-w-0">
            <p className={label}>Order</p>
            <p className="mono truncate text-[22px] font-semibold leading-7 tracking-[-0.02em]">{o.id}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <p className={label}>Status</p>
          <span className="inline-flex h-7 items-center rounded-full bg-white/10 px-3 text-caption font-medium">{STATE_LABEL[o.state]}</span>
        </div>
      </div>

      <HandoverProgress state={o.state} lockedAt={o.lockedAt} expiresAt={o.expiresAt} now={now} tone="night" className="mt-5" />

      <div className="mt-5 flex justify-between gap-4">
        <div className={cell}>
          <p className={label}>Ordered</p>
          <p className={cn(value, "num")}>{when(o.createdAt)}</p>
        </div>
        <div className={cn(cell, "items-end text-right")}>
          <p className={label}>{end.label}</p>
          <p className={cn(value, "num")}>{end.value}</p>
        </div>
      </div>

      <div className="relative mt-5 border-t border-night-line pt-5">
        <ParcelArt uid="sheet" className="pointer-events-none absolute -right-9 top-6 w-[132px] md:-right-4 md:w-[150px]" />
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 pr-20 md:pr-32">
          <div className={cn(cell, "col-span-2")}>
            <dt className={label}>Item</dt>
            <dd className={cn(value, "line-clamp-2")}>{o.product.title}</dd>
          </div>
          <div className={cell}>
            <dt className={label}>Buyer paid</dt>
            <dd className={cn(value, "num")}>{formatNaira(o.amountNaira)}</dd>
            <dd className="num text-caption text-white/50">{formatRusd(o.amountRusd, rusdDecimals)}</dd>
          </div>
          <div className={cell}>
            <dt className={label}>{o.state === "completed" ? "You received" : "You'll receive"}</dt>
            <dd className={cn(value, "num text-accent")}>{formatNaira(receives)}</dd>
          </div>
          <div className={cn(cell, "col-span-2")}>
            <dt className={label}>Handover place</dt>
            <dd className={cn(value, !o.product.address && "text-white/60")}>{o.product.address ?? "Agree it with the buyer"}</dd>
          </div>
        </dl>
      </div>

      <BuyerRow contact={o.buyerContact} hidden={hideContact} />
    </section>
  );
}
