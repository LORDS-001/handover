import { Check, Circle, ExternalLink, Flag, MapPin, ReceiptText, ScanLine } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CountdownRing } from "@/components/buyer/countdown";
import { PageHeader } from "@/components/dashboard/page-header";
import { RefundOrder } from "@/components/dashboard/refund-order";
import { Card, CardHeader } from "@/components/ui/cards";
import { SourceChip, StatusChip } from "@/components/ui/chips";
import { ContactButtons } from "@/components/ui/contact-buttons";
import { CopyButton } from "@/components/ui/copy-button";
import { Stars } from "@/components/storefront/ratings";
import { REPORT_LABEL } from "@/lib/orders/feedback";
import { ProductImage } from "@/components/ui/product-image";
import { PLATFORM_FEE_RATE } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { isDemoSeller } from "@/lib/demo";
import { formatNaira, formatRusd } from "@/lib/money";
import { formatDateTime, formatSpan } from "@/lib/time";
import { orderById } from "@/server/queries";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Order" };

type Step = { label: string; at: number | null; detail?: string; tone?: "done" | "pending" | "muted" };

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, seller, rusdDecimals, now } = await sellerContext();
  const order = orderById(db, id.toUpperCase());
  if (!seller || !order || order.seller.id !== seller.id) notFound();

  const demoShop = isDemoSeller(seller.id);
  const fee = Math.round(order.amountNaira * PLATFORM_FEE_RATE);
  const steps: Step[] = [
    { label: "Buyer started checkout", at: order.createdAt, tone: "done" },
    {
      label: "Payment locked",
      at: order.lockedAt,
      detail: order.lockedAt ? "The money is held. You can't take it yet, and neither can the buyer." : undefined,
      tone: order.lockedAt ? "done" : order.state === "awaiting_payment" ? "pending" : "muted",
    },
  ];
  if (order.state === "completed") {
    steps.push({
      label: "Released to you",
      at: order.completedAt,
      detail: [
        order.closedBy === "buyer" ? "The buyer confirmed delivery." : order.closedBy === "seller" ? "You scanned the buyer’s code." : null,
        order.lockedAt && order.completedAt ? `Handover ${formatSpan(order.completedAt - order.lockedAt)} after payment.` : null,
      ]
        .filter(Boolean)
        .join(" ") || undefined,
      tone: "done",
    });
  } else if (order.state === "expired_refunded") {
    steps.push({
      label: "Refunded to the buyer",
      at: order.closedAt,
      detail: order.closedBy === "seller" ? "You refunded the order." : "The hold ended before the handover.",
      tone: "done",
    });
  } else if (order.state === "cancelled") {
    steps.push({ label: "Cancelled", at: order.closedAt, detail: "No money was locked.", tone: "done" });
  } else {
    steps.push({
      label: "Handover",
      at: null,
      detail: order.expiresAt
        ? `Scan the buyer's code, or let them confirm a rider delivery, before ${formatDateTime(order.expiresAt)}.`
        : "Waiting for payment.",
      tone: "pending",
    });
  }

  const locked = order.state === "locked" && order.lockedAt && order.expiresAt && order.expiresAt > now;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/dashboard/orders", label: "Orders" }}
        title={<span className="mono">{order.id}</span>}
        description={order.product.title}
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <div className="flex flex-wrap items-center gap-4">
              <div className="photo-frame size-16 shrink-0 overflow-hidden rounded-image bg-surface-2">
                <ProductImage src={order.product.imageUrl} category={order.product.category} iconSize={22} />
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/p/${order.product.id}`} className="block truncate text-body font-medium hover:text-accent-ink">
                  {order.product.title}
                </Link>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <StatusChip state={order.state} />
                  <SourceChip source={order.source} />
                </div>
                {order.product.address && (
                  <p className="mt-1.5 flex items-start gap-1 text-caption text-text-2">
                    <MapPin size={12} className="mt-0.5 shrink-0" aria-hidden />
                    {order.product.address}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="num text-h1 font-bold">{formatNaira(order.amountNaira)}</p>
                <p className="num text-caption text-text-2">{formatRusd(order.amountRusd, rusdDecimals)}</p>
              </div>
            </div>
          </Card>

          {order.report && (
            <div className="flex flex-col gap-1.5 rounded-card border border-warning/40 bg-warning-soft p-4 text-small" role="status">
              <p className="flex items-center gap-2 text-body font-medium">
                <Flag size={17} className="text-warning" aria-hidden />
                The buyer reported a problem
              </p>
              <p>
                {REPORT_LABEL[order.report.reason]}
                {order.report.note ? `: "${order.report.note}"` : "."}
              </p>
              <p className="text-text-2">
                {order.state === "locked"
                  ? "The money stays locked. Talk to the buyer and put it right. If you can't, refund them below: reports that end in a release or your refund don't count against your record."
                  : order.state === "completed" || order.closedBy === "seller"
                    ? "Resolved: it doesn't count against your record."
                    : "The hold ran out with this report open, so it shows on your record."}
              </p>
            </div>
          )}

          {order.rating && (
            <Card>
              <CardHeader title="Buyer's rating" />
              <div className="flex flex-col gap-1.5">
                <Stars value={order.rating.stars} size={18} />
                {order.rating.comment && <p className="text-body">&ldquo;{order.rating.comment}&rdquo;</p>}
                <p className="text-caption text-text-2">Shown on your shop as a verified buyer.</p>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Timeline" />
            <ol className="flex flex-col">
              {steps.map((s, i) => (
                <li key={s.label} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < steps.length - 1 && <span className="absolute left-[13px] top-8 h-[calc(100%-2rem)] w-px bg-border" aria-hidden />}
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full",
                      s.tone === "done" ? "bg-success-soft text-success" : s.tone === "pending" ? "bg-accent-soft text-accent-ink" : "bg-surface-2 text-text-3",
                    )}
                  >
                    {s.tone === "done" ? <Check size={15} strokeWidth={2.25} aria-hidden /> : <Circle size={10} strokeWidth={2.5} aria-hidden />}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className={cn("text-body font-medium", s.tone === "muted" && "text-text-3")}>{s.label}</p>
                    {s.at && <p className="num text-small text-text-2">{formatDateTime(s.at)}</p>}
                    {s.detail && <p className="text-small text-text-2">{s.detail}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card>
            <CardHeader title="Payment" />
            <dl className="flex flex-col gap-2.5 text-body">
              <div className="flex justify-between gap-4">
                <dt className="text-text-2">Buyer paid</dt>
                <dd className="num">{formatNaira(order.amountNaira)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-text-2">Handover fee ({PLATFORM_FEE_RATE * 100}%)</dt>
                <dd className="num">−{formatNaira(fee)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-border pt-2.5 font-bold">
                <dt>{order.state === "completed" ? "You received" : "You'll receive"}</dt>
                <dd className="num">{order.state === "expired_refunded" || order.state === "cancelled" ? formatNaira(0) : formatNaira(order.amountNaira - fee)}</dd>
              </div>
            </dl>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          {locked ? (
            <Card className="flex flex-col items-center gap-4 text-center">
              <CountdownRing start={order.lockedAt!} end={order.expiresAt!} label="to hand over" size={156} />
              <p className="text-small text-text-2">
                Meet the buyer, let them check the item, then scan their code. Sending it by rider? The buyer releases the money when it
                arrives. If the time runs out, the buyer gets their money back.
              </p>
              <Link
                href={`/dashboard/scan?order=${order.id}`}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-accent px-5 font-medium text-on-accent hover:bg-accent-hover"
              >
                <ScanLine size={18} aria-hidden />
                Scan buyer&apos;s code
              </Link>
              <RefundOrder orderId={order.id} amount={formatNaira(order.amountNaira)} />
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Buyer" />
            {demoShop && order.buyerContact ? (
              <p className="text-small text-text-2">The buyer left a contact. It&apos;s hidden in the demo shop, because everyone trying the demo shares this account.</p>
            ) : order.buyerContact ? (
              <div className="flex flex-col gap-3">
                <p className="mono break-all text-body">{order.buyerContact}</p>
                <ContactButtons
                  contact={order.buyerContact}
                  subject={`Your Handover order ${order.id}`}
                  message={`Hi, it's about your Handover order ${order.id} for "${order.product.title}". When and where should we meet?`}
                />
                <CopyButton value={order.buyerContact} label="Copy contact" copiedMessage="Contact copied" variant="secondary" block />
              </div>
            ) : (
              <p className="text-small text-text-2">The buyer didn&apos;t leave a contact. They&apos;ll reach you through the chat where you shared the link.</p>
            )}
          </Card>

          <Card>
            <CardHeader title="Buyer's order page" />
            <p className="mb-3 text-small text-text-2">What the buyer sees. Their code is only on their phone.</p>
            <Link href={`/o/${order.id}`} className="inline-flex items-center gap-1.5 text-small font-medium text-accent-ink hover:underline">
              Open as buyer
              <ExternalLink size={14} aria-hidden />
            </Link>
            {order.state === "completed" && (
              <Link
                href={`/o/${order.id}/receipt`}
                className="mt-2 flex w-fit items-center gap-1.5 text-small font-medium text-accent-ink hover:underline"
              >
                <ReceiptText size={14} aria-hidden />
                Receipt
              </Link>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
