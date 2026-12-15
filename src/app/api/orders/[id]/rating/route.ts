import { z } from "zod";
import { getDb } from "@/lib/db";
import { MAX_RATING_COMMENT } from "@/lib/orders/feedback";
import { RateLimiter } from "@/lib/rate-limit";
import { ApiError, buyerOrder, handler, readJson } from "@/server/api";
import { clientKey } from "@/server/auth";
import { coreServices } from "@/server/services";

const Body = z.object({
  code: z.string().min(1).max(120),
  stars: z.number().int().min(1).max(5),
  comment: z.string().max(MAX_RATING_COMMENT * 2).optional(),
});

/** The buyer rates the seller after the handover, proving it's them with their code (the seller already has it by then). */
export const POST = handler(async (req, ctx: RouteContext<"/api/orders/[id]/rating">) => {
  const { id } = await ctx.params;
  const body = await readJson(req, Body);
  if (!new RateLimiter(getDb()).take("order-rating", clientKey(req), 20, 3_600_000)) {
    throw new ApiError(429, "rate_limited", "Too many tries. Wait a little and try again.");
  }
  await coreServices().orders.rate({ orderId: id.toUpperCase(), ...body });
  return Response.json({ order: buyerOrder(getDb(), id) });
});
