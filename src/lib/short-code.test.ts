import { describe, expect, it } from "vitest";
import { generatePreimage } from "./secret";
import { generateShortCode, isSealedCode, openSecret, parseShortCode, sealSecret } from "./short-code";

describe("short code", () => {
  it("is 10 Crockford characters shown as two groups of 5", () => {
    const code = generateShortCode();
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/);
    expect(parseShortCode(code)).toBe(code.replace("-", ""));
  });

  it("forgives case, spaces and look-alike letters", () => {
    expect(parseShortCode("k7q2m 9xh4p")).toBe("K7Q2M9XH4P");
    expect(parseShortCode("IOL0A-BCDEF")).toBe("1010ABCDEF");
    expect(parseShortCode("K7Q2M-9XH4")).toBeNull();
    expect(parseShortCode("K7Q2M-9XH4U")).toBeNull();
  });

  it("seals the secret so only the same code and order open it", async () => {
    const secret = generatePreimage();
    const code = generateShortCode();
    const box = await sealSecret(secret, code, "HO-AAAAAAAA");
    expect(isSealedCode(box)).toBe(true);
    expect(JSON.stringify(box)).not.toContain(secret.slice(2));
    expect(await openSecret(box, code.toLowerCase(), "HO-AAAAAAAA")).toBe(secret);
    expect(await openSecret(box, generateShortCode(), "HO-AAAAAAAA")).toBeNull();
    expect(await openSecret(box, code, "HO-BBBBBBBB")).toBeNull();
  });
});
