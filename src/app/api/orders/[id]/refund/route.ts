import { ApiError, handler } from "@/server/api";
import { currentSeller } from "@/server/dashboard";
import { coreServices } from "@/server/services";

/** The seller can't fulfil a locked order and sends the money back now. */
export const POST = handler(async (_req, ctx: RouteContext<"/api/orders/[id]/refund">) => {
  const { id } = await ctx.params;
  const seller = await currentSeller();
  if (!seller) throw new ApiError(401, "unauthorized", "Sign in as a seller first");
  const order = await coreServices().orders.refund({ orderId: id.toUpperCase(), sellerId: seller.id });
  return Response.json({ order: { id: order.id, state: order.state, closedAt: order.closed_at } });
});
