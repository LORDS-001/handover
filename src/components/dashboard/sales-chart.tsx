"use client";

import { ChevronDown, Table2, TrendingUp } from "lucide-react";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DeltaChip } from "@/components/ui/chips";
import { cn } from "@/lib/cn";
import { percentChange, RANGE_LABEL, RANGES, type RangeKey, type RangeSeries } from "@/lib/dashboard/series";
import { formatNaira } from "@/lib/money";

type Metric = "amount" | "count";

const SERIES = [
  { key: "released", name: "Released", color: "var(--chart-1)" },
  { key: "locked", name: "Locked", color: "var(--chart-2)" },
] as const;

const compactNaira = (v: number) =>
  v >= 1_000_000 ? `₦${(v / 1_000_000).toFixed(v % 1_000_000 ? 1 : 0)}m` : v >= 1000 ? `₦${Math.round(v / 1000)}k` : `₦${v}`;

const RANGE_PHRASE: Record<RangeKey, string> = {
  "1d": "in the last 24 hours",
  "7d": "in the last 7 days",
  "30d": "in the last 30 days",
  "16m": "in the last 16 months",
  max: "since you started",
};

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(reducedMotionQuery);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(reducedMotionQuery).matches,
    () => true,
  );
}

/** Count up once on first load (design.md §9), skipped for reduced motion. */
function useCountUp(target: number, reduced: boolean) {
  const [shown, setShown] = useState<number | null>(null);
  const [played, setPlayed] = useState(false);
  useEffect(() => {
    if (played || reduced) return;
    let raf = 0;
    const startedAt = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - startedAt) / 600);
      setShown(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
      else setPlayed(true);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, played, reduced]);
  return played || reduced || shown === null ? target : shown;
}

interface Row {
  label: string;
  title: string;
  released: number;
  locked: number;
}

function ChartTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean;
  payload?: { payload: Row }[];
  metric: Metric;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="min-w-44 rounded-control border border-transparent bg-tooltip px-3.5 py-3 text-white shadow-3 dark:border-border">
      <p className="mb-2 text-caption font-medium text-white/70">{row.title}</p>
      <ul className="flex flex-col gap-1.5">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-2.5">
            <span className="h-3.5 w-[3px] rounded-full" style={{ background: s.color }} aria-hidden />
            <span className="num text-body font-bold">
              {metric === "amount" ? formatNaira(row[s.key]) : row[s.key]}
            </span>
            <span className="text-caption text-white/60">{s.name.toLowerCase()}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SalesChart({ series }: { series: Record<RangeKey, RangeSeries> }) {
  const [range, setRange] = useState<RangeKey>("30d");
  const [metric, setMetric] = useState<Metric>("amount");
  const [asTable, setAsTable] = useState(false);
  const reduced = usePrefersReducedMotion();
  const gradientId = useId().replace(/:/g, "");
  const titleId = useId();

  const s = series[range];
  const rows: Row[] = s.buckets.map((b) => ({
    label: b.label,
    title: b.title,
    released: metric === "amount" ? b.released : b.releasedCount,
    locked: metric === "amount" ? b.locked : b.lockedCount,
  }));

  const releasedCount = s.buckets.reduce((n, b) => n + b.releasedCount, 0);
  const heroTarget = metric === "amount" ? s.total : releasedCount;
  const hero = useCountUp(heroTarget, reduced);
  const delta = metric === "amount" ? percentChange(s.total, s.previousTotal) : null;
  const empty = s.buckets.every((b) => b.released === 0 && b.locked === 0);
  const lastIndex = rows.length - 1;
  // The two end labels sit one above the other, so they never overlap when the lines meet.
  const releasedOnTop = (rows[lastIndex]?.released ?? 0) >= (rows[lastIndex]?.locked ?? 0);

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={titleId} className="text-h2 font-bold">
            Your sales
          </h2>
          <p className="text-small text-text-2">Money released to you after handover</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAsTable((t) => !t)}
            aria-pressed={asTable}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-caption font-medium transition-colors",
              asTable ? "bg-ink text-on-ink" : "bg-surface text-text-2 hover:text-text",
            )}
          >
            <Table2 size={15} strokeWidth={1.75} aria-hidden />
            Table
          </button>
          <label className="relative">
            <span className="sr-only">Metric</span>
            <select
              value={metric}
              onChange={(e) => setMetric(e.target.value as Metric)}
              className="h-9 appearance-none rounded-full border border-border bg-surface pl-3.5 pr-8 text-caption font-medium text-text"
            >
              <option value="amount">Total value</option>
              <option value="count">Orders</option>
            </select>
            <ChevronDown
              size={14}
              strokeWidth={2}
              aria-hidden
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-2"
            />
          </label>
        </div>
      </header>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(220px,280px)_1fr]">
        <div className="flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-2">
            <span className="num text-[36px] font-bold leading-[42px] tracking-[-0.025em] sm:text-display" aria-live="polite">
              {metric === "amount" ? formatNaira(hero) : hero.toLocaleString("en-NG")}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {delta !== null && <DeltaChip value={delta} />}
              <span className="text-small text-text-2">
                {metric === "amount" ? "released" : "orders completed"} {RANGE_PHRASE[range]}
                {delta !== null && " vs the period before"}
              </span>
            </div>
          </div>

          <div role="radiogroup" aria-label="Time range" className="flex w-fit flex-wrap gap-1 rounded-full bg-surface-2 p-1">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={range === r}
                onClick={() => setRange(r)}
                className={cn(
                  "h-8 min-w-11 rounded-full px-3 text-caption font-medium transition-colors duration-[120ms] ease-calm",
                  range === r ? "bg-ink text-on-ink" : "text-text-2 hover:text-text",
                )}
              >
                {RANGE_LABEL[r]}
              </button>
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <ul className="mb-2 flex items-center justify-end gap-4" aria-label="Legend">
            {SERIES.map((s) => (
              <li key={s.key} className="flex items-center gap-2 text-caption text-text-2">
                <span className="h-[2px] w-4 rounded-full" style={{ background: s.color }} aria-hidden />
                {s.name}
              </li>
            ))}
          </ul>

          {asTable ? (
            <div className="max-h-[260px] overflow-auto rounded-stat border border-border">
              <table className="w-full text-small">
                <caption className="sr-only">
                  Released and locked {metric === "amount" ? "value" : "orders"} {RANGE_PHRASE[range]}
                </caption>
                <thead className="sticky top-0 bg-surface-2 text-caption text-text-3">
                  <tr>
                    <th scope="col" className="px-3 py-2 text-left font-medium">Period</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Released</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Locked</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.title} className="border-t border-border">
                      <th scope="row" className="px-3 py-2 text-left font-normal text-text-2">{r.title}</th>
                      <td className="num px-3 py-2 text-right">{metric === "amount" ? formatNaira(r.released) : r.released}</td>
                      <td className="num px-3 py-2 text-right">{metric === "amount" ? formatNaira(r.locked) : r.locked}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="relative h-[200px] md:h-[260px]">
              {empty && (
                <div className="absolute inset-0 z-10 grid place-items-center">
                  <p className="flex items-center gap-2 rounded-full bg-surface-2 px-3.5 py-2 text-small text-text-2">
                    <TrendingUp size={16} strokeWidth={1.75} aria-hidden />
                    No sales {RANGE_PHRASE[range]} yet
                  </p>
                </div>
              )}
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={rows}
                  margin={{ top: 12, right: 64, bottom: 0, left: 0 }}
                  accessibilityLayer
                  aria-label={`Released and locked ${metric === "amount" ? "value" : "orders"} ${RANGE_PHRASE[range]}. Use the Table button for exact values.`}
                >
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.12} />
                      <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical horizontal={false} stroke="var(--border)" strokeDasharray="4 6" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                    minTickGap={24}
                    tick={{ fill: "var(--text-3)", fontSize: 12 }}
                    dy={8}
                  />
                  <YAxis
                    width={metric === "amount" ? 52 : 32}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    tickCount={4}
                    // With no sales the scale is made up (₦0–₦3), so leave it blank under the empty note.
                    tick={empty ? false : { fill: "var(--text-3)", fontSize: 12 }}
                    tickFormatter={(v: number) => (metric === "amount" ? compactNaira(v) : String(v))}
                  />
                  <Tooltip
                    cursor={{ stroke: "var(--text-3)", strokeWidth: 1 }}
                    content={<ChartTooltip metric={metric} />}
                    animationDuration={150}
                    animationEasing="ease-out"
                  />
                  <Area
                    type="monotone"
                    dataKey="released"
                    name="Released"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    fill={`url(#${gradientId})`}
                    fillOpacity={1}
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--surface)", fill: "var(--chart-1)" }}
                    isAnimationActive={!reduced}
                    animationDuration={600}
                  >
                    <LabelList
                      dataKey="released"
                      content={(p) =>
                        p.index === lastIndex && !empty ? (
                          <text x={Number(p.x) + 10} y={Number(p.y)} dy={releasedOnTop ? -4 : 12} fill="var(--text-2)" fontSize={12} fontWeight={500} className="chart-end-label">
                            Released
                          </text>
                        ) : null
                      }
                    />
                  </Area>
                  <Line
                    type="monotone"
                    dataKey="locked"
                    name="Locked"
                    stroke="var(--chart-2)"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--surface)", fill: "var(--chart-2)" }}
                    isAnimationActive={!reduced}
                    animationDuration={600}
                  >
                    <LabelList
                      dataKey="locked"
                      content={(p) =>
                        p.index === lastIndex && !empty ? (
                          <text x={Number(p.x) + 10} y={Number(p.y)} dy={releasedOnTop ? 12 : -4} fill="var(--text-2)" fontSize={12} fontWeight={500} className="chart-end-label">
                            Locked
                          </text>
                        ) : null
                      }
                    />
                  </Line>
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
