import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { beforeEach, describe, expect, it } from "vitest";
import { openDatabase, type DB } from "./db";
import { ListingService, type ListingInput } from "./listings";
import { processImage, UploadStore } from "./uploads";

let db: DB;
let store: UploadStore;
let svc: ListingService;
let dir: string;

beforeEach(() => {
  db = openDatabase(":memory:");
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "ho-uploads-"));
  store = new UploadStore(db, dir);
  svc = new ListingService(db, { nairaPerUnit: 1600, decimals: 8 }, (u, s) => store.ownedBy(u, s));
  for (const id of ["SL-A", "SL-B"]) {
    db.prepare("INSERT INTO sellers (id, email, handle, shop_slug, display_name, created_at) VALUES (?, ?, ?, ?, 'Shop', 0)").run(
      id,
      `${id}@x.co`,
      id.toLowerCase(),
      id.toLowerCase(),
    );
  }
});

const png = () => sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#c33" } }).png().toBuffer();
const base: ListingInput = { title: "Denim jacket", description: "Size M", category: "fashion", priceNaira: 16000, stock: 2, status: "active", images: [], address: "Shop 4, Yaba Market, Lagos" };
const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as { code?: string }).code;
  }
  return "ok";
};

describe("photos", () => {
  it("re-encodes to WebP, caps the size and drops metadata", async () => {
    const withGps = await sharp(await png()).jpeg().withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "6/1 27/1 0/1" } }).toBuffer();
    expect((await sharp(withGps).metadata()).exif).toBeTruthy();
    const out = await processImage(withGps, "product");
    const meta = await sharp(out).metadata();
    expect(meta.format).toBe("webp");
    expect(Math.max(meta.width!, meta.height!)).toBe(1600);
    expect(meta.exif).toBeUndefined();
    expect((await sharp(await processImage(await png(), "avatar")).metadata()).width).toBe(400);
  });

  it("refuses files that aren't images", async () => {
    await expect(processImage(Buffer.from("<svg onload=alert(1)>"), "product")).rejects.toThrow(/photo/);
    await expect(processImage(Buffer.from("hello"), "product")).rejects.toThrow(/photo/);
  });

  it("stores files under random names, owned by the uploader", async () => {
    const { url, name } = await store.save("SL-A", "product", await png());
    expect(url).toMatch(/^\/uploads\/[a-f0-9]{32}\.webp$/);
    expect(store.read(name)?.length).toBeGreaterThan(0);
    expect(store.read("../secret.webp")).toBeNull();
    expect(store.ownedBy(url, "SL-A")).toBe(true);
    expect(store.ownedBy(url, "SL-B")).toBe(false);
  });
});

