import type { Metadata } from "next";
import { BadgeCheck, CalendarDays, MapPin, Package } from "lucide-react";
import { notFound } from "next/navigation";
import { FollowButton } from "@/components/storefront/follow-button";
import { PhoneButtons } from "@/components/ui/contact-buttons";
import { ShareButton } from "@/components/storefront/share-button";
import { formatVolume } from "@/components/storefront/track-record";
import { Avatar } from "@/components/ui/avatar";
import { ProductCard } from "@/components/ui/product-card";
import { RatingSummary, RatingsList } from "@/components/storefront/ratings";
import { recentRatings, shopBySlug } from "@/server/queries";
import { pageData } from "@/server/services";

const SINCE = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { db } = await pageData();
  const shop = shopBySlug(db, slug);
  if (!shop) return { title: "Shop not found" };
  const title = shop.seller.name;
  const description =
    shop.seller.bio?.slice(0, 150) ||
    `${shop.products.length} item${shop.products.length === 1 ? "" : "s"} on Handover. Pay with protection: money is only released at handover.`;
  return { title, description, openGraph: { title, description, type: "website" }, twitter: { card: "summary_large_image", title, description } };
}

/** PRD S3 public shop page (design.md §7 Shop page). */
export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { db, rusdDecimals } = await pageData();
  const shop = shopBySlug(db, slug);
  if (!shop) notFound();
  const { seller, record, products } = shop;
  const ratings = recentRatings(db, seller.id);

  const stats = [
    { label: "Completed orders", value: record.completedOrders.toLocaleString("en-NG") },
    { label: "Sold safely", value: formatVolume(record.volumeNaira) },
    { label: "Repeat buyers", value: record.repeatBuyers.toLocaleString("en-NG") },
    {
      label: "Handed over",
      value: record.completionRate === null ? "New" : `${Math.round(record.completionRate * 100)}%`,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
      {/* Cover */}
      <div className="-mx-4 h-36 bg-gradient-to-br from-accent-soft via-surface-2 to-warning-soft sm:mx-0 sm:mt-6 sm:h-48 sm:rounded-card">
        {seller.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- seller upload
          <img src={seller.coverUrl} alt="" className="size-full object-cover sm:rounded-card" />
        )}
      </div>

      <section className="relative -mt-12 flex flex-col gap-5 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Avatar name={seller.name} src={seller.avatarUrl} size="xl" className="ring-4 ring-bg" />
          <div className="flex gap-2">
            <ShareButton path={`/s/${seller.slug}`} title={seller.name} />
            <FollowButton sellerId={seller.id} sellerName={seller.name} />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="flex items-center gap-2 text-[28px] font-bold leading-9 tracking-[-0.02em]">
            {seller.name}
            {seller.verified && <BadgeCheck size={24} className="text-accent-ink" aria-label="Verified seller" />}
          </h1>
          {seller.bio && <p className="max-w-2xl text-body text-text-2">{seller.bio}</p>}
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-small text-text-2">
            {seller.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={15} aria-hidden />
                {seller.location}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={15} aria-hidden />
              Selling since {SINCE.format(seller.memberSince)}
            </span>
          </p>
          {seller.phone && <PhoneButtons phone={seller.phone} message={`Hi ${seller.name}, I found your shop on Handover.`} className="mt-1" />}
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-stat bg-surface p-4 shadow-1 dark:border dark:border-border">
              <dt className="text-caption text-text-2">{s.label}</dt>
              <dd className="num text-h1 font-bold">{s.value}</dd>
            </div>
          ))}
        </dl>
        <RatingSummary record={record} />
      </section>

      <section aria-labelledby="products-title" className="mt-10 flex flex-col gap-4">
        <h2 id="products-title" className="text-h2 font-bold">
          Products <span className="num font-medium text-text-3">{products.length}</span>
        </h2>
        {products.length ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} rusdDecimals={rusdDecimals} showSeller={false} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border py-14 text-center">
            <Package size={28} strokeWidth={1.5} className="text-text-3" aria-hidden />
            <p className="text-body text-text-2">No products listed yet.</p>
          </div>
        )}
      </section>

      {ratings.length > 0 && (
        <section aria-labelledby="ratings-title" className="mt-10 flex flex-col gap-4">
          <h2 id="ratings-title" className="text-h2 font-bold">
            What buyers say
          </h2>
          <RatingsList ratings={ratings} />
        </section>
      )}
    </div>
  );
}
