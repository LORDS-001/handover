import { z } from "zod";
import { ApiError, handler, readJson } from "@/server/api";
import { currentSeller } from "@/server/dashboard";
import { coreServices } from "@/server/services";

const Body = z.object({ code: z.string().min(1).max(200) });

/** S5, Y3: the seller submits the buyer's code. Verified against the payment hash before settling. */
export const POST = handler(async (req, ctx: RouteContext<"/api/orders/[id]/complete">) => {
  const { id } = await ctx.params;
  const { code } = await readJson(req, Body);
  const seller = await currentSeller();
  if (!seller) throw new ApiError(401, "unauthorized", "Sign in as a seller first");
  const order = await coreServices().orders.complete({ orderId: id.toUpperCase(), sellerId: seller.id, code });
  return Response.json({ order: { id: order.id, state: order.state, completedAt: order.completed_at } });
});
