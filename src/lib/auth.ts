import { createHash, randomBytes } from "node:crypto";
import { CATEGORIES, type CategoryId } from "./catalog";
import type { DB } from "./db";
import { newSellerId } from "./ids";
import { normalisePhone } from "./phone";

/*
 * PRD S1: sellers sign in with a one-time emailed link. No passwords.
 *
 * - Link tokens and session ids are 32 random bytes. Only their SHA-256 is stored,
 *   so a leaked database can't be used to sign in.
 * - A link works once and expires after LINK_TTL. Using it creates a session.
 * - Sending is rate-limited per email and per client address, so the form can't
 *   be used to flood someone's inbox.
 */

export const LINK_TTL_MS = 15 * 60_000;
export const SESSION_TTL_MS = 30 * 24 * 3_600_000;
const LIMITS = { perEmailPerHour: 5, perClientPerHour: 20 };
const HOUR = 3_600_000;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Paths a shop can't take: they collide with app routes or could mislead buyers. */
const RESERVED_SLUGS = new Set([
  "admin", "api", "app", "auth", "dashboard", "discover", "handover", "help", "login", "logout",
  "new", "onboarding", "settings", "signup", "support", "www",
]);

export type AuthErrorCode = "invalid_email" | "rate_limited" | "invalid_link" | "invalid_slug" | "slug_taken" | "has_shop" | "invalid_shop";

export class AuthError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const randomToken = () => randomBytes(32).toString("base64url");
export const normaliseEmail = (email: string) => email.trim().toLowerCase();

export function slugProblem(slug: string): string | null {
  if (slug.length < 3) return "Use at least 3 letters or numbers";
  if (slug.length > 32) return "Keep it under 32 characters";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return "Use lowercase letters, numbers and single dashes";
  if (RESERVED_SLUGS.has(slug)) return "That link is reserved. Try another";
  return null;
}

export interface SessionSeller {
  id: string;
  display_name: string;
  shop_slug: string;
  avatar_url: string | null;
}

export class AuthService {
  constructor(
    private readonly db: DB,
    private readonly now: () => number = Date.now,
  ) {}

  private count(key: string) {
    return (
      this.db.prepare("SELECT COUNT(*) AS n FROM auth_requests WHERE key = ? AND created_at > ?").get(key, this.now() - HOUR) as {
        n: number;
      }
    ).n;
  }

  /** Creates a one-time sign-in link token for `email`. The caller emails it. */
  requestLink(input: { email: string; name?: string; client: string }): { token: string; email: string } {
    const email = normaliseEmail(input.email);
    if (!EMAIL_RE.test(email) || email.length > 254) throw new AuthError("invalid_email", "Enter an email address like you@example.com");

    const emailKey = `email:${sha256(email)}`;
    const clientKey = `client:${sha256(input.client)}`;
    if (this.count(emailKey) >= LIMITS.perEmailPerHour || this.count(clientKey) >= LIMITS.perClientPerHour) {
      throw new AuthError("rate_limited", "Too many sign-in emails. Check your inbox (and spam), or try again in an hour.");
    }

    const token = randomToken();
    const now = this.now();
    this.db.transaction(() => {
      const log = this.db.prepare("INSERT INTO auth_requests (key, created_at) VALUES (?, ?)");
      log.run(emailKey, now);
      log.run(clientKey, now);
      this.db
        .prepare("INSERT INTO login_tokens (token_hash, email, name, created_at, expires_at) VALUES (?, ?, ?, ?, ?)")
        .run(sha256(token), email, input.name?.trim().slice(0, 80) || null, now, now + LINK_TTL_MS);
      // Housekeeping: old rate-limit rows and dead tokens.
      this.db.prepare("DELETE FROM auth_requests WHERE created_at < ?").run(now - 24 * HOUR);
      this.db.prepare("DELETE FROM login_tokens WHERE expires_at < ?").run(now - 24 * HOUR);
    })();
    return { token, email };
  }

