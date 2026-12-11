import "server-only";
import { currentSeller } from "./dashboard";
import { pageData } from "./services";

/** Everything a dashboard subpage needs: the database, display settings and the signed-in seller. */
export async function sellerContext() {
  const data = await pageData();
  return { ...data, seller: currentSeller(data.db), now: Date.now() };
}
