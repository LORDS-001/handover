import { generateVAPIDKeys, sendNotification, type PushSubscription, type RequestOptions } from "web-push";
import type { DB } from "./db";
import { isLocale, type Locale } from "./i18n/locales";

/** What a push shows: the service worker (public/sw.js) turns it into a notification. */
export interface PushMessage {
  title: string;
  body: string;
  /** Opened when the notification is tapped. Same-site path. */
  url: string;
  /** Notifications with the same tag replace each other (one per order). */
  tag?: string;
}

export interface PushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/** A seller's phones, or a buyer's phone following one order. */
export type PushOwner = `seller:${string}` | `order:${string}`;

type Sender = (sub: PushSubscription, payload: string, options: RequestOptions) => Promise<unknown>;

/**
 * Push services browsers use. The server POSTs to whatever endpoint a browser gives it, so only these
 * hosts are accepted: anything else (an internal address, our own Fiber RPC) is refused.
 */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)push\.apple\.com$/];

export function isPushEndpoint(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && !url.port && PUSH_HOSTS.some((h) => h.test(url.hostname));
  } catch {
    return false;
  }
}

/** The VAPID subject push services may use to reach the operator: the site's https address, else the project page. */
export function pushSubject(appUrl: string | undefined) {
  return appUrl?.startsWith("https://") ? appUrl.replace(/\/$/, "") : "https://github.com/LORDS-001/handover";
}

const B64URL = /^[A-Za-z0-9_-]+={0,2}$/;

export class PushError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PushError";
  }
}

/** Web Push with keys the server makes for itself (kept in app_settings), so there's nothing to configure. */
export class PushService {
  constructor(
    private readonly db: DB,
    /** The VAPID "subject": a URL or mailto: push services can use to reach the operator. */
    private readonly subject: string,
    private readonly send: Sender = sendNotification,
    private readonly now: () => number = Date.now,
  ) {}

  keys(): { publicKey: string; privateKey: string } {
    const row = this.db.prepare("SELECT value FROM app_settings WHERE key = 'vapid'").get() as { value: string } | undefined;
    if (row) return JSON.parse(row.value);
    const keys = generateVAPIDKeys();
    // Two requests racing here: the first insert wins and both use it.
    this.db.prepare("INSERT OR IGNORE INTO app_settings (key, value) VALUES ('vapid', ?)").run(JSON.stringify(keys));
    return this.keys();
  }

  publicKey() {
    return this.keys().publicKey;
  }

  subscribe(owner: PushOwner, sub: PushSubscriptionInput, locale: string) {
    if (!isPushEndpoint(sub.endpoint)) throw new PushError("This browser's push service isn't supported");
    if (!B64URL.test(sub.keys.p256dh) || !B64URL.test(sub.keys.auth) || sub.keys.p256dh.length > 200 || sub.keys.auth.length > 64) {
      throw new PushError("That subscription isn't valid");
    }
    const lang: Locale = isLocale(locale) ? locale : "en";
    this.db
      .prepare(
        `INSERT INTO push_subscriptions (endpoint, owner, p256dh, auth, locale, created_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (endpoint, owner) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, locale = excluded.locale`,
      )
      .run(sub.endpoint, owner, sub.keys.p256dh, sub.keys.auth, lang, this.now());
    // A phone that follows many orders (or a script) shouldn't grow the table without bound.
    this.db
      .prepare(
        `DELETE FROM push_subscriptions WHERE endpoint = ? AND rowid NOT IN
           (SELECT rowid FROM push_subscriptions WHERE endpoint = ? ORDER BY created_at DESC LIMIT 20)`,
      )
      .run(sub.endpoint, sub.endpoint);
  }

  unsubscribe(owner: PushOwner, endpoint: string) {
    this.db.prepare("DELETE FROM push_subscriptions WHERE owner = ? AND endpoint = ?").run(owner, endpoint);
  }

  isSubscribed(owner: PushOwner, endpoint: string) {
    return !!this.db.prepare("SELECT 1 FROM push_subscriptions WHERE owner = ? AND endpoint = ?").get(owner, endpoint);
  }

  /**
   * Sends to every phone of an owner. `message` can depend on the phone's language.
   * Never throws: a push is a nice-to-have. Subscriptions the push service says are gone are removed.
   */
  async notify(owner: PushOwner, message: PushMessage | ((locale: Locale) => PushMessage)) {
    const subs = this.db.prepare("SELECT endpoint, p256dh, auth, locale FROM push_subscriptions WHERE owner = ?").all(owner) as {
      endpoint: string;
      p256dh: string;
      auth: string;
      locale: string;
    }[];
    if (subs.length === 0) return 0;
    const { publicKey, privateKey } = this.keys();
    let sent = 0;
    await Promise.all(
      subs.map(async (s) => {
        const m = typeof message === "function" ? message(isLocale(s.locale) ? s.locale : "en") : message;
        try {
          await this.send({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(m), {
            vapidDetails: { subject: this.subject, publicKey, privateKey },
            TTL: 6 * 3600,
            urgency: "high",
            timeout: 10_000,
          });
          sent++;
        } catch (error) {
          const status = (error as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) {
            this.db.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").run(s.endpoint);
          } else {
            console.error(`[push] ${owner} failed`, status ?? String(error));
          }
        }
      }),
    );
    return sent;
  }
}
