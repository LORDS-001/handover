import { Plus, Zap } from "lucide-react";
import Link from "next/link";
import { NoShop } from "@/components/dashboard/no-shop";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProductsList } from "@/components/dashboard/products-list";
import { sellerProducts } from "@/server/queries";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Products" };

export default async function ProductsPage() {
  const { db, seller } = await sellerContext();
  if (!seller) return <NoShop />;
  const products = sellerProducts(db, seller.id);
  const live = products.filter((p) => p.status === "active" && !p.unlisted).length;
  const quick = products.filter((p) => p.status === "active" && p.unlisted).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Products"
        description={[
          `${live} live on your shop page`,
          quick ? `${quick} quick sale link${quick === 1 ? "" : "s"}` : "",
          products.length > live + quick ? `${products.length - live - quick} in drafts` : "",
        ]
          .filter(Boolean)
          .join(", ")
          .concat(".")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/quick"
              className="inline-flex h-11 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium hover:bg-surface-2"
            >
              <Zap size={18} aria-hidden />
              Quick sale link
            </Link>
            <Link
              href="/dashboard/products/new"
              className="inline-flex h-11 items-center gap-2 rounded-control bg-accent px-4 font-medium text-on-accent hover:bg-accent-hover"
            >
              <Plus size={18} aria-hidden />
              Add product
            </Link>
          </div>
        }
      />
      <ProductsList products={products} />
    </div>
  );
}
