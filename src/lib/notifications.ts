import type { DB } from "./db";
import { shortId } from "./ids";
import { fmt } from "./i18n/locales";
import { MESSAGES } from "./i18n/messages";
import { formatNaira } from "./money";
import { REPORT_LABEL, type ReportReason } from "./orders/feedback";
import type { OrderNotifier } from "./orders/service";
import type { ClosedBy } from "./orders/state";
import type { PushService } from "./push";
import { formatDateTime } from "./time";

export const NOTIFICATION_KINDS = ["locked", "released", "refunded", "reported", "rated", "cashed_out"] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export interface Notification {
  id: string;
  kind: NotificationKind;
  orderId: string | null;
  title: string;
  body: string;
  url: string;
  createdAt: number;
  read: boolean;
}

export type NewNotification = Omit<Notification, "id" | "createdAt" | "read">;

/** How long notifications are kept. Older ones are pruned when new ones arrive. */
const KEEP_MS = 60 * 24 * 3600_000;

/** A seller's notification centre (the bell in the dashboard). */
export class Inbox {
  constructor(
    private readonly db: DB,
    private readonly now: () => number = Date.now,
  ) {}

  add(sellerId: string, n: NewNotification): Notification {
    const row = { id: shortId("NT", 10), createdAt: this.now() };
    this.db
      .prepare(
        "INSERT INTO notifications (id, seller_id, kind, order_id, title, body, url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .run(row.id, sellerId, n.kind, n.orderId, n.title, n.body, n.url, row.createdAt);
    this.db.prepare("DELETE FROM notifications WHERE seller_id = ? AND created_at < ?").run(sellerId, row.createdAt - KEEP_MS);
    return { ...n, ...row, read: false };
  }

  list(sellerId: string, limit = 30): Notification[] {
    return (
      this.db
        .prepare(
          `SELECT id, kind, order_id AS orderId, title, body, url, created_at AS createdAt, read_at IS NOT NULL AS read
           FROM notifications WHERE seller_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?`,
        )
        .all(sellerId, limit) as (Omit<Notification, "read"> & { read: number })[]
    ).map((r) => ({ ...r, read: r.read === 1 }));
  }

  unread(sellerId: string) {
    return (this.db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE seller_id = ? AND read_at IS NULL").get(sellerId) as { n: number }).n;
  }

  /** Marks the given notifications read, or all of them. Only the seller's own. */
  markRead(sellerId: string, ids?: string[]) {
    const at = this.now();
    if (!ids) {
      this.db.prepare("UPDATE notifications SET read_at = ? WHERE seller_id = ? AND read_at IS NULL").run(at, sellerId);
      return;
    }
    const mark = this.db.prepare("UPDATE notifications SET read_at = ? WHERE seller_id = ? AND id = ? AND read_at IS NULL");
    this.db.transaction(() => ids.forEach((id) => mark.run(at, sellerId, id)))();
  }
}

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

interface OrderFacts {
  id: string;
  item: string;
  amountNaira: number;
  expiresAt: number | null;
  closedBy: ClosedBy | null;
  reportReason: ReportReason | null;
  reportNote: string | null;
  stars: number | null;
  comment: string | null;
}

/** The seller's notification for an order event. English, like the rest of the dashboard. */
export function sellerNotification(o: OrderFacts, event: "locked" | "completed" | "expired_refunded" | "reported" | "rated"): NewNotification | null {
  const amount = formatNaira(o.amountNaira);
  const url = `/dashboard/orders/${o.id}`;
  const base = { orderId: o.id, url };
  switch (event) {
    case "locked":
      return {
        ...base,
        kind: "locked",
        title: `${amount} locked for ${o.item}`,
        body: o.expiresAt
          ? `Meet the buyer and scan their code by ${formatDateTime(o.expiresAt)}, or it goes back to them.`
          : "Meet the buyer and scan their code.",
      };
    case "completed":
      return {
        ...base,
        kind: "released",
        title: `${amount} released for ${o.item}`,
        body: o.closedBy === "buyer" ? "The buyer confirmed they received it. The money is yours." : "You scanned the buyer's code. The money is yours.",
      };
    case "expired_refunded":
      return {
        ...base,
        kind: "refunded",
        title: `Refunded: ${o.item}`,
        body: o.closedBy === "seller" ? `You refunded ${amount} to the buyer.` : `The hold ended before the handover, so ${amount} went back to the buyer.`,
      };
    case "reported":
      return {
        ...base,
        kind: "reported",
        title: `Problem reported: ${o.item}`,
        body: `${o.reportReason ? REPORT_LABEL[o.reportReason] : "The buyer reported a problem"}${o.reportNote ? `: "${o.reportNote}"` : ""}. The money stays locked while you sort it out.`,
      };
    case "rated":
      return o.stars
        ? { ...base, kind: "rated", title: `New rating: ${stars(o.stars)}`, body: o.comment ? `${o.item}: "${o.comment}"` : `For ${o.item}.` }
        : null;
  }
}

/**
 * Order events -> the seller's notification centre and phones, and the buyer's phone if they asked.
 * Runs next to the email notifier (lib/orders/notify.ts). Never throws into the order flow.
 */
export function createInAppNotifier(db: DB, push: PushService | null, now: () => number = Date.now): OrderNotifier {
  const inbox = new Inbox(db, now);
  return ({ orderId, to }) => {
    if (to !== "locked" && to !== "completed" && to !== "expired_refunded" && to !== "reported" && to !== "rated") return;
    const row = db
      .prepare(
        `SELECT o.id, o.seller_id, o.amount_naira, o.expires_at, o.closed_by, p.title, s.display_name,
                r.reason AS report_reason, r.note AS report_note, rt.stars, rt.comment
         FROM orders o JOIN products p ON p.id = o.product_id JOIN sellers s ON s.id = o.seller_id
              LEFT JOIN order_reports r ON r.order_id = o.id LEFT JOIN ratings rt ON rt.order_id = o.id
         WHERE o.id = ? AND o.id NOT IN (SELECT order_id FROM events WHERE type = 'seeded_demo_data')`,
      )
      .get(orderId) as
      | {
          id: string;
          seller_id: string;
          amount_naira: number;
          expires_at: number | null;
          closed_by: ClosedBy | null;
          title: string;
          display_name: string;
          report_reason: ReportReason | null;
          report_note: string | null;
          stars: number | null;
          comment: string | null;
        }
      | undefined;
    if (!row) return;
    const n = sellerNotification(
      {
        id: row.id,
        item: row.title,
        amountNaira: row.amount_naira,
        expiresAt: row.expires_at,
        closedBy: row.closed_by,
        reportReason: row.report_reason,
        reportNote: row.report_note,
        stars: row.stars,
        comment: row.comment,
      },
      to,
    );
    if (n) {
      inbox.add(row.seller_id, n);
      void push?.notify(`seller:${row.seller_id}`, { title: n.title, body: n.body, url: n.url, tag: `${n.kind}-${row.id}` });
    }
    // The buyer's phone, if they turned on notifications for this order, in their language.
    if (push && (to === "completed" || to === "expired_refunded")) {
      const amount = formatNaira(row.amount_naira);
      void push.notify(`order:${row.id}`, (locale) => {
        const m = MESSAGES[locale].push;
        return to === "completed"
          ? { title: m.releasedTitle, body: fmt(m.releasedBody, { amount, seller: row.display_name, item: row.title }), url: `/o/${row.id}`, tag: row.id }
          : { title: m.refundedTitle, body: fmt(m.refundedBody, { amount, item: row.title }), url: `/o/${row.id}`, tag: row.id };
      });
    }
  };
}

/** Runs several notifiers; one failing doesn't stop the others. */
export function allNotifiers(...notifiers: OrderNotifier[]): OrderNotifier {
  return (event) => {
    for (const notify of notifiers) {
      try {
        notify(event);
      } catch (error) {
        console.error(`[notify] ${event.orderId} ${event.to}`, error);
      }
    }
  };
}
