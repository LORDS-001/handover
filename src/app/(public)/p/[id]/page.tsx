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
import { LanguageMenu } from "@/components/ui/language-menu";
import { ProductCard } from "@/components/ui/product-card";
import { I18nProvider } from "@/lib/i18n/client";
import { fmt, INTL_TAG } from "@/lib/i18n/locales";
import { formatNaira, formatRusd } from "@/lib/money";
import { i18n } from "@/server/i18n";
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
  const { locale, m } = await i18n();
  const t = m.product;
  const categories: Record<string, string> = t.categories;
  const category = Object.hasOwn(categories, p.category) ? categories[p.category] : categories.other;

  return (
    <I18nProvider locale={locale} messages={m}>
      <div lang={INTL_TAG[locale]} className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <nav aria-label={t.breadcrumb} className="flex min-w-0 items-center gap-1 text-small text-text-2">
            <Link href="/discover" className="hover:text-text">{t.discover}</Link>
            <ChevronRight size={14} aria-hidden />
            <Link href={`/s/${p.seller.slug}`} className="truncate hover:text-text">{p.seller.name}</Link>
          </nav>
          <LanguageMenu className="shrink-0" />
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
          <ProductGallery images={p.images} category={p.category} title={p.title} />

          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <span className="text-caption font-medium uppercase tracking-[0.06em] text-text-3">{category}</span>
              <h1 className="text-[28px] font-bold leading-9 tracking-[-0.02em]">{p.title}</h1>
              <div>
                <p className="num text-display font-bold">{formatNaira(p.priceNaira)}</p>
                <p className="num text-body text-text-2">≈ {formatRusd(p.priceRusd, rusdDecimals)}</p>
              </div>
              <p className={soldOut ? "text-small font-medium text-danger" : "text-small text-text-2"}>
                {soldOut ? t.soldOut : p.stock <= 3 ? fmt(t.onlyLeft, { n: p.stock }) : fmt(t.inStock, { n: p.stock })}
              </p>
              {p.address && <AddressLine address={p.address} m={m} />}
            </div>

            {/* The money moment: one primary action, three lines of reassurance. */}
            <div className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-1 dark:border dark:border-border">
              <YourOrderLink productId={p.id} />
              {soldOut ? (
                <span className="inline-flex h-12 w-full items-center justify-center rounded-control bg-surface-2 text-[15px] font-medium text-text-2">
                  {t.soldOut}
                </span>
              ) : (
                <Link
                  href={`/p/${p.id}/checkout`}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-accent text-[15px] font-medium text-on-accent transition-[background-color,transform] duration-150 ease-calm hover:bg-accent-hover active:scale-[0.98]"
                >
                  <Lock size={18} strokeWidth={2} aria-hidden />
                  {t.payWithProtection}
                </Link>
              )}
              <ul className="flex flex-col gap-2.5 text-small text-text-2">
                <li className="flex items-start gap-2.5">
                  <Lock size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
                  {t.moneyLocked}
                </li>
                <li className="flex items-start gap-2.5">
                  <ScanLine size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
                  {t.releasedWithCode}
                </li>
                <li className="flex items-start gap-2.5">
                  <RotateCcw size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
                  {t.returnedIfNot}
                </li>
              </ul>
              <p className="flex items-center gap-2 border-t border-border pt-3 text-caption text-text-2">
                <Truck size={14} aria-hidden />
                {p.seller.phone
                  ? fmt(t.arrangeOnWhatsApp, { seller: p.seller.name })
                  : t.arrangeInChat}
              </p>
            </div>

            <div className="flex flex-col gap-4 rounded-card border border-border p-5">
              <div className="flex items-center justify-between gap-3">
                <Link href={`/s/${p.seller.slug}`} className="flex min-w-0 items-center gap-3">
                  <Avatar name={p.seller.name} src={p.seller.avatarUrl} />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 text-body font-bold">
                      <span className="truncate">{p.seller.name}</span>
                      {p.seller.verified && <BadgeCheck size={16} className="shrink-0 text-accent-ink" aria-label={t.verifiedSeller} />}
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
              <TrackRecord record={record} dense m={m} />
              {p.seller.phone && (
                <PhoneButtons phone={p.seller.phone} message={fmt(t.askAboutMessage, { seller: p.seller.name, title: p.title })} m={m} />
              )}
            </div>

            {p.description && (
              <section aria-labelledby="desc">
                <h2 id="desc" className="mb-2 text-h2 font-bold">{t.aboutThisItem}</h2>
                <p className="whitespace-pre-line text-body text-text-2">{p.description}</p>
              </section>
            )}

            <ShareButton path={`/p/${p.id}`} title={p.title} label={t.shareThisItem} className="w-fit" />
          </div>
        </div>

        {more.length > 0 && (
          <section aria-labelledby="more" className="mt-14 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 id="more" className="text-h2 font-bold">{fmt(t.moreFrom, { seller: p.seller.name })}</h2>
              <Link href={`/s/${p.seller.slug}`} className="text-small font-medium text-accent-ink hover:underline">{t.visitShop}</Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
              {more.map((item) => (
                <ProductCard key={item.id} product={item} rusdDecimals={rusdDecimals} showSeller={false} />
              ))}
            </div>
          </section>
        )}

        {/* Phones: the price and the buy button float at the bottom while you scroll, like a shop app.
            Sticky inside the page, so it comes to rest above the footer. */}
        {!soldOut && (
          <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+12px)] z-30 mt-8 flex items-center gap-3 rounded-full bg-night py-2 pl-5 pr-2 text-white shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)] md:hidden dark:ring-1 dark:ring-white/10">
            <div className="min-w-0 flex-1">
              <p className="num truncate text-[17px] font-semibold leading-6">{formatNaira(p.priceNaira)}</p>
              <p className="num truncate text-[11px] text-white/55">≈ {formatRusd(p.priceRusd, rusdDecimals)}</p>
            </div>
            <Link
              href={`/p/${p.id}/checkout`}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-accent px-5 text-[15px] font-semibold text-on-accent transition-transform active:scale-[0.97]"
            >
              <Lock size={17} strokeWidth={2.2} aria-hidden />
              {t.payWithProtection}
            </Link>
          </div>
        )}
      </div>
    </I18nProvider>
  );
}
