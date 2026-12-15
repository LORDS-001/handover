import { Repeat, ShieldCheck, Timer, Wallet } from "lucide-react";
import { cn } from "@/lib/cn";
import { RatingSummary } from "./ratings";
import type { TrackRecord as TrackRecordData } from "@/server/queries";

const compact = new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 });

export const formatVolume = (naira: number) => `₦${compact.format(naira)}`;

/** Seller track-record row (design.md §7 product page; PRD S6 reputation). */
export function TrackRecord({ record, className, dense }: { record: TrackRecordData; className?: string; dense?: boolean }) {
  const items = [
    { Icon: ShieldCheck, value: record.completedOrders.toLocaleString("en-NG"), label: "completed orders" },
    { Icon: Repeat, value: record.repeatBuyers.toLocaleString("en-NG"), label: "repeat buyers" },
    {
      Icon: Timer,
      value:
        record.completionRate === null ? "New" : `${Math.round(record.completionRate * 100)}%`,
      label: record.completionRate === null ? "no sales yet" : "handed over",
    },
    ...(dense ? [] : [{ Icon: Wallet, value: formatVolume(record.volumeNaira), label: "sold safely" }]),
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
      <RatingSummary record={record} />
    </div>
  );
}
