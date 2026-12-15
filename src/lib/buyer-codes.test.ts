import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadCode, recentOrderFor, saveCode } from "./buyer-codes";

const CODE_A = `0x${"a".repeat(64)}` as const;
const CODE_B = `0x${"b".repeat(64)}` as const;
const HOUR = 3_600_000;

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("recentOrderFor", () => {
  it("finds the newest order this device started for a product", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000 * HOUR);
    saveCode("HO-AAAAAAAA", CODE_A, "PR-1");
    vi.setSystemTime(1_001 * HOUR);
    saveCode("HO-BBBBBBBB", CODE_B, "PR-1");
    saveCode("HO-CCCCCCCC", CODE_B, "PR-2");
    expect(recentOrderFor("PR-1", 1_002 * HOUR)).toBe("HO-BBBBBBBB");
    expect(recentOrderFor("PR-3", 1_002 * HOUR)).toBeNull();
  });

  it("forgets orders after two days", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000 * HOUR);
    saveCode("HO-AAAAAAAA", CODE_A, "PR-1");
    expect(recentOrderFor("PR-1", 1_047 * HOUR)).toBe("HO-AAAAAAAA");
    expect(recentOrderFor("PR-1", 1_049 * HOUR)).toBeNull();
  });

  it("keeps the product when a code is restored without one", () => {
    saveCode("HO-AAAAAAAA", CODE_A, "PR-1");
    saveCode("HO-AAAAAAAA", CODE_A);
    expect(loadCode("HO-AAAAAAAA")).toBe(CODE_A);
    expect(recentOrderFor("PR-1")).toBe("HO-AAAAAAAA");
  });
});