describe("ListingService", () => {
  it("creates, edits and archives a seller's own product", async () => {
    const { url } = await store.save("SL-A", "product", await png());
    const id = svc.create("SL-A", { ...base, images: [url] });
    const row = db.prepare("SELECT * FROM products WHERE id = ?").get(id) as Record<string, unknown>;
    expect(row).toMatchObject({ seller_id: "SL-A", title: "Denim jacket", price_naira: 16000, price_rusd: "1000000000", status: "active" });
    expect(db.prepare("SELECT url FROM product_images WHERE product_id = ?").all(id)).toEqual([{ url }]);

    svc.update("SL-A", id, { ...base, title: "  Denim   jacket, size L ", priceNaira: 32000, images: [url] });
    expect(db.prepare("SELECT title, price_rusd FROM products WHERE id = ?").get(id)).toEqual({ title: "Denim jacket, size L", price_rusd: "2000000000" });

    expect(code(() => svc.update("SL-B", id, { ...base, images: [url] }))).toBe("not_found");
    expect(code(() => svc.archive("SL-B", id))).toBe("not_found");
    svc.archive("SL-A", id);
    expect((db.prepare("SELECT status FROM products WHERE id = ?").get(id) as { status: string }).status).toBe("archived");
    expect(code(() => svc.update("SL-A", id, { ...base, images: [url] }))).toBe("not_found");
  });

  it("only accepts the seller's own photos, and needs one to publish", async () => {
    const theirs = await store.save("SL-B", "product", await png());
    expect(code(() => svc.create("SL-A", { ...base, images: [theirs.url] }))).toBe("invalid_photo");
    expect(code(() => svc.create("SL-A", { ...base, images: ["https://evil.example/x.png"] }))).toBe("invalid_photo");
    expect(code(() => svc.create("SL-A", { ...base, images: [] }))).toBe("invalid_listing");
    expect(code(() => svc.create("SL-A", { ...base, status: "draft", images: [] }))).toBe("ok");
  });

  it("validates the essentials", () => {
    const draft = { ...base, status: "draft" as const };
    expect(code(() => svc.create("SL-A", { ...draft, title: "ab" }))).toBe("invalid_listing");
    expect(code(() => svc.create("SL-A", { ...draft, priceNaira: 50 }))).toBe("invalid_listing");
    expect(code(() => svc.create("SL-A", { ...draft, stock: -1 }))).toBe("invalid_listing");
    expect(code(() => svc.create("SL-A", { ...draft, category: "cars" }))).toBe("invalid_listing");
  });

  it("publishes a quick sale link without a photo, kept off the shop", () => {
    const id = svc.create("SL-A", { ...base, images: [], unlisted: true });
    expect(db.prepare("SELECT status, unlisted FROM products WHERE id = ?").get(id)).toEqual({ status: "active", unlisted: 1 });
    expect(code(() => svc.update("SL-A", id, { ...base, images: [], unlisted: false }))).toBe("invalid_listing");
  });

  it("needs a handover address to publish, and keeps it tidy", async () => {
    const { url } = await store.save("SL-A", "product", await png());
    expect(code(() => svc.create("SL-A", { ...base, images: [url], address: "  " }))).toBe("invalid_listing");
    expect(code(() => svc.create("SL-A", { ...base, images: [url], address: "x".repeat(161) }))).toBe("invalid_listing");
    const draft = svc.create("SL-A", { ...base, status: "draft", images: [url], address: "" });
    expect(db.prepare("SELECT handover_address FROM products WHERE id = ?").get(draft)).toEqual({ handover_address: null });
    expect(code(() => svc.update("SL-A", draft, { ...base, images: [url], address: "" }))).toBe("invalid_listing");
    svc.update("SL-A", draft, { ...base, images: [url], address: " Shop 4,   Yaba Market,\nLagos " });
    expect(db.prepare("SELECT handover_address FROM products WHERE id = ?").get(draft)).toEqual({ handover_address: "Shop 4, Yaba Market, Lagos" });
  });

  it("updates the shop profile with the seller's own photo", async () => {
    const mine = await store.save("SL-A", "avatar", await png());
    const theirs = await store.save("SL-B", "avatar", await png());
    svc.updateProfile("SL-A", { name: " Ada's  Closet ", bio: "Thrift", location: "Yaba", avatarUrl: mine.url });
    expect(db.prepare("SELECT display_name, bio, location, avatar_url FROM sellers WHERE id = 'SL-A'").get()).toEqual({
      display_name: "Ada's Closet",
      bio: "Thrift",
      location: "Yaba",
      avatar_url: mine.url,
    });
    expect(code(() => svc.updateProfile("SL-A", { name: "X", bio: "", location: "", avatarUrl: null }))).toBe("invalid_profile");
    expect(code(() => svc.updateProfile("SL-A", { name: "Ada", bio: "", location: "", avatarUrl: theirs.url }))).toBe("invalid_photo");
  });

  it("sets, keeps and clears the shop cover, only with the seller's own upload", async () => {
    const mine = await store.save("SL-A", "cover", await png());
    const theirs = await store.save("SL-B", "cover", await png());
    const cover = () => (db.prepare("SELECT cover_url FROM sellers WHERE id = 'SL-A'").get() as { cover_url: string | null }).cover_url;
    const base = { name: "Ada", bio: "", location: "", avatarUrl: null };
    svc.updateProfile("SL-A", { ...base, coverUrl: mine.url });
    expect(cover()).toBe(mine.url);
    svc.updateProfile("SL-A", base); // left out: unchanged
    expect(cover()).toBe(mine.url);
    expect(code(() => svc.updateProfile("SL-A", { ...base, coverUrl: theirs.url }))).toBe("invalid_photo");
    svc.updateProfile("SL-A", { ...base, coverUrl: null });
    expect(cover()).toBeNull();
  });
});
