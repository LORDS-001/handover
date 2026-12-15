import { cookies } from "next/headers";
import { getConfig } from "@/lib/config";
import { getDb } from "@/lib/db";
import { DEMO_PRODUCT_TTL_MS, DEMO_SHOP_SLUG } from "@/lib/demo";
import { ApiError, handler } from "@/server/api";
import { authService, clientKey, sessionCookie } from "@/server/auth";
import { RateLimiter } from "@/lib/rate-limit";

/**
 * "Try the demo shop": signs in as the seeded demo seller. Only when DEMO_SIGNIN=1.
 *
 * It works with live Fiber payments too, because the demo seller is locked down (src/lib/demo.ts):
 * no cash-out, no profile edits, buyers' contact details hidden. Anyone signed in can refund an
 * order there, which only sends the money back to the buyer; releasing still needs the buyer's code.
 */
export const POST = handler(async (req) => {
  if (getConfig().DEMO_SIGNIN !== "1") throw new ApiError(404, "not_found", "Not found");
  const db = getDb();
  if (!new RateLimiter(db).take("demo-signin", clientKey(req), 20, 60 * 60 * 1000)) {
    throw new ApiError(429, "rate_limited", "Too many tries. Wait a little and try again.");
  }
  const row = db.prepare("SELECT id, email FROM sellers WHERE shop_slug = ?").get(DEMO_SHOP_SLUG) as { id: string; email: string } | undefined;
  if (!row) throw new ApiError(404, "not_found", "The demo shop isn't loaded on this server");

  // Products earlier visitors added are tidied away after a day, so the shop stays as seeded.
  const now = Date.now();
  db.prepare(
    `UPDATE products SET status = 'archived', updated_at = ?
     WHERE seller_id = ? AND id NOT LIKE 'PR-DEMO%' AND status != 'archived' AND created_at < ?`,
  ).run(now, row.id, now - DEMO_PRODUCT_TTL_MS);

  (await cookies()).set(sessionCookie(authService().startSession(row.email)));
  return Response.json({ next: "/dashboard" });
});
