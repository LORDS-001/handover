import { z } from "zod";
import { getDb } from "@/lib/db";
import { ORDER_SOURCES } from "@/lib/orders/service";
import { RateLimiter } from "@/lib/rate-limit";
import { ApiError, buyerOrder, handler, readJson } from "@/server/api";
import { clientKey } from "@/server/auth";
import { coreServices } from "@/server/services";

const Body = z.object({
  productId: z.string().min(1).max(40),
  buyerContact: z.string().trim().max(120).optional(),
  source: z.enum(ORDER_SOURCES).optional(),
});

/** Each started order holds a unit of stock while it waits for payment, so one connection can only start so many. */
const ORDERS_PER_HOUR = 30;

/** B1: a guest buyer starts an order. No account, no payment yet. */
export const POST = handler(async (req) => {
  const body = await readJson(req, Body);
  if (!new RateLimiter(getDb()).take("order", clientKey(req), ORDERS_PER_HOUR, 3_600_000)) {
    throw new ApiError(429, "rate_limited", "Too many orders from this connection. Try again in a little while.");
  }
  const { orders } = coreServices();
  const order = orders.start({ ...body, buyerContact: body.buyerContact || undefined });
  return Response.json({ order: buyerOrder(getDb(), order.id) }, { status: 201 });
});
