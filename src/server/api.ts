import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { AuthError, AuthErrorCode } from "@/lib/auth";
import { OrderError, type OrderErrorCode } from "@/lib/orders/service";
import type { DB } from "@/lib/db";
import type { ListingError, ListingErrorCode } from "@/lib/listings";
import type { PayoutError, PayoutErrorCode } from "@/lib/payouts";
import { buyerView } from "@/lib/orders/buyer-view";
import { orderById } from "./queries";

const STATUS: Record<OrderErrorCode, number> = {
  not_found: 404,
  forbidden: 403,
  out_of_stock: 409,
  invalid_hash: 400,
  hash_in_use: 409,
  bad_state: 409,
  wrong_code: 422,
  too_many_attempts: 429,
  expired: 410,
  settling: 503,
  payment_failed: 402,
  over_limit: 422,
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Wraps a route handler: same-origin check for writes, JSON errors with a
 * stable `code` the UI can branch on, and no stack traces to the client.
 */
export function handler<A extends unknown[]>(fn: (req: Request, ...rest: A) => Promise<Response>) {
  return async (req: Request, ...rest: A): Promise<Response> => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD") assertSameOrigin(req);
      return await fn(req, ...rest);
    } catch (error) {
      unstable_rethrow(error); // Next's own control flow (prerender bail-outs, redirects) isn't ours to handle.
      if (error instanceof ApiError) return fail(error.status, error.code, error.message);
      // Matched by name, not instanceof: the shared service can come from another bundle's copy of the module
      // (instrumentation starts it), so class identity differs between route handlers.
      if (isOrderError(error)) return fail(STATUS[error.code] ?? 400, error.code, error.message);
      if (isAuthError(error)) return fail(AUTH_STATUS[error.code] ?? 400, error.code, error.message);
      if (isNamed<ListingError>(error, "ListingError")) {
        return Response.json({ error: { code: error.code, message: error.message, field: error.field } }, { status: LISTING_STATUS[error.code] ?? 400 });
      }
      if (isNamed<Error>(error, "UploadError")) return fail(422, "invalid_photo", error.message);
      if (isNamed<PayoutError>(error, "PayoutError")) return fail(PAYOUT_STATUS[error.code] ?? 400, error.code, error.message);
      if (error instanceof z.ZodError) return fail(400, "invalid_request", error.issues[0]?.message ?? "Invalid request");
      if (error instanceof Error && (error.name === "FiberRpcError" || error.name === "AbortError")) {
        console.error("[api] payment network error", error);
        return fail(502, "payments_unavailable", "Payments are unavailable right now. Nothing was charged. Try again shortly.");
      }
      console.error("[api] unexpected error", error);
      return fail(500, "internal", "Something went wrong on our side.");
    }
  };
}

const AUTH_STATUS: Record<AuthErrorCode, number> = {
  invalid_email: 400,
  rate_limited: 429,
  invalid_link: 410,
  invalid_slug: 400,
  slug_taken: 409,
  has_shop: 409,
  invalid_shop: 400,
};

const PAYOUT_STATUS: Record<PayoutErrorCode, number> = {
  unavailable: 409,
  invalid_wallet: 400,
  same_wallet: 409,
  rate_limited: 429,
  no_code: 410,
  wrong_code: 400,
  no_wallet: 409,
  on_hold: 423,
  no_amount: 400,
  too_much: 422,
  failed: 502,
  uncertain: 502,
};

const LISTING_STATUS: Record<ListingErrorCode, number> = {
  not_found: 404,
  invalid_listing: 400,
  invalid_photo: 422,
  invalid_profile: 400,
};

function isNamed<T extends Error>(error: unknown, name: string): error is T {
  return error instanceof Error && error.name === name;
}

function isAuthError(error: unknown): error is AuthError {
  return error instanceof Error && error.name === "AuthError" && typeof (error as AuthError).code === "string";
}

function isOrderError(error: unknown): error is OrderError {
  return error instanceof Error && error.name === "OrderError" && typeof (error as OrderError).code === "string";
}

export function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

/** Browsers send Origin on cross-site POSTs; reject any that isn't this host. */
function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return; // same-origin fetches from older browsers, curl, server-to-server
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!host || new URL(origin).host !== host) throw new ApiError(403, "bad_origin", "Cross-site request refused");
}

export async function readJson<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  let body: unknown = {};
  const text = await req.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      throw new ApiError(400, "invalid_request", "Body must be JSON");
    }
  }
  return schema.parse(body);
}

export function buyerOrder(db: DB, id: string) {
  const order = orderById(db, id.toUpperCase());
  if (!order) throw new OrderError("not_found", "Order not found");
  return buyerView(order);
}

/** The signed-in seller's id for seller-only routes: 401 when signed out, 403 before onboarding. */
export async function requireSeller(): Promise<{ id: string; slug: string }> {
  const { sessionEmail, authService } = await import("./auth");
  const email = await sessionEmail();
  if (!email) throw new ApiError(401, "unauthorized", "Sign in first");
  const seller = authService().sellerByEmail(email);
  if (!seller) throw new ApiError(403, "no_shop", "Set up your shop first");
  return { id: seller.id, slug: seller.shop_slug };
}
