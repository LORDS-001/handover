import { notFound } from "next/navigation";
import { isDemoSeller } from "@/lib/demo";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProductEditor } from "@/components/dashboard/product-editor";
import { productById, sellerProducts } from "@/server/queries";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, seller, nairaPerRusd, rusdDecimals } = await sellerContext();
  const data = productById(db, id);
  if (!seller || !data || data.product.seller.id !== seller.id) notFound();
  const p = data.product;
  const lockedNow = sellerProducts(db, seller.id).find((r) => r.id === id)?.lockedNow ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader back={{ href: "/dashboard/products", label: "Products" }} title="Edit product" description={p.title} />
      <ProductEditor
        nairaPerRusd={nairaPerRusd}
        rusdDecimals={rusdDecimals}
        demo={isDemoSeller(seller.id)}
        seller={{ name: p.seller.name, slug: p.seller.slug, verified: p.seller.verified, completedOrders: data.record.completedOrders }}
        initial={{
          id: p.id,
          title: p.title,
          description: p.description,
          category: p.category,
          priceNaira: p.priceNaira,
          stock: p.stock,
          status: p.status,
          images: p.images,
          lockedNow,
          address: p.address ?? "",
          unlisted: p.unlisted,
        }}
      />
    </div>
  );
}
