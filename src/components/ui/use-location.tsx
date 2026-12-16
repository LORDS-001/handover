"use client";

import { Loader2, LocateFixed } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client/api";
import { cn } from "@/lib/cn";
import { coordsText, type AddressDetail } from "@/lib/geocode";

function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 }),
  );
}

function locationProblem(error: GeolocationPositionError): string {
  if (error.code === error.PERMISSION_DENIED) return "Location is turned off for this site. Allow it in your browser settings, or type the address.";
  return "Couldn't get your location. Move somewhere with a clearer signal, or type the address.";
}

/**
 * "Use my location": asks the phone where it is and fills in a short address the seller can
 * then correct. For a handover address, if no address is found, it falls back to the
 * coordinates, which maps apps open just as well.
 */
export function UseLocation({
  onAddress,
  detail = "street",
  className,
}: {
  onAddress: (address: string) => void;
  detail?: AddressDetail;
  className?: string;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const locate = async () => {
    if (!("geolocation" in navigator)) return toast("This browser can't share your location. Type the address instead.", "error");
    setBusy(true);
    try {
      let position: GeolocationPosition;
      try {
        position = await currentPosition();
      } catch (error) {
        return toast(locationProblem(error as GeolocationPositionError), "error");
      }
      const { latitude: lat, longitude: lng } = position.coords;
      try {
        const { address } = await api<{ address: string }>(`/api/geocode?lat=${lat}&lng=${lng}&detail=${detail}`);
        onAddress(address);
        toast("Filled in from your location with OpenStreetMap. Check it's right.");
      } catch (error) {
        if (detail === "area") return toast(errorMessage(error), "error");
        onAddress(coordsText(lat, lng));
        toast("Couldn't find a street name, so we used your map position. Add a landmark to help the buyer.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={locate}
      disabled={busy}
      className={cn(
        "-my-1.5 inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-small font-medium text-accent-ink",
        "transition-colors duration-150 hover:bg-accent/10 disabled:opacity-70",
        className,
      )}
    >
      {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <LocateFixed size={15} aria-hidden />}
      {busy ? "Finding you…" : "Use my location"}
    </button>
  );
}