  /** Spends a link token and opens a session. Returns the raw session id for the cookie. */
  consumeLink(token: string): { sessionId: string; email: string; name: string | null; hasShop: boolean } {
    const now = this.now();
    const row = this.db
      .prepare("SELECT token_hash, email, name FROM login_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?")
      .get(sha256(token), now) as { token_hash: string; email: string; name: string | null } | undefined;
    if (!row) throw new AuthError("invalid_link", "This sign-in link has expired or was already used. Ask for a new one.");
    const spent = this.db
      .prepare("UPDATE login_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL")
      .run(now, row.token_hash);
    if (spent.changes === 0) throw new AuthError("invalid_link", "This sign-in link was already used. Ask for a new one.");
    return { sessionId: this.startSession(row.email), email: row.email, name: row.name, hasShop: !!this.sellerByEmail(row.email) };
  }

  /** Opens a session for an email that has already been verified (or the demo account). */
  startSession(email: string): string {
    const id = randomToken();
    const now = this.now();
    this.db
      .prepare("INSERT INTO sessions (id_hash, email, created_at, expires_at, last_seen_at) VALUES (?, ?, ?, ?, ?)")
      .run(sha256(id), normaliseEmail(email), now, now + SESSION_TTL_MS, now);
    return id;
  }

  sessionEmail(sessionId: string | undefined): string | null {
    if (!sessionId) return null;
    const now = this.now();
    const row = this.db
      .prepare("SELECT email, last_seen_at FROM sessions WHERE id_hash = ? AND expires_at > ?")
      .get(sha256(sessionId), now) as { email: string; last_seen_at: number } | undefined;
    if (!row) return null;
    if (now - row.last_seen_at > HOUR) {
      this.db.prepare("UPDATE sessions SET last_seen_at = ? WHERE id_hash = ?").run(now, sha256(sessionId));
    }
    return row.email;
  }

  endSession(sessionId: string | undefined) {
    if (sessionId) this.db.prepare("DELETE FROM sessions WHERE id_hash = ?").run(sha256(sessionId));
  }

  sellerByEmail(email: string): SessionSeller | null {
    return (
      (this.db
        .prepare("SELECT id, display_name, shop_slug, avatar_url FROM sellers WHERE email = ?")
        .get(normaliseEmail(email)) as SessionSeller | undefined) ?? null
    );
  }

  /** The name typed on the sign-up form, so onboarding can keep it. */
  signupName(email: string): string | null {
    const row = this.db
      .prepare("SELECT name FROM login_tokens WHERE email = ? AND name IS NOT NULL ORDER BY created_at DESC LIMIT 1")
      .get(normaliseEmail(email)) as { name: string } | undefined;
    return row?.name ?? null;
  }

  slugAvailable(slug: string): boolean {
    return !slugProblem(slug) && !this.db.prepare("SELECT 1 FROM sellers WHERE shop_slug = ? OR handle = ?").get(slug, slug);
  }

  /** Onboarding: the signed-in email opens its shop. */
  createShop(input: {
    email: string;
    shopName: string;
    slug: string;
    category: string;
    location?: string;
    ownerName?: string;
    /** WhatsApp / phone number buyers can reach the shop on. Optional. */
    phone?: string;
  }): SessionSeller {
    const email = normaliseEmail(input.email);
    if (this.sellerByEmail(email)) throw new AuthError("has_shop", "You already have a shop");
    const shopName = input.shopName.trim();
    if (shopName.length < 2 || shopName.length > 60) throw new AuthError("invalid_shop", "Give your shop a name of 2 to 60 characters");
    const problem = slugProblem(input.slug);
    if (problem) throw new AuthError("invalid_slug", problem);
    if (!CATEGORIES.some((c) => c.id === input.category)) throw new AuthError("invalid_shop", "Pick what you sell");
    const phone = input.phone?.trim() ? normalisePhone(input.phone) : null;
    if (input.phone?.trim() && !phone) throw new AuthError("invalid_shop", "Enter a phone number like 0803 123 4567");

    const id = newSellerId();
    try {
      this.db
        .prepare(
          `INSERT INTO sellers (id, email, handle, shop_slug, display_name, bio, created_at, location, owner_name, category, phone)
           VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          email,
          input.slug,
          input.slug,
          shopName,
          this.now(),
          input.location?.trim().slice(0, 80) || null,
          input.ownerName?.trim().slice(0, 80) || null,
          input.category as CategoryId,
          phone,
        );
    } catch (e) {
      if (e instanceof Error && /UNIQUE/.test(e.message)) {
        if (/email/.test(e.message)) throw new AuthError("has_shop", "You already have a shop");
        throw new AuthError("slug_taken", "That link is taken. Try another");
      }
      throw e;
    }
    return this.sellerByEmail(email)!;
  }
}
