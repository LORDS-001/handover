import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Clock,
  Globe,
  Camera,
  Lock,
  MessageCircle,
  RotateCcw,
  AtSign,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { STATE_LABEL, type OrderState } from "@/lib/orders/state";

export function Chip({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-caption font-medium",
        className,
      )}
    >
      {children}
    </span>
  );
}

const STATUS: Record<OrderState, { Icon: LucideIcon; tone: string }> = {
  created: { Icon: Clock, tone: "bg-surface-2 text-text-2" },
  awaiting_payment: { Icon: Clock, tone: "bg-warning-soft text-warning" },
  locked: { Icon: Lock, tone: "bg-accent-soft text-accent-ink" },
  completed: { Icon: Check, tone: "bg-ink text-on-ink" },
  expired_refunded: { Icon: RotateCcw, tone: "bg-surface-2 text-text-2" },
  cancelled: { Icon: X, tone: "bg-surface-2 text-text-2" },
};

/** Order status: always icon plus label, never colour alone (design.md §2). */
export function StatusChip({ state, label, className }: { state: OrderState; label?: string; className?: string }) {
  const { Icon, tone } = STATUS[state];
  return (
    <Chip className={cn(tone, className)}>
      <Icon size={14} strokeWidth={2} aria-hidden />
      {label ?? STATE_LABEL[state]}
    </Chip>
  );
}

/**
 * Arrow follows the real direction; colour follows whether that's good.
 * Use goodWhen="down" for metrics like refunds.
 */
export function DeltaChip({
  value,
  goodWhen = "up",
  className,
}: {
  value: number;
  goodWhen?: "up" | "down";
  className?: string;
}) {
  const up = value >= 0;
  const good = goodWhen === "up" ? up : !up || value === 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <Chip className={cn("num h-6 px-2", good ? "bg-success-soft text-success" : "bg-danger-soft text-danger", className)}>
      <Icon size={13} strokeWidth={2.25} aria-hidden />
      <span>
        <span className="sr-only">{up ? "Up " : "Down "}</span>
        {Math.abs(value).toFixed(1)}%
      </span>
    </Chip>
  );
}

export type Source = "whatsapp" | "instagram" | "x" | "direct";

const SOURCES: Record<Source, { Icon: LucideIcon; label: string }> = {
  whatsapp: { Icon: MessageCircle, label: "WhatsApp" },
  instagram: { Icon: Camera, label: "Instagram" },
  x: { Icon: AtSign, label: "X" },
  direct: { Icon: Globe, label: "Direct" },
};

/** `compact` hides the label until 2xl (≥1536px) for narrow tables; it stays readable to screen readers. */
export function SourceChip({ source, compact }: { source: Source; compact?: boolean }) {
  const { Icon, label } = SOURCES[source];
  return (
    <Chip className={cn("border border-border bg-surface text-text-2", compact && "px-2 2xl:px-2.5")}>
      <span title={label} className="inline-flex">
        <Icon size={14} strokeWidth={1.75} aria-hidden />
      </span>
      <span className={compact ? "sr-only 2xl:not-sr-only" : undefined}>{label}</span>
    </Chip>
  );
}

export function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="num inline-grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1.5 text-[11px] font-bold leading-none text-on-danger">
      {count > 99 ? "99+" : count}
    </span>
  );
}
