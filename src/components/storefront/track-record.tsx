import { Repeat, ShieldCheck, Timer, Wallet } from "lucide-react";
import { cn } from "@/lib/cn";
import { en, type Messages } from "@/lib/i18n/messages/en";
import { RatingSummary } from "./ratings";
import type { TrackRecord as TrackRecordData } from "@/server/queries";

const compact = new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 });

export const formatVolume = (naira: number) => `₦${compact.format(naira)}`;

/** Seller track-record row (design.md §7 product page; PRD S6 reputation). */
export function TrackRecord({
  record,
  className,
  dense,
  m = en,
}: {
  record: TrackRecordData;
  className?: string;
  dense?: boolean;
  m?: Messages;
}) {
  const t = m.storefront;
  const items = [
    { Icon: ShieldCheck, value: record.completedOrders.toLocaleString("en-NG"), label: t.completedOrders },
    { Icon: Repeat, value: record.repeatBuyers.toLocaleString("en-NG"), label: t.repeatBuyers },
    {
      Icon: Timer,
      value:
        record.completionRate === null ? t.newSeller : `${Math.round(record.completionRate * 100)}%`,
      label: record.completionRate === null ? t.noSalesYet : t.handedOver,
    },
    ...(dense ? [] : [{ Icon: Wallet, value: formatVolume(record.volumeNaira), label: t.soldSafely }]),
  ];
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <dl className={cn("grid grid-cols-3 gap-2", !dense && "sm:grid-cols-4")}>
        {items.map(({ Icon, value, label }) => (
          <div key={label} className="flex flex-col justify-between gap-1 rounded-stat bg-surface-2 px-3 py-3">
            <dt className="flex items-center gap-1.5 text-caption text-text-2">
              {!dense && <Icon size={14} strokeWidth={1.75} aria-hidden />}
              <span className="leading-tight">{label}</span>
            </dt>
            <dd className="num text-h2 font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <RatingSummary record={record} m={m} />
    </div>
  );
}
