import { cookies } from "next/headers";
import { getConfig } from "@/lib/config";
import { getDb } from "@/lib/db";
import { ApiError, handler } from "@/server/api";
import { authService, sessionCookie } from "@/server/auth";

const DEMO_SHOP = "tola-thrift";

/** "Try the demo shop": signs in as the seeded demo seller. Only when DEMO_SIGNIN=1. */
export const POST = handler(async () => {
  if (getConfig().DEMO_SIGNIN !== "1") throw new ApiError(404, "not_found", "Not found");
  const row = getDb().prepare("SELECT email FROM sellers WHERE shop_slug = ?").get(DEMO_SHOP) as { email: string } | undefined;
  if (!row) throw new ApiError(404, "not_found", "The demo shop isn't loaded on this server");
  (await cookies()).set(sessionCookie(authService().startSession(row.email)));
  return Response.json({ next: "/dashboard" });
});
