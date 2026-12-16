import { CATEGORIES } from "./catalog";
import type { DB } from "./db";
import { newProductId, shortId } from "./ids";
import { nairaToRusdUnits } from "./money";
import { normalisePhone } from "./phone";

/*
 * PRD S3 and S2 (settings): sellers manage their listings and shop profile.
 * Every write checks the product belongs to the signed-in seller, and every photo
 * is one that seller uploaded (or one already on that product).
 */

export const MAX_PHOTOS = 4;
export const MAX_ADDRESS = 160;

export type ListingErrorCode = "not_found" | "invalid_listing" | "invalid_photo" | "invalid_profile";

export class ListingError extends Error {
  constructor(
    public readonly code: ListingErrorCode,
    message: string,
    public readonly field?: string,
  ) {
    super(message);
    this.name = "ListingError";
  }
}

export interface ListingInput {
  title: string;
  description: string;
  category: string;
  priceNaira: number;
  stock: number;
  status: "draft" | "active";
  images: string[];
  /** Where the buyer collects the item or meets the seller. Required to publish. */
  address: string;
  /** A quick sale link: shared in one chat, kept off the shop page and Discover. A photo is optional. */
  unlisted?: boolean;
}

export interface ProfileInput {
  name: string;
  bio: string;
  location: string;
  avatarUrl: string | null;
  /** The shop page banner. Left out: unchanged. */
  coverUrl?: string | null;
  /** WhatsApp / phone for buyers. Empty clears it. */
  phone?: string;
}

export class ListingService {
  constructor(
    private readonly db: DB,
    private readonly pricing: { nairaPerUnit: number; decimals: number },
    /** True if the seller uploaded this photo (UploadStore.ownedBy). */
    private readonly ownsUpload: (url: string, sellerId: string) => boolean,
    private readonly now: () => number = Date.now,
  ) {}

  private product(sellerId: string, id: string) {
    const row = this.db.prepare("SELECT id, status FROM products WHERE id = ? AND seller_id = ?").get(id, sellerId) as
      | { id: string; status: string }
      | undefined;
    if (!row || row.status === "archived") throw new ListingError("not_found", "Product not found");
    return row;
  }

  private validate(sellerId: string, input: ListingInput, productId?: string): ListingInput {
    const title = input.title.trim().replace(/\s+/g, " ");
    if (title.length < 3 || title.length > 80) throw new ListingError("invalid_listing", "Add a short title buyers will recognise", "title");
    const description = input.description.trim().slice(0, 1000);
    const address = (input.address ?? "").trim().replace(/\s+/g, " ");
    if (address.length > MAX_ADDRESS) throw new ListingError("invalid_listing", `Keep the address under ${MAX_ADDRESS} characters`, "address");
    if (input.status === "active" && address.length < 5) {
      throw new ListingError("invalid_listing", "Add where the buyer collects it, like a street, area and city", "address");
    }
    if (!CATEGORIES.some((c) => c.id === input.category)) throw new ListingError("invalid_listing", "Pick a category", "category");
    if (!Number.isInteger(input.priceNaira) || input.priceNaira < 100 || input.priceNaira > 100_000_000) {
      throw new ListingError("invalid_listing", "Set a price between ₦100 and ₦100,000,000", "price");
    }
    if (!Number.isInteger(input.stock) || input.stock < 0 || input.stock > 10_000) {
      throw new ListingError("invalid_listing", "Stock must be between 0 and 10,000", "stock");
    }
    const images = [...new Set(input.images)];
    if (images.length > MAX_PHOTOS) throw new ListingError("invalid_photo", `Up to ${MAX_PHOTOS} photos`, "photos");
    const existing = productId
      ? new Set(
          (this.db.prepare("SELECT url FROM product_images WHERE product_id = ?").all(productId) as { url: string }[]).map((r) => r.url),
        )
      : new Set<string>();
    for (const url of images) {
      if (!existing.has(url) && !this.ownsUpload(url, sellerId)) throw new ListingError("invalid_photo", "One of the photos couldn't be used. Upload it again.", "photos");
    }
    if (input.status === "active" && images.length === 0 && !input.unlisted) {
      throw new ListingError("invalid_listing", "Add at least one photo before publishing", "photos");
    }
    return { ...input, title, description, images, address };
  }

