import { describe, expect, it } from "vitest";
import { fundingTxOf } from "../fiber/channels";
import type { Channel } from "../fiber/types";
import { fmt, matchLocale } from "./locales";
import { MESSAGES } from "./messages";

describe("matchLocale", () => {
  it("picks the best supported language from Accept-Language", () => {
    expect(matchLocale("fr-CA,fr;q=0.9,en;q=0.8")).toBe("fr");
    expect(matchLocale("de-DE,de;q=0.9,pt-BR;q=0.8")).toBe("pt");
    expect(matchLocale("en-NG,pcm;q=0.9")).toBe("en");
    expect(matchLocale("pcm,en;q=0.5")).toBe("pcm");
    expect(matchLocale("sw;q=0.2,id;q=0.7")).toBe("id");
    expect(matchLocale("ja,zh")).toBe("en");
    expect(matchLocale("es;q=0,fr")).toBe("fr");
    expect(matchLocale(null)).toBe("en");
  });
});

describe("fmt", () => {
  it("fills placeholders and leaves unknown ones", () => {
    expect(fmt("Pay {amount} to {name}", { amount: "₦5,000", name: "Tola" })).toBe("Pay ₦5,000 to Tola");
    expect(fmt("{n} days {missing}", { n: 3 })).toBe("3 days {missing}");
  });
});

describe("messages", () => {
  it("every language has every string, and keeps the same placeholders", () => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
    const walk = (a: Record<string, unknown>, b: Record<string, unknown>, path: string) => {
      for (const [key, value] of Object.entries(a)) {
        const other = b[key];
        if (typeof value === "string") {
          expect(typeof other, `${path}.${key}`).toBe("string");
          expect(placeholders(other as string), `${path}.${key}`).toBe(placeholders(value));
          expect((other as string).trim().length, `${path}.${key}`).toBeGreaterThan(0);
        } else walk(value as Record<string, unknown>, other as Record<string, unknown>, `${path}.${key}`);
      }
    };
    for (const [locale, messages] of Object.entries(MESSAGES)) walk(MESSAGES.en, messages, locale);
  });
});

describe("fundingTxOf", () => {
  const base = { channel_id: "0x1" } as unknown as Channel;
  it("reads the funding transaction in either shape fnn uses", () => {
    const tx = "0x" + "ab".repeat(32);
    expect(fundingTxOf({ ...base, channel_outpoint: tx + "00000000" })).toBe(tx);
    expect(fundingTxOf({ ...base, channel_outpoint: { tx_hash: tx.toUpperCase().replace("0X", "0x"), index: "0x0" } })).toBe(tx);
    expect(fundingTxOf(base)).toBeNull();
    expect(fundingTxOf({ ...base, channel_outpoint: "nope" })).toBeNull();
  });
});
