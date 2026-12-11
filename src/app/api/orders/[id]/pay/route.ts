import { getDb } from "@/lib/db";
import { buyerOrder, handler } from "@/server/api";
import { coreServices } from "@/server/services";

/** B4 [MOCK wallet]: pay the hold invoice from the hosted buyer-side node. */
export const POST = handler(async (_req, ctx: RouteContext<"/api/orders/[id]/pay">) => {
  const { id } = await ctx.params;
  const order = await coreServices().orders.payFromDemoWallet(id.toUpperCase());
  return Response.json({ order: buyerOrder(getDb(), order.id) });
});
