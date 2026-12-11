import { Plus } from "lucide-react";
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
  const live = products.filter((p) => p.status === "active").length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Products"
        description={`${live} live on your shop page${products.length > live ? `, ${products.length - live} in drafts` : ""}.`}
        actions={
          <Link
            href="/dashboard/products/new"
            className="inline-flex h-11 items-center gap-2 rounded-control bg-accent px-4 font-medium text-on-accent hover:bg-accent-hover"
          >
            <Plus size={18} aria-hidden />
            Add product
          </Link>
        }
      />
      <ProductsList products={products} />
    </div>
  );
}
