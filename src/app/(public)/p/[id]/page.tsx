import type { Metadata } from "next";
import { BadgeCheck, ChevronRight, Lock, MapPin, RotateCcw, ScanLine, Truck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { YourOrderLink } from "@/components/buyer/your-order-link";
import { FollowButton } from "@/components/storefront/follow-button";
import { ProductGallery } from "@/components/storefront/product-gallery";
import { ShareButton } from "@/components/storefront/share-button";
import { TrackRecord } from "@/components/storefront/track-record";
import { AddressLine } from "@/components/ui/address-line";
import { Avatar } from "@/components/ui/avatar";
import { PhoneButtons } from "@/components/ui/contact-buttons";
import { ProductCard } from "@/components/ui/product-card";
import { categoryLabel } from "@/lib/catalog";
import { formatNaira, formatRusd } from "@/lib/money";
import { productById } from "@/server/queries";
import { pageData } from "@/server/services";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { db } = await pageData();
  const data = productById(db, id);
  if (!data || data.product.status !== "active") return { title: "Item not found" };
  const p = data.product;
  const title = `${p.title} · ${formatNaira(p.priceNaira)}`;
  const description = `From ${p.seller.name} on Handover. Pay with protection: your money is only released when you show your code at handover.`;
  return { title, description, openGraph: { title, description, type: "website" }, twitter: { card: "summary_large_image", title, description } };
}

/** PRD screen 5 / design.md §7 Buyer: product page. */
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, rusdDecimals } = await pageData();
  const data = productById(db, id);
  if (!data || data.product.status !== "active") notFound();
  const { product: p, record, more } = data;
  const soldOut = p.stock < 1;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1 text-small text-text-2">
        <Link href="/discover" className="hover:text-text">Discover</Link>
        <ChevronRight size={14} aria-hidden />
        <Link href={`/s/${p.seller.slug}`} className="hover:text-text">{p.seller.name}</Link>
      </nav>

      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        <ProductGallery images={p.images} category={p.category} title={p.title} />

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <span className="text-caption font-medium uppercase tracking-[0.06em] text-text-3">{categoryLabel(p.category)}</span>
            <h1 className="text-[28px] font-bold leading-9 tracking-[-0.02em]">{p.title}</h1>
            <div>
              <p className="num text-display font-bold">{formatNaira(p.priceNaira)}</p>
              <p className="num text-body text-text-2">≈ {formatRusd(p.priceRusd, rusdDecimals)}</p>
            </div>
            <p className={soldOut ? "text-small font-medium text-danger" : "text-small text-text-2"}>
              {soldOut ? "Sold out" : p.stock <= 3 ? `Only ${p.stock} left` : `${p.stock} in stock`}
            </p>
            {p.address && <AddressLine address={p.address} />}
          </div>

          {/* The money moment: one primary action, three lines of reassurance. */}
          <div className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-1 dark:border dark:border-border">
            <YourOrderLink productId={p.id} />
            {soldOut ? (
              <span className="inline-flex h-12 w-full items-center justify-center rounded-control bg-surface-2 text-[15px] font-medium text-text-2">
                Sold out
              </span>
            ) : (
              <Link
                href={`/p/${p.id}/checkout`}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-accent text-[15px] font-medium text-on-accent transition-[background-color,transform] duration-150 ease-calm hover:bg-accent-hover active:scale-[0.98]"
              >
                <Lock size={18} strokeWidth={2} aria-hidden />
                Pay with protection
              </Link>
            )}
            <ul className="flex flex-col gap-2.5 text-small text-text-2">
              <li className="flex items-start gap-2.5">
                <Lock size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
                Your money is locked. The seller can&apos;t take it yet.
              </li>
              <li className="flex items-start gap-2.5">
                <ScanLine size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
                Released when you show your code at handover.
              </li>
              <li className="flex items-start gap-2.5">
                <RotateCcw size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
                Returned to you if the handover doesn&apos;t happen.
              </li>
            </ul>
            <p className="flex items-center gap-2 border-t border-border pt-3 text-caption text-text-2">
              <Truck size={14} aria-hidden />
              {p.seller.phone
                ? `Meet in person or use a rider. Message ${p.seller.name} on WhatsApp to arrange it.`
                : "Meet in person or use a rider. Arrange it in the chat where you found this link, or leave your number at checkout."}
            </p>
          </div>

          <div className="flex flex-col gap-4 rounded-card border border-border p-5">
            <div className="flex items-center justify-between gap-3">
              <Link href={`/s/${p.seller.slug}`} className="flex min-w-0 items-center gap-3">
                <Avatar name={p.seller.name} src={p.seller.avatarUrl} />
                <span className="min-w-0">
                  <span className="flex items-center gap-1 text-body font-bold">
                    <span className="truncate">{p.seller.name}</span>
                    {p.seller.verified && <BadgeCheck size={16} className="shrink-0 text-accent-ink" aria-label="Verified seller" />}
                  </span>
                  {p.seller.location && (
                    <span className="flex items-center gap-1 text-caption text-text-2">
                      <MapPin size={12} aria-hidden />
                      {p.seller.location}
                    </span>
                  )}
                </span>
              </Link>
              <FollowButton sellerId={p.seller.id} sellerName={p.seller.name} size="sm" />
            </div>
            <TrackRecord record={record} dense />
            {p.seller.phone && <PhoneButtons phone={p.seller.phone} message={`Hi ${p.seller.name}, I'm asking about "${p.title}" on Handover.`} />}
          </div>

          {p.description && (
            <section aria-labelledby="desc">
              <h2 id="desc" className="mb-2 text-h2 font-bold">About this item</h2>
              <p className="whitespace-pre-line text-body text-text-2">{p.description}</p>
            </section>
          )}

          <ShareButton path={`/p/${p.id}`} title={p.title} label="Share this item" className="w-fit" />
        </div>
      </div>

      {more.length > 0 && (
        <section aria-labelledby="more" className="mt-14 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 id="more" className="text-h2 font-bold">More from {p.seller.name}</h2>
            <Link href={`/s/${p.seller.slug}`} className="text-small font-medium text-accent-ink hover:underline">Visit shop</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {more.map((m) => (
              <ProductCard key={m.id} product={m} rusdDecimals={rusdDecimals} showSeller={false} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
