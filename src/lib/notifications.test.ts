import { beforeEach, describe, expect, it } from "vitest";
import { openDatabase, type DB } from "./db";
import type { Escrow } from "./escrow";
import type { Hash256, InvoiceStatus } from "./fiber/types";
import { allNotifiers, createInAppNotifier, Inbox, sellerNotification } from "./notifications";
import { buyerKeyFor, buyerKeyHash } from "./orders/feedback";
import { OrderService } from "./orders/service";
import { isPushEndpoint, pushSubject, PushService } from "./push";
import { generatePreimage, paymentHashFor } from "./secret";

const FCM = "https://fcm.googleapis.com/fcm/send/abc123";
const KEYS = { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", auth: "tBHItJI5svbpez7KI4CCXg" };

/** Records pushes instead of sending them; `fail` makes chosen endpoints answer with an HTTP status. */
function fakeSender(fail: Record<string, number> = {}) {
  const sent: { endpoint: string; payload: { title: string; body: string; url: string; tag?: string } }[] = [];
  const send = async (sub: { endpoint: string }, payload?: string | Buffer | null) => {
    if (fail[sub.endpoint]) throw Object.assign(new Error("push failed"), { statusCode: fail[sub.endpoint] });
    sent.push({ endpoint: sub.endpoint, payload: JSON.parse(String(payload)) });
    return { statusCode: 201, body: "", headers: {} };
  };
  return { sent, send };
}

let db: DB;
let clock: number;
beforeEach(() => {
  db = openDatabase(":memory:");
  clock = 1_000_000;
  db.prepare("INSERT INTO sellers (id, email, handle, shop_slug, display_name, bio, created_at) VALUES ('SL-1','tola@example.com','tola','tola-thrift','Tola',NULL,0)").run();
  db.prepare("INSERT INTO sellers (id, email, handle, shop_slug, display_name, bio, created_at) VALUES ('SL-2','ada@example.com','ada','ada-shop','Ada',NULL,0)").run();
});

describe("notification centre", () => {
  it("keeps each seller's notifications to themselves, newest first, and marks them read", () => {
    const inbox = new Inbox(db, () => clock);
    const a = inbox.add("SL-1", { kind: "locked", orderId: "HO-1", title: "First", body: "", url: "/dashboard/orders/HO-1" });
    clock += 1000;
    const b = inbox.add("SL-1", { kind: "released", orderId: "HO-1", title: "Second", body: "", url: "/dashboard/orders/HO-1" });
    inbox.add("SL-2", { kind: "locked", orderId: "HO-2", title: "Ada's", body: "", url: "/dashboard/orders/HO-2" });

    expect(inbox.list("SL-1").map((n) => n.title)).toEqual(["Second", "First"]);
    expect(inbox.unread("SL-1")).toBe(2);
    // Someone else's id does nothing.
    inbox.markRead("SL-2", [a.id]);
    expect(inbox.unread("SL-1")).toBe(2);
    inbox.markRead("SL-1", [a.id]);
    expect(inbox.list("SL-1").find((n) => n.id === a.id)?.read).toBe(true);
    expect(inbox.unread("SL-1")).toBe(1);
    inbox.markRead("SL-1");
    expect(inbox.unread("SL-1")).toBe(0);
    expect(inbox.list("SL-1").find((n) => n.id === b.id)?.read).toBe(true);
    expect(inbox.unread("SL-2")).toBe(1);
  });

  it("forgets notifications after 60 days", () => {
    const inbox = new Inbox(db, () => clock);
    inbox.add("SL-1", { kind: "locked", orderId: null, title: "Old", body: "", url: "/" });
    clock += 61 * 24 * 3600_000;
    inbox.add("SL-1", { kind: "locked", orderId: null, title: "New", body: "", url: "/" });
    expect(inbox.list("SL-1").map((n) => n.title)).toEqual(["New"]);
  });

  it("writes plain titles for each order event", () => {
    const o = { id: "HO-1", item: "Denim jacket", amountNaira: 25000, expiresAt: null, closedBy: null, reportReason: null, reportNote: null, stars: null, comment: null };
    expect(sellerNotification(o, "locked")?.title).toBe("₦25,000 locked for Denim jacket");
    expect(sellerNotification({ ...o, closedBy: "buyer" }, "completed")?.body).toMatch(/buyer confirmed/);
    expect(sellerNotification({ ...o, closedBy: "seller" }, "expired_refunded")?.body).toMatch(/You refunded ₦25,000/);
    expect(sellerNotification({ ...o, reportReason: "not_received", reportNote: "Never came" }, "reported")?.body).toContain('"Never came"');
    expect(sellerNotification({ ...o, stars: 4 }, "rated")?.title).toBe("New rating: ★★★★☆");
    expect(sellerNotification(o, "rated")).toBeNull();
    expect(sellerNotification(o, "locked")?.url).toBe("/dashboard/orders/HO-1");
  });

  it("keeps going when one notifier throws", () => {
    const seen: string[] = [];
    allNotifiers(
      () => {
        throw new Error("smtp down");
      },
      (e) => seen.push(e.to),
    )({ orderId: "HO-1", to: "locked", by: null });
    expect(seen).toEqual(["locked"]);
  });
});

describe("phone notifications", () => {
  it("only talks to the big browser push services, over https", () => {
    for (const ok of [FCM, "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-par02p.notify.windows.com/w/?token=x", "https://web.push.apple.com/abc"]) {
      expect(isPushEndpoint(ok)).toBe(true);
    }
    for (const bad of [
      "http://fcm.googleapis.com/fcm/send/x",
      "https://fcm.googleapis.com:8443/x",
      "https://169.254.169.254/latest/meta-data",
      "https://localhost/x",
      "https://evil.com/fcm.googleapis.com",
      "https://fcm.googleapis.com.evil.com/x",
      "not a url",
    ]) {
      expect(isPushEndpoint(bad)).toBe(false);
    }
  });

  it("uses the site's https address as the contact, never a personal email", () => {
    expect(pushSubject("https://handover.example")).toBe("https://handover.example");
    expect(pushSubject("http://localhost:3000")).toMatch(/^https:\/\/github\.com\//);
    expect(pushSubject(undefined)).toMatch(/^https:\/\//);
  });

  it("makes its keys once and keeps them", () => {
    const push = new PushService(db, "https://handover.example", fakeSender().send);
    const key = push.publicKey();
    expect(key).toMatch(/^[A-Za-z0-9_-]{80,}$/);
    expect(new PushService(db, "https://handover.example").publicKey()).toBe(key);
  });

  it("rejects subscriptions it can't or shouldn't send to", () => {
    const push = new PushService(db, "https://handover.example", fakeSender().send);
    expect(() => push.subscribe("seller:SL-1", { endpoint: "https://internal.example/x", keys: KEYS }, "en")).toThrow(/isn't supported/);
    expect(() => push.subscribe("seller:SL-1", { endpoint: FCM, keys: { ...KEYS, auth: "not base64!" } }, "en")).toThrow(/isn't valid/);
    push.subscribe("seller:SL-1", { endpoint: FCM, keys: KEYS }, "xx");
    expect(push.isSubscribed("seller:SL-1", FCM)).toBe(true);
    expect((db.prepare("SELECT locale FROM push_subscriptions").get() as { locale: string }).locale).toBe("en");
    push.unsubscribe("seller:SL-1", FCM);
    expect(push.isSubscribed("seller:SL-1", FCM)).toBe(false);
  });

  it("sends in each phone's language and drops phones the push service says are gone", async () => {
    const gone = "https://fcm.googleapis.com/fcm/send/gone";
    const { sent, send } = fakeSender({ [gone]: 410 });
    const push = new PushService(db, "https://handover.example", send);
    push.subscribe("order:HO-1", { endpoint: FCM, keys: KEYS }, "fr");
    push.subscribe("order:HO-1", { endpoint: gone, keys: KEYS }, "en");
    const n = await push.notify("order:HO-1", (locale) => ({ title: locale, body: "", url: "/o/HO-1" }));
    expect(n).toBe(1);
    expect(sent).toEqual([{ endpoint: FCM, payload: { title: "fr", body: "", url: "/o/HO-1" } }]);
    expect(push.isSubscribed("order:HO-1", gone)).toBe(false);
    expect(await push.notify("order:HO-404", { title: "x", body: "", url: "/" })).toBe(0);
  });
});

/** Minimal Fiber stand-in so orders can go through the real OrderService. */
class FakeEscrow implements Escrow {
  invoices = new Map<string, InvoiceStatus>();
  async createHold({ paymentHash }: { paymentHash: Hash256 }) {
    this.invoices.set(paymentHash, "Open");
    return { invoiceAddress: `fibt-fake-${paymentHash.slice(2, 10)}` };
  }
  async status(h: Hash256) {
    return this.invoices.get(h) ?? "Open";
  }
  async settle(h: Hash256) {
    this.invoices.set(h, "Paid");
  }
  async cancel(h: Hash256) {
    this.invoices.set(h, "Cancelled");
  }
  async payFromDemoWallet(address: string) {
    for (const [h] of this.invoices) if (address.includes(h.slice(2, 10))) this.invoices.set(h, "Received");
    return { status: "Inflight" as const };
  }
}

describe("order events", () => {
  it("tell the seller (bell + phone) and the buyer's phone, once per rating", async () => {
    db.prepare(
      `INSERT INTO products (id, seller_id, title, description, price_naira, price_rusd, stock, status, created_at, updated_at)
       VALUES ('PR-1','SL-1','Denim jacket','',25000,'1500000000',1,'active',0,0)`,
    ).run();
    const { sent, send } = fakeSender();
    const push = new PushService(db, "https://handover.example", send);
    const svc = new OrderService(
      db,
      new FakeEscrow(),
      { PAYMENT_WINDOW_MINUTES: 15, ORDER_HOLD_HOURS: 12, CODE_ATTEMPT_LIMIT: 3, CODE_ATTEMPT_WINDOW_MINUTES: 10 },
      () => clock,
      { reconcileSeeded: true, notify: createInAppNotifier(db, push, () => clock) },
    );
    const sellerPhone = "https://fcm.googleapis.com/fcm/send/seller";
    const buyerPhone = "https://fcm.googleapis.com/fcm/send/buyer";
    push.subscribe("seller:SL-1", { endpoint: sellerPhone, keys: KEYS }, "en");

    const preimage = generatePreimage();
    const key = await buyerKeyFor(preimage);
    const order = svc.start({ productId: "PR-1" });
    await svc.commit(order.id, await paymentHashFor(preimage), await buyerKeyHash(key));
    await svc.payFromDemoWallet(order.id);

    expect(await svc.isBuyer(order.id, key)).toBe(true);
    expect(await svc.isBuyer(order.id, await buyerKeyFor(generatePreimage()))).toBe(false);
    push.subscribe(`order:${order.id}`, { endpoint: buyerPhone, keys: KEYS }, "fr");

    await svc.complete({ orderId: order.id, sellerId: "SL-1", code: preimage });
    await svc.rate({ orderId: order.id, code: preimage, stars: 4 });
    await svc.rate({ orderId: order.id, code: preimage, stars: 5 });
    await new Promise((r) => setTimeout(r, 0));

    const inbox = new Inbox(db);
    expect(inbox.list("SL-1").map((n) => n.kind)).toEqual(["rated", "released", "locked"]);
    expect(inbox.list("SL-1")[0].title).toBe("New rating: ★★★★☆");
    expect(inbox.unread("SL-2")).toBe(0);
    expect(sent.filter((s) => s.endpoint === sellerPhone).map((s) => s.payload.tag)).toEqual([
      `locked-${order.id}`,
      `released-${order.id}`,
      `rated-${order.id}`,
    ]);
    const buyer = sent.filter((s) => s.endpoint === buyerPhone);
    expect(buyer).toHaveLength(1);
    expect(buyer[0].payload).toMatchObject({ title: "Remise effectuée", url: `/o/${order.id}` });
  });
});
