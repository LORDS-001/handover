import { describe, expect, it } from "vitest";
import { isDemoEmail, isDemoSeller } from "./demo";
import { formatAgo } from "./time";

describe("demo shop", () => {
  it("recognises the seeded demo sellers and their made-up addresses", () => {
    expect(isDemoSeller("SL-DEMO0001")).toBe(true);
    expect(isDemoSeller("SL-8F2K1Q")).toBe(false);
    expect(isDemoEmail("tola@demo.handover")).toBe(true);
    expect(isDemoEmail(" Tola@Demo.Handover ")).toBe(true);
    expect(isDemoEmail("tola@demo.handover.example.com")).toBe(false);
    expect(isDemoEmail("someone@gmail.com")).toBe(false);
  });
});

describe("formatAgo", () => {
  it("says how long ago in one unit", () => {
    expect(formatAgo(10_000)).toBe("just now");
    expect(formatAgo(5 * 60_000)).toBe("5 min ago");
    expect(formatAgo(3 * 3_600_000 + 59 * 60_000)).toBe("3 h ago");
    expect(formatAgo(26 * 3_600_000)).toBe("1 day ago");
    expect(formatAgo(3 * 86_400_000)).toBe("3 days ago");
    expect(formatAgo(-5_000)).toBe("just now");
  });
});
