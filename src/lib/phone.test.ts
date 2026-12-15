import { describe, expect, it } from "vitest";
import { contactKind, formatPhone, normalisePhone, whatsappUrl } from "./phone";

describe("phone numbers", () => {
  it("turns Nigerian local numbers into international digits", () => {
    expect(normalisePhone("0803 123 4567")).toBe("2348031234567");
    expect(normalisePhone("+234 803-123-4567")).toBe("2348031234567");
    expect(normalisePhone("00447700900123")).toBe("447700900123");
    expect(normalisePhone("12345")).toBeNull();
    expect(normalisePhone("call me")).toBeNull();
  });

  it("formats and links", () => {
    expect(formatPhone("2348031234567")).toBe("+234 803 123 4567");
    expect(whatsappUrl("2348031234567", "Hi there")).toBe("https://wa.me/2348031234567?text=Hi%20there");
  });

  it("tells a phone from an email in the checkout contact", () => {
    expect(contactKind("ada@example.com")).toEqual({ kind: "email", email: "ada@example.com" });
    expect(contactKind("08031234567")).toEqual({ kind: "phone", phone: "2348031234567" });
    expect(contactKind("@ada on IG")).toEqual({ kind: "other" });
  });
});
