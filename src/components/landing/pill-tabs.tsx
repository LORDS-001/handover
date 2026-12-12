"use client";

import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface PillTab {
  id: string;
  label: string;
  icon?: ReactNode;
}

/**
 * Pill-shaped tabs (WAI-ARIA tabs pattern): arrow keys move between tabs, Home/End jump.
 * The selected pill is ink; the rest are outlined, like the hero's filter chips.
 */
export function PillTabs({
  tabs,
  value,
  onChange,
  label,
  className,
  panelId,
}: {
  tabs: PillTab[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  className?: string;
  /** id of the tabpanel these tabs control. */
  panelId: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();
  const index = tabs.findIndex((t) => t.id === value);

  const onKey = (e: KeyboardEvent) => {
    const last = tabs.length - 1;
    const next =
      e.key === "ArrowRight"
        ? index === last
          ? 0
          : index + 1
        : e.key === "ArrowLeft"
          ? index === 0
            ? last
            : index - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKey}
      className={cn("flex flex-wrap gap-2", className)}
    >
      {tabs.map((t, i) => {
        const selected = t.id === value;
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={`${base}-${t.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn(
              "inline-flex h-11 items-center gap-2 rounded-full border px-5 text-body font-medium transition-colors",
              selected
                ? "border-ink bg-ink text-on-ink"
                : "border-border bg-surface text-text shadow-[0_1px_2px_rgb(16_19_26/0.04)] hover:border-text-3/50",
            )}
          >
            {t.icon}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
