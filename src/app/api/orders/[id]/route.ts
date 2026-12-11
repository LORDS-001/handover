import { getDb } from "@/lib/db";
import { buyerOrder, handler } from "@/server/api";
import { coreServices } from "@/server/services";

/** Live order status for the buyer's page. Reconciles with the payment rail first. */
export const GET = handler(async (_req, ctx: RouteContext<"/api/orders/[id]">) => {
  const { id } = await ctx.params;
  const { orders } = coreServices();
  const current = orders.get(id.toUpperCase());
  await orders.reconcile(current.id).catch((error) => console.error(`[api] reconcile ${current.id}`, String(error)));
  return Response.json({ order: buyerOrder(getDb(), current.id) }, { headers: { "cache-control": "no-store" } });
});
