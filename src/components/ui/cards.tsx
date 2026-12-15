import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { DeltaChip } from "./chips";

/** Main panel: surface, 20 radius, shadow-1 in light, 1px border in dark. */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={cn(
        "rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-5 flex items-start justify-between gap-4">
      <div>
        <h2 className="text-h2 font-bold">{title}</h2>
        {subtitle && <p className="text-small text-text-2">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

/** design.md §6 Stat card. */
export function StatCard({
  icon: Icon,
  label,
  value,
  delta,
  goodWhen,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  delta?: number | null;
  goodWhen?: "up" | "down";
  hint?: string;
}) {
  return (
    <div className="flex min-w-[232px] shrink-0 snap-start items-center gap-4 rounded-stat bg-surface-2 p-5 md:min-w-0 md:shrink">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-text-2 shadow-1 dark:border dark:border-border">
        <Icon size={20} strokeWidth={1.75} aria-hidden />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-small text-text-2">{label}</span>
        <div className="flex items-center gap-2">
          <span className="num text-[24px] font-bold leading-8 tracking-[-0.02em]">{value}</span>
          {delta !== undefined && delta !== null && <DeltaChip value={delta} goodWhen={goodWhen} />}
        </div>
        {hint && <span className="text-caption text-text-2">{hint}</span>}
      </div>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="flex min-w-[232px] shrink-0 items-center gap-4 rounded-stat bg-surface-2 p-5 md:min-w-0 md:shrink" aria-hidden>
      <span className="skeleton size-10 rounded-full" />
      <div className="flex flex-1 flex-col gap-2">
        <span className="skeleton h-3.5 w-24 rounded-full" />
        <span className="skeleton h-6 w-16 rounded-full" />
      </div>
    </div>
  );
}
