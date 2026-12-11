import "server-only";
import { redirect } from "next/navigation";
import { sessionEmail } from "./auth";
import { currentSeller } from "./dashboard";
import { pageData } from "./services";

/**
 * Everything a dashboard subpage needs: the database, display settings and the signed-in seller.
 * Signed out: back to the sign-in page. Signed in without a shop: `seller` is null (pages show NoShop).
 */
export async function sellerContext() {
  const data = await pageData();
  if (!(await sessionEmail())) redirect("/login");
  return { ...data, seller: await currentSeller(), now: Date.now() };
}
