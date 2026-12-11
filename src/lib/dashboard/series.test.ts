import { describe, expect, it } from "vitest";
import { buildSeries, percentChange, type MoneyEvent } from "./series";

// 12 Dec 2026 15:30 in Lagos (UTC+1) = 14:30 UTC
const NOW = Date.UTC(2026, 11, 12, 14, 30);
const DAY = 86_400_000;

describe("buildSeries", () => {
  it("buckets 7 Lagos days ending today and sums by kind", () => {
    const events: MoneyEvent[] = [
      { at: NOW - 1000, amountNaira: 25_000, kind: "released" },
      { at: NOW - 1000, amountNaira: 40_000, kind: "locked" },
      // 00:30 Lagos on 12 Dec is still "today" even though it's 11 Dec 23:30 UTC.
      { at: Date.UTC(2026, 11, 11, 23, 30), amountNaira: 5_000, kind: "released" },
      { at: NOW - 6 * DAY, amountNaira: 10_000, kind: "released" },
      { at: NOW - 8 * DAY, amountNaira: 99_000, kind: "released" }, // previous window
      { at: NOW - 20 * DAY, amountNaira: 1, kind: "locked" }, // trading since before the previous window
    ];
    const s = buildSeries(events, "7d", NOW);
    expect(s.buckets).toHaveLength(7);
    expect(s.buckets.at(-1)!.label).toBe("12 Dec");
    expect(s.buckets.at(-1)!.released).toBe(30_000);
    expect(s.buckets.at(-1)!.locked).toBe(40_000);
    expect(s.buckets[0].released).toBe(10_000);
    expect(s.total).toBe(40_000);
    expect(s.previousTotal).toBe(99_000);
  });

  it("has no comparison when trading started inside the window", () => {
    const s = buildSeries([{ at: NOW - DAY, amountNaira: 1, kind: "released" }], "30d", NOW);
    expect(s.previousTotal).toBeNull();
    expect(s.buckets).toHaveLength(30);
  });

  it("has no comparison when the previous window is only partly covered", () => {
    // 40 days of history can't be compared fairly with a previous 30-day window that started 60 days ago.
    const s = buildSeries([{ at: NOW - 40 * DAY, amountNaira: 5, kind: "released" }], "30d", NOW);
    expect(s.previousTotal).toBeNull();
  });

  it("uses 24 hourly buckets for 1d and 16 months for 16m", () => {
    expect(buildSeries([], "1d", NOW).buckets).toHaveLength(24);
    const m = buildSeries([], "16m", NOW);
    expect(m.buckets).toHaveLength(16);
    expect(m.buckets.at(-1)!.label).toBe("Dec");
  });

  it("spans Max from the first month with activity", () => {
    const s = buildSeries([{ at: Date.UTC(2026, 2, 3), amountNaira: 7, kind: "released" }], "max", NOW);
    expect(s.buckets[0].label).toBe("Mar");
    expect(s.buckets).toHaveLength(10);
    expect(s.total).toBe(7);
  });
});

describe("percentChange", () => {
  it("returns null without a base", () => {
    expect(percentChange(5, 0)).toBeNull();
    expect(percentChange(5, null)).toBeNull();
    expect(percentChange(150, 100)).toBe(50);
  });
});
