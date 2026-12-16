/**
 * Turns a map lookup (OpenStreetMap's Nominatim "reverse" answer) into the short address a
 * seller would type themselves: "Herbert Macaulay Way, Yaba, Lagos" rather than the full
 * "…, Lagos Mainland, Lagos, 101245, Nigeria".
 */

/** How precise: a handover address ("street") or where a shop is based ("area"). */
export type AddressDetail = "street" | "area";

export interface NominatimAddress {
  house_number?: string;
  road?: string;
  amenity?: string;
  shop?: string;
  building?: string;
  neighbourhood?: string;
  quarter?: string;
  suburb?: string;
  city_district?: string;
  city?: string;
  town?: string;
  village?: string;
  county?: string;
  state?: string;
  country?: string;
}

/** Longest address each field accepts. */
export const ADDRESS_MAX: Record<AddressDetail, number> = { street: 160, area: 80 };

/** "Lagos State" reads as "Lagos" in an address. */
const tidy = (s: string | undefined) => s?.replace(/\s+State$/i, "").trim() || undefined;

export function shortAddress(a: NominatimAddress, detail: AddressDetail): string | null {
  const area = tidy(a.suburb ?? a.neighbourhood ?? a.quarter ?? a.city_district);
  const city = tidy(a.city ?? a.town ?? a.village ?? a.county);
  const state = tidy(a.state);
  const street = [a.house_number, a.road].filter(Boolean).join(" ") || undefined;
  const place = tidy(a.amenity ?? a.shop ?? a.building);

  const parts = detail === "street" ? [place, street, area, city, state] : [area, city, state];
  const seen = new Set<string>();
  const unique = parts.filter((p): p is string => {
    if (!p) return false;
    const key = p.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  // An area is the neighbourhood and its city; a street address keeps up to four parts.
  const kept = unique.slice(0, detail === "street" ? 4 : 2);
  if (kept.length === 0) return tidy(a.country) ?? null;

  let out = kept.join(", ");
  while (out.length > ADDRESS_MAX[detail] && kept.length > 1) {
    kept.pop();
    out = kept.join(", ");
  }
  return out.slice(0, ADDRESS_MAX[detail]);
}

/** Coordinates as text that maps apps understand, for when no address is found. */
export const coordsText = (lat: number, lng: number) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

export const validCoords = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
