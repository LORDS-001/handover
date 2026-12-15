import { z } from "zod";
import { getDb } from "@/lib/db";
import { RateLimiter } from "@/lib/rate-limit";
import { ApiError, handler, readJson } from "@/server/api";
import { clientKey } from "@/server/auth";
import { coreServices } from "@/server/services";

const Body = z.object({ box: z.object({ v: z.literal(1), iv: z.string().max(32), ct: z.string().max(128) }) });

/** The buyer's phone saves its secret sealed under a short code (lib/short-code.ts). No account: the order link is the key. */
export const PUT = handler(async (req, ctx: RouteContext<"/api/orders/[id]/short-code">) => {
  const { id } = await ctx.params;
  const { box } = await readJson(req, Body);
  if (!new RateLimiter(getDb()).take("short-code-set", clientKey(req), 20, 3_600_000)) {
    throw new ApiError(429, "rate_limited", "Too many tries. Wait a little and try again.");
  }
  coreServices().orders.setShortCode(id.toUpperCase(), box);
  return Response.json({ ok: true });
});
