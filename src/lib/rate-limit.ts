import { createHash } from "node:crypto";
import type { DB } from "./db";

const DAY = 86_400_000;

/**
 * Counts actions per key in a sliding window, in the same table the sign-in limits use.
 * Keys are hashed, so client addresses and emails aren't stored in plain text.
 */
export class RateLimiter {
  constructor(
    private readonly db: DB,
    private readonly now: () => number = Date.now,
  ) {}

  /** Records one action for `scope`/`id`. Returns false, and records nothing, if the limit is already reached. */
  take(scope: string, id: string, limit: number, windowMs: number): boolean {
    const key = `${scope}:${createHash("sha256").update(id).digest("hex")}`;
    const now = this.now();
    return this.db.transaction(() => {
      const { n } = this.db
        .prepare("SELECT COUNT(*) AS n FROM auth_requests WHERE key = ? AND created_at > ?")
        .get(key, now - windowMs) as { n: number };
      if (n >= limit) return false;
      this.db.prepare("INSERT INTO auth_requests (key, created_at) VALUES (?, ?)").run(key, now);
      // Housekeeping now and then: no window is longer than a day.
      if (Math.random() < 0.02) this.db.prepare("DELETE FROM auth_requests WHERE created_at < ?").run(now - DAY);
      return true;
    })();
  }
}
