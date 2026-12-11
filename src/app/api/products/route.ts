import { handler, readJson, requireSeller } from "@/server/api";
import { ListingBody } from "@/server/listing-body";
import { listingService } from "@/server/services";

/** S3: add a product. */
export const POST = handler(async (req) => {
  const seller = await requireSeller();
  const id = listingService().create(seller.id, await readJson(req, ListingBody));
  return Response.json({ id }, { status: 201 });
});
