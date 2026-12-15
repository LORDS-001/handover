import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { AuthService, SESSION_TTL_MS, type SessionSeller } from "@/lib/auth";
import { getConfig } from "@/lib/config";
import { getDb } from "@/lib/db";

export const SESSION_COOKIE = "ho_session";

export function authService() {
  return new AuthService(getDb(getConfig().DATABASE_PATH));
}

/** Cookie settings for the session. httpOnly so page scripts can't read it; Lax so the emailed link works. */
export function sessionCookie(value: string) {
  return {
    name: SESSION_COOKIE,
    value,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" && (getConfig().APP_URL?.startsWith("https://") ?? true),
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

/** The signed-in email, or null. Request-time: call inside Suspense or after connection(). */
export async function sessionEmail(): Promise<string | null> {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  // The session check reads the clock and the database; tell Next.js this is request-time work.
  await io();
  return authService().sessionEmail(id);
}

/** The signed-in seller's shop, or null if not signed in or no shop yet. */
export async function signedInSeller(): Promise<SessionSeller | null> {
  const email = await sessionEmail();
  return email ? authService().sellerByEmail(email) : null;
}

/**
 * Where sign-in links point. In production this must come from APP_URL: building it
 * from the Host header would let anyone request a link for a victim that points at
 * their own server.
 */
export function appUrl(req: Request): string {
  const configured = getConfig().APP_URL;
  if (configured) return configured.replace(/\/$/, "");
  if (process.env.NODE_ENV === "production") throw new Error("Set APP_URL so sign-in links point at this site");
  return new URL(req.url).origin;
}

/** Best-effort client address for rate limits. Behind a proxy, x-forwarded-for's first entry. */
export function clientKey(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/** The site's host for showing shop links ("handover.example.com/s/…"), from APP_URL. */
export function siteHost(): string {
  const configured = getConfig().APP_URL;
  return configured ? new URL(configured).host : "localhost:3000";
}
