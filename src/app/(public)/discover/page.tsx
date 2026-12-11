import { BadgeCheck, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DiscoverBrowser } from "@/components/storefront/discover-browser";
import { FollowButton } from "@/components/storefront/follow-button";
import { Avatar } from "@/components/ui/avatar";
import { featuredSellers, feed } from "@/server/queries";
import { pageData } from "@/server/services";

export const metadata: Metadata = { title: "Discover" };

async function Sellers() {
  const { db } = await pageData();
  const sellers = featuredSellers(db, 5);
  return (
    <ul className="relative -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-5">
      {sellers.map((s) => (
        <li key={s.id} className="flex w-60 shrink-0 snap-start flex-col gap-3 rounded-card bg-surface p-4 shadow-1 sm:w-auto dark:border dark:border-border">
          <Link href={`/s/${s.slug}`} className="flex items-center gap-3">
            <Avatar name={s.name} src={s.avatarUrl} />
            <span className="min-w-0">
              <span className="flex items-center gap-1 text-body font-bold">
                <span className="truncate">{s.name}</span>
                {s.verified && <BadgeCheck size={15} className="shrink-0 text-accent-ink" aria-label="Verified" />}
              </span>
              {s.location && (
                <span className="flex items-center gap-1 text-caption text-text-2">
                  <MapPin size={12} aria-hidden />
                  {s.location}
                </span>
              )}
            </span>
          </Link>
          <p className="num text-caption text-text-2">
            {s.completedOrders.toLocaleString("en-NG")} completed · {s.repeatBuyers} repeat buyers
          </p>
          <FollowButton sellerId={s.id} sellerName={s.name} size="sm" />
        </li>
      ))}
    </ul>
  );
}

async function Feed() {
  const { db, rusdDecimals } = await pageData();
  const products = feed(db).map((p) => ({ ...p, seller: { ...p.seller } }));
  return <DiscoverBrowser products={products} rusdDecimals={rusdDecimals} />;
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="rounded-card bg-surface p-3 shadow-1">
          <div className="skeleton aspect-[4/3] rounded-image" />
          <div className="skeleton mt-3 h-4 w-3/4 rounded-full" />
          <div className="skeleton mt-2 h-4 w-1/3 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.02em]">Discover</h1>
        <p className="text-body text-text-2">Fresh listings from sellers in Lagos. Every purchase is protected.</p>
      </header>

      <section aria-labelledby="sellers-title" className="flex flex-col gap-4">
        <h2 id="sellers-title" className="text-h2 font-bold">Sellers buyers trust</h2>
        <Suspense fallback={<div className="skeleton h-40 rounded-card" aria-hidden />}>
          <Sellers />
        </Suspense>
      </section>

      <section aria-labelledby="listings-title" className="flex flex-col gap-4">
        <h2 id="listings-title" className="text-h2 font-bold">Latest listings</h2>
        <Suspense fallback={<GridSkeleton />}>
          <Feed />
        </Suspense>
      </section>
    </div>
  );
}
