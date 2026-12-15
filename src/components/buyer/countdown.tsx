"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/client";

/** Re-renders every second with the current time; null until mounted (avoids hydration mismatch). */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function formatDuration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  // Multi-day holds: "2d 23h 59m" reads better than "71:59:47".
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h ${pad(m)}m`;
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

/** design.md §7: countdown ring with an accent stroke and 1s ticks. */
export function CountdownRing({
  start,
  end,
  label,
  size = 176,
}: {
  start: number;
  end: number;
  label?: string;
  size?: number;
}) {
  const { m } = useI18n();
  const now = useNow();
  const total = Math.max(1, end - start);
  const left = now === null ? total : Math.max(0, end - now);
  const fraction = left / total;
  const r = 45;
  const circumference = 2 * Math.PI * r;
  const urgent = left < 60 * 60 * 1000;

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} role="timer" aria-live="off">
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--border)" strokeWidth="4.5" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={urgent ? "var(--warning)" : "var(--accent)"}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
          className="transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <div className="flex flex-col items-center">
        <span className={cn("num font-bold leading-8 tracking-[-0.02em]", left >= 86_400_000 ? "text-[22px]" : "text-[26px]")}>
          {now === null ? "--:--:--" : formatDuration(left)}
        </span>
        <span className="text-caption text-text-2">{left === 0 ? m.locked.holdEnded : (label ?? m.locked.leftToMeet)}</span>
      </div>
    </div>
  );
}