  private writeImages(productId: string, images: string[]) {
    this.db.prepare("DELETE FROM product_images WHERE product_id = ?").run(productId);
    const insert = this.db.prepare("INSERT INTO product_images (id, product_id, url, position) VALUES (?, ?, ?, ?)");
    images.forEach((url, i) => insert.run(shortId("IM", 10), productId, url, i));
  }

  private priceUnits(naira: number) {
    return nairaToRusdUnits(naira, this.pricing.nairaPerUnit, this.pricing.decimals).toString();
  }

  create(sellerId: string, raw: ListingInput): string {
    const input = this.validate(sellerId, raw);
    const id = newProductId();
    const now = this.now();
    this.db.transaction(() => {
      this.db
        .prepare(
          `INSERT INTO products (id, seller_id, title, description, price_naira, price_rusd, stock, status, category, handover_address, unlisted, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          sellerId,
          input.title,
          input.description,
          input.priceNaira,
          this.priceUnits(input.priceNaira),
          input.stock,
          input.status,
          input.category,
          input.address || null,
          input.unlisted ? 1 : 0,
          now,
          now,
        );
      this.writeImages(id, input.images);
    })();
    return id;
  }

  update(sellerId: string, id: string, raw: ListingInput) {
    this.product(sellerId, id);
    const input = this.validate(sellerId, raw, id);
    this.db.transaction(() => {
      this.db
        .prepare(
          `UPDATE products SET title = ?, description = ?, price_naira = ?, price_rusd = ?, stock = ?, status = ?, category = ?, handover_address = ?,
             unlisted = ?, updated_at = ?
           WHERE id = ? AND seller_id = ?`,
        )
        .run(
          input.title,
          input.description,
          input.priceNaira,
          this.priceUnits(input.priceNaira),
          input.stock,
          input.status,
          input.category,
          input.address || null,
          input.unlisted ? 1 : 0,
          this.now(),
          id,
          sellerId,
        );
      this.writeImages(id, input.images);
    })();
  }

  /** Takes the item off the shop. Kept in the database: past orders point at it. Open orders run their course. */
  archive(sellerId: string, id: string) {
    this.product(sellerId, id);
    this.db.prepare("UPDATE products SET status = 'archived', updated_at = ? WHERE id = ? AND seller_id = ?").run(this.now(), id, sellerId);
  }

  updateProfile(sellerId: string, raw: ProfileInput) {
    const name = raw.name.trim().replace(/\s+/g, " ");
    if (name.length < 2 || name.length > 60) throw new ListingError("invalid_profile", "Give your shop a name of 2 to 60 characters", "name");
    const bio = raw.bio.trim().slice(0, 280) || null;
    const location = raw.location.trim().slice(0, 80) || null;
    const phone = raw.phone?.trim() ? normalisePhone(raw.phone) : null;
    if (raw.phone?.trim() && !phone) throw new ListingError("invalid_profile", "Enter a phone number like 0803 123 4567", "phone");
    const current = this.db.prepare("SELECT avatar_url, cover_url FROM sellers WHERE id = ?").get(sellerId) as
      | { avatar_url: string | null; cover_url: string | null }
      | undefined;
    if (!current) throw new ListingError("not_found", "Shop not found");
    if (raw.avatarUrl && raw.avatarUrl !== current.avatar_url && !this.ownsUpload(raw.avatarUrl, sellerId)) {
      throw new ListingError("invalid_photo", "That photo couldn't be used. Upload it again.", "avatar");
    }
    const cover = raw.coverUrl === undefined ? current.cover_url : raw.coverUrl || null;
    if (cover && cover !== current.cover_url && !this.ownsUpload(cover, sellerId)) {
      throw new ListingError("invalid_photo", "That cover photo couldn't be used. Upload it again.", "cover");
    }
    this.db
      .prepare("UPDATE sellers SET display_name = ?, bio = ?, location = ?, avatar_url = ?, cover_url = ?, phone = ? WHERE id = ?")
      .run(name, bio, location, raw.avatarUrl || null, cover, phone, sellerId);
  }
}
