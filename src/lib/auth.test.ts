import { beforeEach, describe, expect, it } from "vitest";
import { AuthService, LINK_TTL_MS, SESSION_TTL_MS, sha256 } from "./auth";
import { openDatabase, type DB } from "./db";

let db: DB;
let clock: number;
let auth: AuthService;

beforeEach(() => {
  db = openDatabase(":memory:");
  clock = 10_000_000;
  auth = new AuthService(db, () => clock);
});

const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as { code?: string }).code;
  }
  return "no error";
};

describe("AuthService", () => {
  it("signs in with a link once, and stores only hashes", () => {
    const { token, email } = auth.requestLink({ email: "  Ada@Example.COM ", name: "Ada", client: "1.2.3.4" });
    expect(email).toBe("ada@example.com");
    expect(db.prepare("SELECT 1 FROM login_tokens WHERE token_hash = ?").get(token)).toBeUndefined();
    expect(db.prepare("SELECT 1 FROM login_tokens WHERE token_hash = ?").get(sha256(token))).toBeTruthy();

    const s = auth.consumeLink(token);
    expect(s).toMatchObject({ email: "ada@example.com", name: "Ada", hasShop: false });
    expect(auth.sessionEmail(s.sessionId)).toBe("ada@example.com");
    expect(code(() => auth.consumeLink(token))).toBe("invalid_link");
  });

  it("rejects expired links and expired sessions", () => {
    const { token } = auth.requestLink({ email: "a@b.co", client: "c" });
    clock += LINK_TTL_MS + 1;
    expect(code(() => auth.consumeLink(token))).toBe("invalid_link");

    const id = auth.startSession("a@b.co");
    clock += SESSION_TTL_MS + 1;
    expect(auth.sessionEmail(id)).toBeNull();
  });

  it("ends sessions and ignores unknown ones", () => {
    const id = auth.startSession("a@b.co");
    auth.endSession(id);
    expect(auth.sessionEmail(id)).toBeNull();
    expect(auth.sessionEmail("nope")).toBeNull();
    expect(auth.sessionEmail(undefined)).toBeNull();
  });

  it("validates email and rate-limits per email and per client", () => {
    expect(code(() => auth.requestLink({ email: "not-an-email", client: "c" }))).toBe("invalid_email");
    for (let i = 0; i < 5; i++) auth.requestLink({ email: "a@b.co", client: `c${i}` });
    expect(code(() => auth.requestLink({ email: "a@b.co", client: "fresh" }))).toBe("rate_limited");
    clock += 3_600_001;
    expect(code(() => auth.requestLink({ email: "a@b.co", client: "fresh" }))).toBe("no error");

    for (let i = 0; i < 20; i++) auth.requestLink({ email: `u${i}@b.co`, client: "same" });
    expect(code(() => auth.requestLink({ email: "new@b.co", client: "same" }))).toBe("rate_limited");
  });

  it("opens one shop per email with a free, valid link", () => {
    const { token } = auth.requestLink({ email: "kemi@b.co", name: "Kemi", client: "c" });
    auth.consumeLink(token);
    expect(auth.signupName("kemi@b.co")).toBe("Kemi");

    expect(code(() => auth.createShop({ email: "kemi@b.co", shopName: "Glow", slug: "dashboard", category: "beauty" }))).toBe("invalid_slug");
    expect(code(() => auth.createShop({ email: "kemi@b.co", shopName: "Glow", slug: "Bad Slug", category: "beauty" }))).toBe("invalid_slug");
    expect(code(() => auth.createShop({ email: "kemi@b.co", shopName: "Glow", slug: "glow", category: "cars" }))).toBe("invalid_shop");

    const shop = auth.createShop({ email: "kemi@b.co", shopName: "Glow by Kemi", slug: "glow", category: "beauty", ownerName: "Kemi" });
    expect(shop).toMatchObject({ shop_slug: "glow", display_name: "Glow by Kemi" });
    expect(auth.slugAvailable("glow")).toBe(false);
    expect(code(() => auth.createShop({ email: "kemi@b.co", shopName: "Again", slug: "glow-2", category: "beauty" }))).toBe("has_shop");
    expect(code(() => auth.createShop({ email: "other@b.co", shopName: "Copy", slug: "glow", category: "beauty" }))).toBe("slug_taken");

    const again = auth.requestLink({ email: "KEMI@b.co", client: "c" });
    expect(auth.consumeLink(again.token).hasShop).toBe(true);
  });
});
