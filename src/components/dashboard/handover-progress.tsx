import { Ban, Check, CreditCard, Handshake, RotateCcw, Wallet, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import type { OrderState } from "@/lib/orders/state";
import { formatSpan } from "@/lib/time";

type StepStatus = "done" | "current" | "todo" | "stopped" | "ended";
interface Step {
  label: string;
  status: StepStatus;
  icon: LucideIcon;
}

/** The four moments of an order: ordered, paid (locked), handover, released (or how it ended instead). */
export function handoverSteps(state: OrderState, paid: boolean): Step[] {
  const ordered: Step = { label: "Ordered", status: "done", icon: Check };
  const awaiting = state === "created" || state === "awaiting_payment";
  const pay: Step = {
    label: "Paid",
    status: paid ? "done" : awaiting ? "current" : "stopped",
    icon: CreditCard,
  };
  if (state === "cancelled") {
    return [ordered, pay, { label: "Handover", status: "todo", icon: Handshake }, { label: "Cancelled", status: "ended", icon: Ban }];
  }
  if (state === "expired_refunded") {
    return [ordered, pay, { label: "Handover", status: "stopped", icon: Handshake }, { label: "Refunded", status: "ended", icon: RotateCcw }];
  }
  return [
    ordered,
    pay,
    { label: "Handover", status: state === "completed" ? "done" : state === "locked" ? "current" : "todo", icon: Handshake },
    { label: "Released", status: state === "completed" ? "done" : "todo", icon: Wallet },
  ];
}

const STATUS_TEXT: Record<StepStatus, string> = {
  done: "done",
  current: "in progress",
  todo: "not yet",
  stopped: "skipped",
  ended: "how it ended",
};

/**
 * A row of milestone dots joined by dotted lines. Done steps fill green; the current one rings
 * green, with the time left above it. `tone="night"` is for the dark order sheet.
 */
export function HandoverProgress({
  state,
  lockedAt,
  expiresAt,
  now,
  tone = "light",
  className,
}: {
  state: OrderState;
  lockedAt: number | null;
  expiresAt: number | null;
  now: number;
  tone?: "light" | "night";
  className?: string;
}) {
  const steps = handoverSteps(state, lockedAt != null);
  const night = tone === "night";
  const left = state === "locked" && expiresAt && expiresAt > now ? `${formatSpan(expiresAt - now).split(" ")[0]} left` : null;
  const lit = (s: Step) => s.status === "done" || s.status === "current";

  return (
    <ol aria-label="Order progress" className={cn("flex items-start", left && "pt-7", className)}>
      {steps.map((s, i) => {
        const Icon = s.status === "stopped" ? X : s.icon;
        return (
          <li key={s.label} className="relative flex flex-1 flex-col items-center gap-1.5">
            {/* The dotted line to the next step, behind the dots. */}
            {i < steps.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "absolute left-[calc(50%+16px)] right-[calc(-50%+16px)] top-[13px] border-t-2 border-dotted",
                  lit(steps[i + 1]) ? "border-accent" : night ? "border-white/20" : "border-text-3/35",
                )}
              />
            )}
            {s.status === "current" && left && (
              <span
                className={cn(
                  "num absolute -top-7 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                  night ? "bg-white text-night" : "bg-night text-white",
                )}
              >
                {left}
              </span>
            )}
            <span
              className={cn(
                "relative grid size-7 place-items-center rounded-full",
                s.status === "done" && "bg-accent text-on-accent",
                s.status === "current" && "bg-accent-soft text-accent-ink ring-2 ring-accent ring-offset-2",
                s.status === "current" && (night ? "bg-white/10 text-accent ring-offset-night" : "ring-offset-surface"),
                (s.status === "todo" || s.status === "stopped" || s.status === "ended") &&
                  (night ? "bg-white/8 text-white/55 ring-1 ring-white/15" : "bg-surface-2 text-text-3 ring-1 ring-border"),
              )}
            >
              {s.status === "done" ? <Check size={14} strokeWidth={2.75} aria-hidden /> : <Icon size={13} strokeWidth={2.2} aria-hidden />}
            </span>
            <span
              className={cn(
                "whitespace-nowrap text-[11px] font-medium leading-none",
                lit(s) ? (night ? "text-white" : "text-text") : night ? "text-white/50" : "text-text-3",
              )}
            >
              {s.label}
              <span className="sr-only">: {STATUS_TEXT[s.status]}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
