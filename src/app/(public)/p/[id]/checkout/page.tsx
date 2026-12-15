import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckoutFlow } from "@/components/buyer/checkout-flow";
import { YourOrderLink } from "@/components/buyer/your-order-link";
import { productById } from "@/server/queries";
import { pageData } from "@/server/services";

export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, rusdDecimals, holdHours, simulated } = await pageData();
  const data = productById(db, id);
  if (!data || data.product.status !== "active") notFound();
  const p = data.product;

  if (p.stock < 1) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-3 px-4 py-20 text-center">
        {/* The buyer whose own order took the last one needs the way back to it, not a dead end. */}
        <YourOrderLink productId={p.id} className="mb-4 w-full text-left" />
        <h1 className="text-h1 font-bold">This item just sold out</h1>
        <p className="text-body text-text-2">Nothing was charged. {p.seller.name} may have more like it.</p>
        <Link href={`/s/${p.seller.slug}`} className="font-medium text-accent-ink hover:underline">Visit the shop</Link>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:py-10">
      <CheckoutFlow
        rusdDecimals={rusdDecimals}
        holdHours={holdHours}
        simulated={simulated}
        product={{
          id: p.id,
          title: p.title,
          category: p.category,
          imageUrl: p.imageUrl,
          priceNaira: p.priceNaira,
          priceRusd: p.priceRusd,
          seller: { name: p.seller.name, slug: p.seller.slug },
          address: p.address,
        }}
      />
    </div>
  );
}
