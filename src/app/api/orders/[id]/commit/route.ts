import { z } from "zod";
import { getDb } from "@/lib/db";
import { buyerOrder, handler, readJson } from "@/server/api";
import { coreServices } from "@/server/services";

const Body = z.object({
  paymentHash: z.string().regex(/^0x[0-9a-fA-F]{64}$/, "paymentHash must be 32 bytes of 0x hex"),
  /** sha256 of the buyer's report key (lib/orders/feedback.ts). Optional so older pages keep working. */
  buyerKeyHash: z.string().regex(/^0x[0-9a-fA-F]{64}$/).optional(),
});

/** B2, Y1: register the hash of the code the buyer's browser made, and open the hold invoice. */
export const POST = handler(async (req, ctx: RouteContext<"/api/orders/[id]/commit">) => {
  const { id } = await ctx.params;
  const { paymentHash, buyerKeyHash } = await readJson(req, Body);
  const order = await coreServices().orders.commit(id.toUpperCase(), paymentHash, buyerKeyHash);
  return Response.json({ order: buyerOrder(getDb(), order.id) });
});
