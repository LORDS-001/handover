/**
 * Time bucketing for the sales chart. Pure, so it's unit-tested without a DB.
 * Lagos is UTC+1 all year (no DST), so a fixed offset is exact.
 */

export const RANGES = ["1d", "7d", "30d", "16m", "max"] as const;
export type RangeKey = (typeof RANGES)[number];

export const RANGE_LABEL: Record<RangeKey, string> = {
  "1d": "1d",
  "7d": "7d",
  "30d": "30d",
  "16m": "16m",
  max: "Max",
};

const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export interface MoneyEvent {
  /** When the money was released (completed_at) or locked (locked_at). */
  at: number;
  amountNaira: number;
  kind: "released" | "locked";
}

export interface Bucket {
  /** Start of the bucket, Unix ms. */
  start: number;
  /** Short axis label, e.g. "14:00", "12 Dec", "Aug". */
  label: string;
  /** Long label for the tooltip and table, e.g. "Fri 12 Dec 2026". */
  title: string;
  released: number;
  locked: number;
  releasedCount: number;
  lockedCount: number;
}

export interface RangeSeries {
  range: RangeKey;
  buckets: Bucket[];
  /** Naira released in the range (the hero number). */
  total: number;
  /** Naira released in the previous range of equal length; null when there's nothing to compare to. */
  previousTotal: number | null;
}

/** Wall-clock parts in Lagos time, read from a UTC Date shifted by the offset. */
const lagos = (ms: number) => new Date(ms + LAGOS_OFFSET_MS);
/** Convert a Lagos wall-clock Date (built with Date.UTC) back to a real instant. */
const fromLagos = (wallMs: number) => wallMs - LAGOS_OFFSET_MS;

function startOfLagosHour(ms: number) {
  const d = lagos(ms);
  return fromLagos(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours()));
}
function startOfLagosDay(ms: number) {
  const d = lagos(ms);
  return fromLagos(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}
function startOfLagosMonth(ms: number) {
  const d = lagos(ms);
  return fromLagos(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}
function addLagosMonths(ms: number, n: number) {
  const d = lagos(ms);
  return fromLagos(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
}

const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", ...opts });
const HOUR_FMT = fmt({ hour: "2-digit", minute: "2-digit", hour12: false });
const DAY_FMT = fmt({ day: "numeric", month: "short" });
const DAY_TITLE_FMT = fmt({ weekday: "short", day: "numeric", month: "short", year: "numeric" });
// en-US for the axis: en-GB abbreviates September as "Sept", which breaks the 3-letter rhythm.
const MONTH_FMT = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Lagos", month: "short" });
const MONTH_TITLE_FMT = fmt({ month: "long", year: "numeric" });

function emptyBuckets(range: RangeKey, now: number, firstEventAt: number | null): Bucket[] {
  const make = (start: number, label: string, title: string): Bucket => ({
    start,
    label,
    title,
    released: 0,
    locked: 0,
    releasedCount: 0,
    lockedCount: 0,
  });

  if (range === "1d") {
    const last = startOfLagosHour(now);
    return Array.from({ length: 24 }, (_, i) => {
      const s = last - (23 - i) * HOUR;
      return make(s, HOUR_FMT.format(s), `${DAY_TITLE_FMT.format(s)}, ${HOUR_FMT.format(s)}`);
    });
  }
  if (range === "7d" || range === "30d") {
    const n = range === "7d" ? 7 : 30;
    const last = startOfLagosDay(now);
    return Array.from({ length: n }, (_, i) => {
      const s = last - (n - 1 - i) * DAY;
      return make(s, DAY_FMT.format(s), DAY_TITLE_FMT.format(s));
    });
  }
  const lastMonth = startOfLagosMonth(now);
  let n = 16;
  if (range === "max") {
    const first = startOfLagosMonth(firstEventAt ?? now);
    const fd = lagos(first);
    const ld = lagos(lastMonth);
    n = Math.max(2, (ld.getUTCFullYear() - fd.getUTCFullYear()) * 12 + (ld.getUTCMonth() - fd.getUTCMonth()) + 1);
  }
  return Array.from({ length: n }, (_, i) => {
    const s = addLagosMonths(lastMonth, -(n - 1 - i));
    return make(s, MONTH_FMT.format(s), MONTH_TITLE_FMT.format(s));
  });
}

function bucketEnd(buckets: Bucket[], i: number, range: RangeKey, now: number) {
  if (i < buckets.length - 1) return buckets[i + 1].start;
  if (range === "1d") return buckets[i].start + HOUR;
  if (range === "7d" || range === "30d") return buckets[i].start + DAY;
  return Math.max(now + 1, addLagosMonths(buckets[i].start, 1));
}

export function buildSeries(events: MoneyEvent[], range: RangeKey, now: number): RangeSeries {
  const firstEventAt = events.length ? Math.min(...events.map((e) => e.at)) : null;
  const buckets = emptyBuckets(range, now, firstEventAt);
  const from = buckets[0].start;
  const to = bucketEnd(buckets, buckets.length - 1, range, now);

  for (const e of events) {
    if (e.at < from || e.at >= to) continue;
    // Buckets are sorted; find the last one starting at or before the event.
    let i = buckets.length - 1;
    while (i > 0 && buckets[i].start > e.at) i--;
    const b = buckets[i];
    if (e.kind === "released") {
      b.released += e.amountNaira;
      b.releasedCount++;
    } else {
      b.locked += e.amountNaira;
      b.lockedCount++;
    }
  }

  const total = buckets.reduce((s, b) => s + b.released, 0);
  let previousTotal: number | null = null;
  if (range !== "max") {
    const span = to - from;
    const prev = events.filter((e) => e.kind === "released" && e.at >= from - span && e.at < from);
    // Only compare when the seller was trading for the whole previous window; a part-window
    // comparison (e.g. one month of history vs 16) produces meaningless +10,000% deltas.
    if (firstEventAt !== null && firstEventAt <= from - span) previousTotal = prev.reduce((s, e) => s + e.amountNaira, 0);
  }
  return { range, buckets, total, previousTotal };
}

/** Percent change, or null when the base is zero or missing. */
export function percentChange(current: number, previous: number | null): number | null {
  if (previous === null || previous === 0) return null;
  return ((current - previous) / previous) * 100;
}
