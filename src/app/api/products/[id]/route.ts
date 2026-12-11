import { handler, readJson, requireSeller } from "@/server/api";
import { ListingBody } from "@/server/listing-body";
import { listingService } from "@/server/services";

/** S3: edit a product. */
export const PATCH = handler(async (req, ctx: RouteContext<"/api/products/[id]">) => {
  const seller = await requireSeller();
  const { id } = await ctx.params;
  listingService().update(seller.id, id, await readJson(req, ListingBody));
  return Response.json({ id });
});

/** S3: take a product off the shop. */
export const DELETE = handler(async (_req, ctx: RouteContext<"/api/products/[id]">) => {
  const seller = await requireSeller();
  const { id } = await ctx.params;
  listingService().archive(seller.id, id);
  return Response.json({ ok: true });
});
