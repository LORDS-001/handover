import { Flag, Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { fmt } from "@/lib/i18n/locales";
import { en, type Messages } from "@/lib/i18n/messages/en";
import { formatDate } from "@/lib/time";
import type { RatingView, TrackRecord } from "@/server/queries";

/** "★ 4.8 from 12 buyers", plus open problem reports if there are any. Nothing before the first rating or report. */
export function RatingSummary({
  record,
  className,
  m = en,
}: {
  record: Pick<TrackRecord, "ratingAverage" | "ratingCount" | "openReports">;
  className?: string;
  m?: Messages;
}) {
  if (record.ratingAverage === null && record.openReports === 0) return null;
  return (
    <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-text-2", className)}>
      {record.ratingAverage !== null && (
        <span className="inline-flex items-center gap-1">
          <Star size={15} className="fill-[#E6B35A] text-[#E6B35A]" aria-hidden />
          <span className="num font-bold text-text">{record.ratingAverage.toFixed(1)}</span>
          {fmt(record.ratingCount === 1 ? m.storefront.fromVerifiedBuyer : m.storefront.fromVerifiedBuyers, {
            n: record.ratingCount.toLocaleString("en-NG"),
          })}
        </span>
      )}
      {record.openReports > 0 && (
        <span className="inline-flex items-center gap-1 text-warning">
          <Flag size={14} aria-hidden />
          {fmt(record.openReports === 1 ? m.storefront.openReport : m.storefront.openReports, { n: record.openReports })}
        </span>
      )}
    </p>
  );
}

export function Stars({ value, size = 14, m = en }: { value: number; size?: number; m?: Messages }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={fmt(m.storefront.starsOutOf5, { n: value })}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= value ? "fill-[#E6B35A] text-[#E6B35A]" : "text-text-3"} aria-hidden />
      ))}
    </span>
  );
}

/** Recent ratings. Each comes from a buyer who paid and released the money, so there's no name to show. */
export function RatingsList({ ratings, m = en }: { ratings: RatingView[]; m?: Messages }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {ratings.map((r, i) => (
        <li key={i} className="flex flex-col gap-1.5 rounded-card border border-border p-4">
          <div className="flex items-center justify-between gap-2">
            <Stars value={r.stars} m={m} />
            <span className="text-caption text-text-3">{formatDate(r.createdAt)}</span>
          </div>
          {r.comment && <p className="text-body">&ldquo;{r.comment}&rdquo;</p>}
          <p className="truncate text-caption text-text-2">{fmt(m.storefront.verifiedBuyerItem, { item: r.item })}</p>
        </li>
      ))}
    </ul>
  );
}
