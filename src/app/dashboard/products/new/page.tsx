import { NoShop } from "@/components/dashboard/no-shop";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProductEditor } from "@/components/dashboard/product-editor";
import { sellerProfileById, trackRecord } from "@/server/queries";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  const { db, seller, nairaPerRusd, rusdDecimals } = await sellerContext();
  if (!seller) return <NoShop />;
  const profile = sellerProfileById(db, seller.id)!;
  const shop = db.prepare("SELECT category FROM sellers WHERE id = ?").get(seller.id) as { category: string | null } | undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader back={{ href: "/dashboard/products", label: "Products" }} title="Add product" />
      <ProductEditor
        defaultCategory={shop?.category ?? undefined}
        nairaPerRusd={nairaPerRusd}
        rusdDecimals={rusdDecimals}
        seller={{ name: profile.name, slug: profile.slug, verified: profile.verified, completedOrders: trackRecord(db, seller.id).completedOrders }}
      />
    </div>
  );
}
