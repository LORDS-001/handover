import { isDemoSeller } from "@/lib/demo";
import { ApiError, handler, readJson, requireSeller } from "@/server/api";
import { ListingBody } from "@/server/listing-body";
import { listingService } from "@/server/services";

/** The shared demo shop's own products stay as seeded; visitors can change what they added. */
function guardDemo(sellerId: string, productId: string) {
  if (isDemoSeller(sellerId) && productId.toUpperCase().startsWith("PR-DEMO")) {
    throw new ApiError(403, "demo_shop", "The demo shop's own products can't be changed. Add a product of your own to try editing.");
  }
}

/** S3: edit a product. */
export const PATCH = handler(async (req, ctx: RouteContext<"/api/products/[id]">) => {
  const seller = await requireSeller();
  const { id } = await ctx.params;
  guardDemo(seller.id, id);
  const body = await readJson(req, ListingBody);
  listingService().update(seller.id, id, isDemoSeller(seller.id) ? { ...body, unlisted: true } : body);
  return Response.json({ id });
});

/** S3: take a product off the shop. */
export const DELETE = handler(async (_req, ctx: RouteContext<"/api/products/[id]">) => {
  const seller = await requireSeller();
  const { id } = await ctx.params;
  guardDemo(seller.id, id);
  listingService().archive(seller.id, id);
  return Response.json({ ok: true });
});
