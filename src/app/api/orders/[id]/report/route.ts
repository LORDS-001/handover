import { z } from "zod";
import { getDb } from "@/lib/db";
import { MAX_REPORT_NOTE, REPORT_REASONS } from "@/lib/orders/feedback";
import { RateLimiter } from "@/lib/rate-limit";
import { ApiError, buyerOrder, handler, readJson } from "@/server/api";
import { clientKey } from "@/server/auth";
import { coreServices } from "@/server/services";

const Body = z.object({
  key: z.string().regex(/^0x[0-9a-fA-F]{64}$/),
  reason: z.enum(REPORT_REASONS),
  note: z.string().max(MAX_REPORT_NOTE * 2).optional(),
});

/** The buyer reports a problem while their money is locked. No account: the key derived from their code proves it's them. */
export const POST = handler(async (req, ctx: RouteContext<"/api/orders/[id]/report">) => {
  const { id } = await ctx.params;
  const body = await readJson(req, Body);
  if (!new RateLimiter(getDb()).take("order-report", clientKey(req), 10, 3_600_000)) {
    throw new ApiError(429, "rate_limited", "Too many tries. Wait a little and try again.");
  }
  await coreServices().orders.report({ orderId: id.toUpperCase(), ...body });
  return Response.json({ order: buyerOrder(getDb(), id) });
});
