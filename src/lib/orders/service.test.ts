import { beforeEach, describe, expect, it } from "vitest";
import { openDatabase, type DB } from "../db";
import type { Escrow } from "../escrow";
import type { Hash256, InvoiceStatus } from "../fiber/types";
import { generatePreimage, parseCode, paymentHashFor, preimageToCode } from "../secret";
import { generateShortCode, sealSecret } from "../short-code";
import { buyerKeyFor, buyerKeyHash } from "./feedback";
import { OrderService, DEMO_WALLET_MAX_NAIRA } from "./service";

/** In-memory stand-in for the seller and buyer Fiber nodes. */
class FakeEscrow implements Escrow {
  invoices = new Map<string, InvoiceStatus>();
  settled = new Map<string, string>();
  failSettle = false;

  async createHold({ paymentHash }: { paymentHash: Hash256 }) {
    this.invoices.set(paymentHash, "Open");
    return { invoiceAddress: `fibt-fake-${paymentHash.slice(2, 10)}` };
  }
  async status(h: Hash256) {
    return this.invoices.get(h) ?? "Open";
  }
  async settle(h: Hash256, preimage: Hash256) {
    if (this.failSettle) throw new Error("node unavailable");
    if ((await paymentHashFor(preimage)) !== h) throw new Error("bad preimage");
    this.invoices.set(h, "Paid");
    this.settled.set(h, preimage);
  }
  async cancel(h: Hash256) {
    this.invoices.set(h, "Cancelled");
  }
  async payFromDemoWallet(address: string) {
    for (const [h, s] of this.invoices) {
      if (!address.includes(h.slice(2, 10))) continue;
      if (s !== "Open") return { status: "Failed" as const, error: "invoice already paid" };
      this.invoices.set(h, "Received");
    }
    return { status: "Inflight" as const };
  }
}

const policy = {
  PAYMENT_WINDOW_MINUTES: 15,
  ORDER_HOLD_HOURS: 12,
  CODE_ATTEMPT_LIMIT: 3,
  CODE_ATTEMPT_WINDOW_MINUTES: 10,
};

let db: DB;
let escrow: FakeEscrow;
let clock: number;
let svc: OrderService;

function seed(stock = 1) {
  db.prepare("INSERT INTO sellers (id, email, handle, shop_slug, display_name, bio, created_at) VALUES ('SL-1','tola@example.com','tola','tola-thrift','Tola',NULL,0)").run();
  db.prepare(
    `INSERT INTO products (id, seller_id, title, description, price_naira, price_rusd, stock, status, created_at, updated_at)
     VALUES ('PR-1','SL-1','Vintage denim jacket','',25000,'1500000000',?,'active',0,0)`,
  ).run(stock);
}
const stock = () => (db.prepare("SELECT stock FROM products WHERE id='PR-1'").get() as { stock: number }).stock;

async function lockedOrder() {
  const preimage = generatePreimage();
  const order = svc.start({ productId: "PR-1" });
  await svc.commit(order.id, await paymentHashFor(preimage));
  const locked = await svc.payFromDemoWallet(order.id);
  return { order: locked, preimage };
}

beforeEach(() => {
  db = openDatabase(":memory:");
  escrow = new FakeEscrow();
  clock = 1_000_000;
  svc = new OrderService(db, escrow, policy, () => clock);
});

describe("secret code", () => {
  it("round-trips between hex and the typed code", () => {
    const p = generatePreimage();
    const code = preimageToCode(p);
    expect(code).toMatch(/^([0-9A-Z]{4}-){12}[0-9A-Z]{4}$/);
    expect(parseCode(code)).toBe(p);
    expect(parseCode(code.toLowerCase().replace(/-/g, " "))).toBe(p);
    expect(parseCode(p)).toBe(p);
    expect(parseCode("nope")).toBeNull();
  });
});

describe("happy path", () => {
  it("locks on payment and releases with the right code", async () => {
    seed();
    const { order, preimage } = await lockedOrder();
    expect(order.state).toBe("locked");
    expect(stock()).toBe(0);

    const done = await svc.complete({ orderId: order.id, sellerId: "SL-1", code: preimageToCode(preimage) });
    expect(done.state).toBe("completed");
    expect(escrow.invoices.get(order.payment_hash!)).toBe("Paid");
    expect(stock()).toBe(0);
    expect(svc.events(order.id).map((e) => e.type)).toEqual([
      "created",
      "awaiting_payment",
      "invoice_created",
      "demo_wallet_paid",
      "payment_sent",
      "locked",
      "code_accepted",
      "completed",
    ]);
  });

  it("locks when the buyer pays the invoice from their own Fiber wallet", async () => {
    seed();
    const preimage = generatePreimage();
    const hash = await paymentHashFor(preimage);
    const order = svc.start({ productId: "PR-1" });
    const committed = await svc.commit(order.id, hash);
    expect(committed.invoice_address).toBeTruthy();

    escrow.invoices.set(hash, "Received"); // paid from outside, not through the demo wallet
    expect((await svc.reconcile(order.id)).state).toBe("locked");
    const done = await svc.complete({ orderId: order.id, sellerId: "SL-1", code: preimageToCode(preimage) });
    expect(done.state).toBe("completed");
  });

  it("treats a demo-wallet tap after an outside payment as already locked, not failed", async () => {
    seed();
    const hash = await paymentHashFor(generatePreimage());
    const order = svc.start({ productId: "PR-1" });
    await svc.commit(order.id, hash);
    escrow.invoices.set(hash, "Received"); // own wallet paid; the watcher hasn't run yet

    const result = await svc.payFromDemoWallet(order.id);
    expect(result.state).toBe("locked");
  });
});

