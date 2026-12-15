import { isDemoSeller } from "@/lib/demo";
import { getDb } from "@/lib/db";
import { RateLimiter } from "@/lib/rate-limit";
import { ApiError, handler, readJson, requireSeller } from "@/server/api";
import { clientKey } from "@/server/auth";
import { ListingBody } from "@/server/listing-body";
import { listingService } from "@/server/services";

/** S3: add a product. */
export const POST = handler(async (req) => {
  const seller = await requireSeller();
  const body = await readJson(req, ListingBody);
  const demo = isDemoSeller(seller.id);
  if (demo && !new RateLimiter(getDb()).take("demo-product", clientKey(req), 20, 3_600_000)) {
    throw new ApiError(429, "rate_limited", "That's a lot of products for the demo shop. Try again in a little while.");
  }
  // In the shared demo shop, what visitors add works by link but isn't shown in public lists.
  const id = listingService().create(seller.id, demo ? { ...body, unlisted: true } : body);
  return Response.json({ id }, { status: 201 });
});
