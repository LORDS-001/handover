import { z } from "zod";
import { getDb } from "@/lib/db";
import { RateLimiter } from "@/lib/rate-limit";
import { ApiError, handler, readJson } from "@/server/api";
import { currentSeller } from "@/server/dashboard";
import { coreServices } from "@/server/services";

const Body = z.object({ code: z.string().min(1).max(40), orderId: z.string().max(20).optional() });

/** Wrong short codes per seller. 50 random bits, so guessing gets nowhere at this rate. */
const TRIES_PER_10_MIN = 10;

/** The seller types the buyer's short code instead of the long one. */
export const POST = handler(async (req) => {
  const seller = await currentSeller();
  if (!seller) throw new ApiError(401, "unauthorized", "Sign in as a seller first");
  const { code, orderId } = await readJson(req, Body);
  if (!new RateLimiter(getDb()).take("short-code-try", seller.id, TRIES_PER_10_MIN, 600_000)) {
    throw new ApiError(429, "too_many_attempts", "Too many short codes tried. Wait a few minutes, or use the buyer's QR or long code.");
  }
  const order = await coreServices().orders.completeWithShortCode({ sellerId: seller.id, code, orderId: orderId?.toUpperCase() });
  return Response.json({ order: { id: order.id, state: order.state, completedAt: order.completed_at } });
});
