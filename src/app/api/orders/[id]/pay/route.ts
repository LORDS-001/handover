import { getDb } from "@/lib/db";
import { RateLimiter } from "@/lib/rate-limit";
import { ApiError, buyerOrder, handler } from "@/server/api";
import { clientKey } from "@/server/auth";
import { coreServices } from "@/server/services";
import { forgetDemoWalletStatus } from "@/server/wallet-status";

/** The demo wallet is shared by every visitor; this keeps one person from emptying it. */
const PAYMENTS_PER_HOUR = 10;

/** B4 [MOCK wallet]: pay the hold invoice from the hosted buyer-side node. */
export const POST = handler(async (req, ctx: RouteContext<"/api/orders/[id]/pay">) => {
  const { id } = await ctx.params;
  if (!new RateLimiter(getDb()).take("demo-pay", clientKey(req), PAYMENTS_PER_HOUR, 3_600_000)) {
    throw new ApiError(429, "rate_limited", "The demo wallet has paid a lot from this connection. Try again in an hour, or pay from your own Fiber wallet.");
  }
  const order = await coreServices().orders.payFromDemoWallet(id.toUpperCase()).finally(forgetDemoWalletStatus);
  return Response.json({ order: buyerOrder(getDb(), order.id) });
});
