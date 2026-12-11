import { redirect } from "next/navigation";
import { NoShop } from "@/components/dashboard/no-shop";
import { sellerContext } from "@/server/seller";

/** "Shop page" in the sidebar opens the public shop exactly as buyers see it. */
export default async function ShopRedirect() {
  const { seller } = await sellerContext();
  if (!seller) return <NoShop />;
  redirect(`/s/${seller.shop_slug}`);
}