describe("demo wallet limit", () => {
  it("won't pay big orders, and doesn't touch the invoice", async () => {
    seed(1);
    db.prepare("UPDATE products SET price_naira = ? WHERE id = 'PR-1'").run(DEMO_WALLET_MAX_NAIRA + 1);
    const order = svc.start({ productId: "PR-1" });
    await svc.commit(order.id, await paymentHashFor(generatePreimage()));
    await expect(svc.payFromDemoWallet(order.id)).rejects.toMatchObject({ code: "over_limit" });
    expect(svc.get(order.id).state).toBe("awaiting_payment");
    expect(svc.events(order.id).map((e) => e.type)).not.toContain("demo_wallet_paid");
  });
});

describe("delivery: the buyer releases", () => {
  it("releases with the buyer's own code and records who did it", async () => {
    seed();
    const { order, preimage } = await lockedOrder();
    const done = await svc.complete({ orderId: order.id, code: preimageToCode(preimage) });
    expect(done.state).toBe("completed");
    expect(done.closed_by).toBe("buyer");
    expect(escrow.invoices.get(order.payment_hash!)).toBe("Paid");
  });

  it("needs the right code, with the same attempt limit", async () => {
    seed();
    const { order, preimage } = await lockedOrder();
    for (let i = 0; i < 3; i++) {
      await expect(svc.complete({ orderId: order.id, code: generatePreimage() })).rejects.toMatchObject({ code: "wrong_code" });
    }
    await expect(svc.complete({ orderId: order.id, code: preimage })).rejects.toMatchObject({ code: "too_many_attempts" });
    expect(svc.get(order.id).state).toBe("locked");
  });

  it("marks a seller scan as the seller's", async () => {
    seed();
    const { order, preimage } = await lockedOrder();
    expect((await svc.complete({ orderId: order.id, sellerId: "SL-1", code: preimage })).closed_by).toBe("seller");
  });
});

describe("refund path", () => {
  it("cancels the held payment after the hold window and restores stock", async () => {
    seed();
    const { order } = await lockedOrder();
    clock += 12 * 3_600_000;
    const refunded = await svc.reconcile(order.id);
    expect(refunded.state).toBe("expired_refunded");
    expect(refunded.closed_by).toBe("timeout");
    expect(escrow.invoices.get(order.payment_hash!)).toBe("Cancelled");
    expect(stock()).toBe(1);
  });

  it("lets the seller refund a locked order straight away", async () => {
    seed();
    const { order } = await lockedOrder();
    const refunded = await svc.refund({ orderId: order.id, sellerId: "SL-1" });
    expect(refunded.state).toBe("expired_refunded");
    expect(refunded.closed_by).toBe("seller");
    expect(escrow.invoices.get(order.payment_hash!)).toBe("Cancelled");
    expect(stock()).toBe(1);
    expect(svc.events(order.id).at(-1)?.payload_json).toContain("seller_refunded");
  });

  it("won't let another seller refund, or refund a released order", async () => {
    seed();
    const { order, preimage } = await lockedOrder();
    await expect(svc.refund({ orderId: order.id, sellerId: "SL-2" })).rejects.toMatchObject({ code: "forbidden" });
    await svc.complete({ orderId: order.id, code: preimage });
    await expect(svc.refund({ orderId: order.id, sellerId: "SL-1" })).rejects.toMatchObject({ code: "bad_state" });
    expect(escrow.invoices.get(order.payment_hash!)).toBe("Paid");
  });

  it("won't refund an order the node already settled, and records the release instead", async () => {
    seed();
    const { order } = await lockedOrder();
    escrow.invoices.set(order.payment_hash!, "Paid"); // settled, but we crashed before recording it
    await expect(svc.refund({ orderId: order.id, sellerId: "SL-1" })).rejects.toMatchObject({ code: "bad_state" });
    expect(svc.get(order.id).state).toBe("completed");
  });

  it("cancels unpaid orders after the payment window", async () => {
    seed();
    const order = svc.start({ productId: "PR-1" });
    await svc.commit(order.id, await paymentHashFor(generatePreimage()));
    clock += 16 * 60_000;
    expect((await svc.reconcile(order.id)).state).toBe("cancelled");
    expect(stock()).toBe(1);
  });

  it("won't settle after expiry", async () => {
    seed();
    const { order, preimage } = await lockedOrder();
    clock += 12 * 3_600_000;
    await expect(svc.complete({ orderId: order.id, sellerId: "SL-1", code: preimage })).rejects.toMatchObject({
      code: "expired",
    });
  });
});

