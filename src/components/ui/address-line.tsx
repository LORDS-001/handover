import { MapPin } from "lucide-react";
import { cn } from "@/lib/cn";
import { en, type Messages } from "@/lib/i18n/messages/en";

/** Opens the address in the phone's maps app (Google Maps on the web). */
export const mapsUrl = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/**
 * Where the seller hands the item over, with a link to open it in maps.
 * Used on server and client pages alike, so it takes the page's messages (`m`) rather than reading them itself.
 */
export function AddressLine({
  address,
  label,
  className,
  m = en,
}: {
  address: string;
  label?: string;
  className?: string;
  m?: Messages;
}) {
  return (
    <p className={cn("flex items-start gap-2 text-small text-text-2", className)}>
      <MapPin size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
      <span className="min-w-0 break-words">
        {label ?? m.product.handoverAt} <span className="font-medium text-text">{address}</span>
        {" · "}
        <a href={mapsUrl(address)} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap font-medium text-accent-ink hover:underline">
          {m.product.openInMaps}
        </a>
      </span>
    </p>
  );
}
