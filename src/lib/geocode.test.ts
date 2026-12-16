import { describe, expect, it } from "vitest";
import { coordsText, shortAddress, validCoords } from "./geocode";

describe("shortAddress", () => {
  const yaba = {
    house_number: "12",
    road: "Herbert Macaulay Way",
    suburb: "Yaba",
    city: "Lagos Mainland",
    state: "Lagos State",
    country: "Nigeria",
  };

  it("gives a street address a buyer can find", () => {
    expect(shortAddress(yaba, "street")).toBe("12 Herbert Macaulay Way, Yaba, Lagos Mainland, Lagos");
  });

  it("gives just the area and city for where a shop is based", () => {
    expect(shortAddress(yaba, "area")).toBe("Yaba, Lagos Mainland");
  });

  it("starts with the named place when there is one, and skips repeats", () => {
    expect(
      shortAddress({ shop: "Computer Village", road: "Otigba Street", suburb: "Ikeja", city: "Ikeja", state: "Lagos" }, "street"),
    ).toBe("Computer Village, Otigba Street, Ikeja, Lagos");
  });

  it("falls back to the town, then the country", () => {
    expect(shortAddress({ town: "Ilorin", state: "Kwara State" }, "area")).toBe("Ilorin, Kwara");
    expect(shortAddress({ country: "Kenya" }, "street")).toBe("Kenya");
    expect(shortAddress({}, "street")).toBeNull();
  });

  it("stays within the field's limit", () => {
    const long = "x".repeat(70);
    const out = shortAddress({ road: long, suburb: `${long}a`, city: `${long}b`, state: "Lagos" }, "street")!;
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.startsWith(long)).toBe(true);
  });
});

describe("coordinates", () => {
  it("formats and checks them", () => {
    expect(coordsText(6.5095123, 3.3711987)).toBe("6.50951, 3.37120");
    expect(validCoords(6.5, 3.37)).toBe(true);
    expect(validCoords(91, 0)).toBe(false);
    expect(validCoords(Number.NaN, 0)).toBe(false);
  });
});
