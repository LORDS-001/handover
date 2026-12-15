import { NoShop } from "@/components/dashboard/no-shop";
import { PageHeader } from "@/components/dashboard/page-header";
import { QuickSale } from "@/components/dashboard/quick-sale";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Quick sale link" };

/** A protected payment link in one screen, for a sale happening in a chat right now. */
export default async function QuickSalePage() {
  const { db, seller, nairaPerRusd, rusdDecimals } = await sellerContext();
  if (!seller) return <NoShop />;
  const shop = db.prepare("SELECT category FROM sellers WHERE id = ?").get(seller.id) as { category: string | null } | undefined;
  const last = db
    .prepare("SELECT handover_address FROM products WHERE seller_id = ? AND handover_address IS NOT NULL ORDER BY updated_at DESC LIMIT 1")
    .get(seller.id) as { handover_address: string } | undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/dashboard/products", label: "Products" }}
        title="Quick sale link"
        description="Agreed a sale in a chat? Make a protected payment link in seconds."
      />
      <QuickSale
        category={shop?.category ?? "fashion"}
        defaultAddress={last?.handover_address ?? ""}
        shopName={seller.display_name}
        nairaPerRusd={nairaPerRusd}
        rusdDecimals={rusdDecimals}
      />
    </div>
  );
}
