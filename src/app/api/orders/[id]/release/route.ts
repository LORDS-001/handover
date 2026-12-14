import { z } from "zod";
import { getDb } from "@/lib/db";
import { buyerOrder, handler, readJson } from "@/server/api";
import { coreServices } from "@/server/services";

const Body = z.object({ code: z.string().min(1).max(200) });

/**
 * The buyer confirms a delivery and releases the money themselves. No sign-in:
 * the code is the proof, because only the buyer's device has it and it must
 * match the payment hash. Same attempt limit as the seller's scanner.
 */
export const POST = handler(async (req, ctx: RouteContext<"/api/orders/[id]/release">) => {
  const { id } = await ctx.params;
  const { code } = await readJson(req, Body);
  const order = await coreServices().orders.complete({ orderId: id.toUpperCase(), code });
  return Response.json({ order: buyerOrder(getDb(), order.id) });
});
