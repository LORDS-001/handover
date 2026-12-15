import { BadgeCheck, Compass } from "lucide-react";
import Link from "next/link";
import { NoShop } from "@/components/dashboard/no-shop";
import { PageHeader } from "@/components/dashboard/page-header";
import { FollowButton } from "@/components/storefront/follow-button";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardHeader } from "@/components/ui/cards";
import { ProductCard } from "@/components/ui/product-card";
import { following } from "@/server/queries";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Following" };

/** PRD S8: sellers you follow and what they've listed lately. */
export default async function FollowingPage() {
  const { db, seller, rusdDecimals } = await sellerContext();
  if (!seller) return <NoShop />;
  const { sellers, products } = following(db, seller.id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Following" description="Shops you follow, and their newest items." />
      {sellers.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border px-6 py-16 text-center">
          <Compass size={28} strokeWidth={1.5} className="text-text-3" aria-hidden />
          <p className="font-medium">You&apos;re not following anyone yet</p>
          <Link href="/discover" className="text-small font-medium text-accent-ink hover:underline">Discover shops</Link>
        </div>
      ) : (
        <>
          <Card>
            <CardHeader title="Shops" />
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {sellers.map((s) => (
                <li key={s.id} className="flex items-center gap-3 rounded-stat border border-border p-3">
                  <Link href={`/s/${s.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={s.name} src={s.avatarUrl} />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1 text-body font-bold">
                        <span className="truncate">{s.name}</span>
                        {s.verified && <BadgeCheck size={15} className="shrink-0 text-accent-ink" aria-label="Verified seller" />}
                      </span>
                      <span className="num block text-caption text-text-2">{s.completedOrders} completed {s.completedOrders === 1 ? "order" : "orders"}</span>
                    </span>
                  </Link>
                  <FollowButton sellerId={s.id} sellerName={s.name} initiallyFollowing size="sm" />
                </li>
              ))}
            </ul>
          </Card>
          <section aria-labelledby="new-items">
            <h2 id="new-items" className="mb-4 text-h2 font-bold">New from shops you follow</h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} rusdDecimals={rusdDecimals} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
