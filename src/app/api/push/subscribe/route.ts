import { z } from "zod";
import { getDb } from "@/lib/db";
import { RateLimiter } from "@/lib/rate-limit";
import { ApiError, handler, readJson, requireSeller } from "@/server/api";
import { clientKey } from "@/server/auth";
import { coreServices } from "@/server/services";

const Subscription = z.object({
  endpoint: z.string().url().max(800),
  keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(64) }),
});

const Body = z.object({
  subscription: Subscription,
  /** A buyer following one order proves it's them with the key their phone derives from the code. */
  orderId: z.string().max(20).optional(),
  key: z.string().max(80).optional(),
  locale: z.string().max(5).default("en"),
  /** false to turn notifications off. */
  on: z.boolean().default(true),
});

/**
 * Turns phone notifications on or off for this browser: for the signed-in seller,
 * or for a buyer's order (no account; the buyer key proves it's their phone).
 */
export const POST = handler(async (req) => {
  const body = await readJson(req, Body);
  if (!new RateLimiter(getDb()).take("push-subscribe", clientKey(req), 30, 3_600_000)) {
    throw new ApiError(429, "rate_limited", "Too many tries. Wait a little and try again.");
  }
  const { push, orders } = coreServices();
  let owner: `seller:${string}` | `order:${string}`;
  if (body.orderId) {
    const id = body.orderId.toUpperCase();
    if (!body.key || !(await orders.isBuyer(id, body.key).catch(() => false))) {
      throw new ApiError(403, "forbidden", "Turn this on from the phone you paid with");
    }
    owner = `order:${id}`;
  } else {
    owner = `seller:${(await requireSeller()).id}`;
  }
  if (!body.on) {
    push.unsubscribe(owner, body.subscription.endpoint);
    return Response.json({ on: false });
  }
  try {
    push.subscribe(owner, body.subscription, body.locale);
  } catch (error) {
    // Matched by name: the shared service can come from another bundle's copy of lib/push.
    if (error instanceof Error && error.name === "PushError") throw new ApiError(400, "invalid_request", error.message);
    throw error;
  }
  return Response.json({ on: true });
});
