import { getConfig } from "@/lib/config";
import { getDb } from "@/lib/db";
import { shortAddress, validCoords, type AddressDetail, type NominatimAddress } from "@/lib/geocode";
import { RateLimiter } from "@/lib/rate-limit";
import { ApiError, handler } from "@/server/api";
import { sessionEmail } from "@/server/auth";

const LOOKUPS_PER_HOUR = 30;

/**
 * "Use my location": turns the seller's coordinates into a short address. The lookup goes to
 * OpenStreetMap from the server, so the seller's own connection never leaves this site, and the
 * coordinates are not stored. Signed-in sellers only (onboarding included), and rate-limited,
 * as OpenStreetMap's free service asks.
 */
export const GET = handler(async (req) => {
  const email = await sessionEmail();
  if (!email) throw new ApiError(401, "unauthorized", "Sign in first");

  const params = new URL(req.url).searchParams;
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  const detail: AddressDetail = params.get("detail") === "area" ? "area" : "street";
  if (!validCoords(lat, lng)) throw new ApiError(400, "invalid_request", "That location isn't valid");

  if (!new RateLimiter(getDb()).take("geocode", email, LOOKUPS_PER_HOUR, 3_600_000)) {
    throw new ApiError(429, "rate_limited", "Too many location lookups. Type the address instead, or try again later.");
  }

  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.search = new URLSearchParams({
    format: "jsonv2",
    lat: String(lat),
    lon: String(lng),
    zoom: detail === "area" ? "14" : "18",
    addressdetails: "1",
    "accept-language": "en",
  }).toString();

  let address: string | null = null;
  try {
    const res = await fetch(url, {
      headers: { "user-agent": `Handover/1.0 (+${getConfig().APP_URL ?? "https://github.com/LORDS-001/handover"})` },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { address?: NominatimAddress };
      if (data.address) address = shortAddress(data.address, detail);
    }
  } catch (error) {
    console.error("[geocode] lookup failed", error instanceof Error ? error.message : error);
  }
  if (!address) throw new ApiError(502, "not_found", "Couldn't find an address there. Type it instead.");
  return Response.json({ address }, { headers: { "cache-control": "no-store" } });
});
