import { getDb } from "@/lib/db";
import { buyerOrder, handler } from "@/server/api";
import { coreServices } from "@/server/services";

/** The buyer backs out before paying. Locked orders can't be cancelled; they refund on expiry. */
export const POST = handler(async (_req, ctx: RouteContext<"/api/orders/[id]/cancel">) => {
  const { id } = await ctx.params;
  const order = await coreServices().orders.cancel(id.toUpperCase());
  return Response.json({ order: buyerOrder(getDb(), order.id) });
});