describe("guards", () => {
  it("only one buyer can reserve the last unit", async () => {
    seed(1);
    const a = svc.start({ productId: "PR-1" });
    const b = svc.start({ productId: "PR-1" });
    await svc.commit(a.id, await paymentHashFor(generatePreimage()));
    await expect(svc.commit(b.id, await paymentHashFor(generatePreimage()))).rejects.toMatchObject({
      code: "out_of_stock",
    });
    expect(svc.get(b.id).state).toBe("cancelled");
    expect(stock()).toBe(0);
  });

  it("rejects wrong codes, leaves the order locked, and rate-limits", async () => {
    seed();
    const { order, preimage } = await lockedOrder();
    for (let i = 0; i < 3; i++) {
      await expect(
        svc.complete({ orderId: order.id, sellerId: "SL-1", code: generatePreimage() }),
      ).rejects.toMatchObject({ code: "wrong_code" });
    }
    await expect(svc.complete({ orderId: order.id, sellerId: "SL-1", code: preimage })).rejects.toMatchObject({
      code: "too_many_attempts",
    });
    expect(svc.get(order.id).state).toBe("locked");
    clock += 11 * 60_000;
    expect((await svc.complete({ orderId: order.id, sellerId: "SL-1", code: preimage })).state).toBe("completed");
  });

  it("rejects another seller", async () => {
    seed();
    const { order, preimage } = await lockedOrder();
    await expect(svc.complete({ orderId: order.id, sellerId: "SL-2", code: preimage })).rejects.toMatchObject({
      code: "forbidden",
    });
  });

  it("keeps the order locked if settle fails, and reconcile picks up a late settle", async () => {
    seed();
    const { order, preimage } = await lockedOrder();
    escrow.failSettle = true;
    await expect(svc.complete({ orderId: order.id, sellerId: "SL-1", code: preimage })).rejects.toMatchObject({
      code: "settling",
    });
    expect(svc.get(order.id).state).toBe("locked");
    escrow.invoices.set(order.payment_hash!, "Paid");
    expect((await svc.reconcile(order.id)).state).toBe("completed");
  });

  it("rejects a malformed or reused payment hash", async () => {
    seed(2);
    const hash = await paymentHashFor(generatePreimage());
    const a = svc.start({ productId: "PR-1" });
    const b = svc.start({ productId: "PR-1" });
    await expect(svc.commit(a.id, "0x1234")).rejects.toMatchObject({ code: "invalid_hash" });
    await svc.commit(a.id, hash);
    await expect(svc.commit(b.id, hash)).rejects.toMatchObject({ code: "hash_in_use" });
    expect(stock()).toBe(1);
  });

  it("makes the event log append-only", async () => {
    seed();
    const order = svc.start({ productId: "PR-1" });
    expect(() => db.prepare("DELETE FROM events WHERE order_id = ?").run(order.id)).toThrow(/append-only/);
  });
});

describe("notifications", () => {
  it("reports each state change once, with who ended the order", async () => {
    seed();
    const seen: string[] = [];
    svc = new OrderService(db, escrow, policy, () => clock, {
      reconcileSeeded: true,
      notify: (e) => seen.push(`${e.to}:${e.by ?? "-"}`),
    });
    const { order, preimage } = await lockedOrder();
    await svc.reconcile(order.id); // no change, no notice
    await svc.complete({ orderId: order.id, code: preimage });
    expect(seen).toEqual(["locked:-", "completed:buyer"]);
  });

  it("never lets a failing notifier break the order", async () => {
    seed();
    svc = new OrderService(db, escrow, policy, () => clock, {
      reconcileSeeded: true,
      notify: () => {
        throw new Error("smtp down");
      },
    });
    const { order } = await lockedOrder();
    expect(order.state).toBe("locked");
  });
});

