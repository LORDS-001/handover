import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import type { DB } from "./db";

/*
 * Seller photos. Every upload is decoded and re-encoded to WebP on the server:
 * that rejects anything that isn't really an image, caps the size, fixes phone
 * rotation, and drops metadata such as the GPS position a phone camera stores.
 */

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const FORMATS = new Set(["jpeg", "png", "webp", "gif", "heif", "avif", "tiff"]);
export const UPLOAD_NAME_RE = /^[a-f0-9]{32}\.webp$/;
export const UPLOAD_URL_RE = /^\/uploads\/([a-f0-9]{32}\.webp)$/;

export type UploadKind = "product" | "avatar" | "cover";

export class UploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadError";
  }
}

export async function processImage(input: Buffer, kind: UploadKind): Promise<Buffer> {
  if (input.length > MAX_UPLOAD_BYTES) throw new UploadError("Photos must be under 8 MB");
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(input, { limitInputPixels: 50_000_000 }).metadata();
  } catch {
    throw new UploadError("That file isn't a photo we can read. Try a JPG or PNG.");
  }
  if (!meta.format || !FORMATS.has(meta.format)) throw new UploadError("That file isn't a photo we can read. Try a JPG or PNG.");
  const img = sharp(input, { limitInputPixels: 50_000_000, animated: false }).rotate();
  const sized =
    kind === "avatar"
      ? img.resize({ width: 400, height: 400, fit: "cover" })
      : kind === "cover"
        ? // The shop banner: wide, cropped from the middle.
          img.resize({ width: 1600, height: 560, fit: "cover", position: "attention" })
        : img.resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true });
  return sized.webp({ quality: 82 }).toBuffer();
}

export class UploadStore {
  constructor(
    private readonly db: DB,
    private readonly dir: string,
    private readonly now: () => number = Date.now,
  ) {}

  async save(sellerId: string, kind: UploadKind, input: Buffer): Promise<{ url: string; name: string }> {
    const out = await processImage(input, kind);
    const name = `${randomBytes(16).toString("hex")}.webp`;
    fs.mkdirSync(this.dir, { recursive: true });
    fs.writeFileSync(path.join(this.dir, name), out, { flag: "wx" });
    this.db
      .prepare("INSERT INTO uploads (name, seller_id, kind, bytes, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(name, sellerId, kind, out.length, this.now());
    return { url: `/uploads/${name}`, name };
  }

  /** The file for GET /uploads/<name>, or null. */
  read(name: string): Buffer | null {
    if (!UPLOAD_NAME_RE.test(name)) return null;
    try {
      return fs.readFileSync(path.join(this.dir, name));
    } catch {
      return null;
    }
  }

  /** True if `url` is a photo this seller uploaded. */
  ownedBy(url: string, sellerId: string): boolean {
    const name = url.match(UPLOAD_URL_RE)?.[1];
    return !!name && !!this.db.prepare("SELECT 1 FROM uploads WHERE name = ? AND seller_id = ?").get(name, sellerId);
  }
}