describe("short code", () => {
  it("releases with the buyer's short code, and only theirs", async () => {
    seed(2);
    const { order, preimage } = await lockedOrder();
    const short = generateShortCode();
    svc.setShortCode(order.id, await sealSecret(preimage, short, order.id));

    await expect(svc.completeWithShortCode({ sellerId: "SL-1", code: generateShortCode() })).rejects.toMatchObject({ code: "wrong_code" });
    await expect(svc.completeWithShortCode({ sellerId: "SL-2", code: short })).rejects.toMatchObject({ code: "wrong_code" });
    expect(svc.get(order.id).state).toBe("locked");

    const done = await svc.completeWithShortCode({ sellerId: "SL-1", code: short.toLowerCase().replace("-", " ") });
    expect(done.state).toBe("completed");
    expect(done.closed_by).toBe("seller");
    expect(escrow.settled.get(order.payment_hash!)).toBe(preimage);
  });

  it("can't release with a sealed copy of the wrong secret", async () => {
    seed();
    const { order } = await lockedOrder();
    const short = generateShortCode();
    svc.setShortCode(order.id, await sealSecret(generatePreimage(), short, order.id));
    await expect(svc.completeWithShortCode({ sellerId: "SL-1", code: short })).rejects.toMatchObject({ code: "wrong_code" });
    expect(svc.get(order.id).state).toBe("locked");
  });

  it("rejects malformed boxes and closed orders", async () => {
    seed();
    const { order, preimage } = await lockedOrder();
    expect(() => svc.setShortCode(order.id, { v: 1, iv: "x", ct: "y" })).toThrow();
    await svc.complete({ orderId: order.id, code: preimage });
    const box = await sealSecret(preimage, generateShortCode(), order.id);
    expect(() => svc.setShortCode(order.id, box)).toThrow(/closed/);
  });
});

describe("buyer feedback", () => {
  async function lockedWithKey() {
    const preimage = generatePreimage();
    const key = await buyerKeyFor(preimage);
    const order = svc.start({ productId: "PR-1" });
    await svc.commit(order.id, await paymentHashFor(preimage), await buyerKeyHash(key));
    return { order: await svc.payFromDemoWallet(order.id), preimage, key };
  }

  it("lets the buyer report a problem with the key from their code, once, and tells the seller", async () => {
    const told: string[] = [];
    svc = new OrderService(db, escrow, policy, () => clock, { reconcileSeeded: true, notify: (e) => told.push(`${e.to}:${e.by}`) });
    seed();
    const { order, preimage, key } = await lockedWithKey();
    expect(key).not.toBe(preimage);

    await expect(svc.report({ orderId: order.id, key: await buyerKeyFor(generatePreimage()), reason: "not_received" })).rejects.toMatchObject({
      code: "forbidden",
    });
    await expect(svc.report({ orderId: order.id, key, reason: "stolen" })).rejects.toMatchObject({ code: "bad_state" });
    await svc.report({ orderId: order.id, key, reason: "not_as_described", note: "  Wrong   colour  " });
    expect(db.prepare("SELECT reason, note FROM order_reports WHERE order_id = ?").get(order.id)).toEqual({ reason: "not_as_described", note: "Wrong colour" });
    expect(told).toContain("reported:buyer");
    await expect(svc.report({ orderId: order.id, key, reason: "other" })).rejects.toMatchObject({ code: "bad_state" });
    // The money stays locked: a report decides nothing.
    expect(svc.get(order.id).state).toBe("locked");
  });

  it("can't report on orders from before reports existed, or once the money has moved", async () => {
    seed(2);
    const { order: old } = await lockedOrder();
    await expect(svc.report({ orderId: old.id, key: await buyerKeyFor(generatePreimage()), reason: "other" })).rejects.toThrow(/before problem reports/);
    const { order, preimage, key } = await lockedWithKey();
    await svc.complete({ orderId: order.id, code: preimage });
    await expect(svc.report({ orderId: order.id, key, reason: "other" })).rejects.toMatchObject({ code: "bad_state" });
  });

  it("lets only the buyer rate, after the handover, and change their rating", async () => {
    seed();
    const { order, preimage } = await lockedWithKey();
    await expect(svc.rate({ orderId: order.id, code: preimage, stars: 5 })).rejects.toMatchObject({ code: "bad_state" });
    await svc.complete({ orderId: order.id, sellerId: "SL-1", code: preimage });
    await expect(svc.rate({ orderId: order.id, code: generatePreimage(), stars: 5 })).rejects.toMatchObject({ code: "wrong_code" });
    await expect(svc.rate({ orderId: order.id, code: preimage, stars: 6 })).rejects.toMatchObject({ code: "bad_state" });
    await svc.rate({ orderId: order.id, code: preimageToCode(preimage), stars: 4 });
    await svc.rate({ orderId: order.id, code: preimage, stars: 5, comment: " Fast and honest " });
    expect(db.prepare("SELECT seller_id, stars, comment FROM ratings").all()).toEqual([{ seller_id: "SL-1", stars: 5, comment: "Fast and honest" }]);
  });
});
