import { beforeEach, describe, expect, it } from "vitest";
import { openDatabase, type DB } from "./db";
import type { Escrow, PaymentRequest } from "./escrow";
import type { Hash256, PaymentStatus } from "./fiber/types";
import { PayoutService } from "./payouts";

const CKB = BigInt(100_000_000);
const hash = (n: number) => `0x${n.toString(16).padStart(64, "0")}` as Hash256;

/** A platform node that can read and pay payment requests. */
class FakeRail implements Partial<Escrow> {
  requests = new Map<string, PaymentRequest>();
  outcome: PaymentStatus = "Success";
  later: PaymentStatus = "Success";
  paid: string[] = [];
  async readPaymentRequest(invoice: string) {
    const r = this.requests.get(invoice);
    if (!r) throw new Error("invalid invoice");
    return r;
  }
  async sendPayout(invoice: string) {
    this.paid.push(invoice);
    return { status: this.outcome, error: this.outcome === "Failed" ? "no path found" : undefined };
  }
  async payoutStatus() {
    return { status: this.later };
  }
}

let db: DB;
let rail: FakeRail;
let svc: PayoutService;

function completedOrder(id: string, ckb: number, seeded = false) {
  db.prepare(
    `INSERT INTO orders (id, product_id, seller_id, state, amount_naira, amount_rusd, created_at, completed_at)
     VALUES (?, 'PR-1', 'SL-1', 'completed', 1600, ?, 0, 0)`,
  ).run(id, (BigInt(ckb) * CKB).toString());
  if (seeded) db.prepare("INSERT INTO events (order_id, type, created_at) VALUES (?, 'seeded_demo_data', 0)").run(id);
}

beforeEach(() => {
  db = openDatabase(":memory:");
  db.prepare("INSERT INTO sellers (id, email, handle, shop_slug, display_name, created_at) VALUES ('SL-1','a@b.co','a','a','A',0)").run();
  db.prepare("INSERT INTO products (id, seller_id, title, price_naira, price_rusd, stock, created_at, updated_at) VALUES ('PR-1','SL-1','T',1,'1',1,0,0)").run();
  rail = new FakeRail();
  svc = new PayoutService(db, rail as unknown as Escrow, { currency: "Fibt", feeBps: 100, pollMs: 1, pollTries: 3 });
  completedOrder("HO-1", 100);
  completedOrder("HO-2", 100, true); // demo data: never real money
});

const ask = (invoice: string, ckb: number | null, currency = "Fibt", n = 1) =>
  rail.requests.set(invoice, { paymentHash: hash(n), amount: ckb === null ? null : BigInt(ckb) * CKB, currency });

describe("seller cash-out", () => {
  it("counts only real released orders, less the 1% fee", () => {
    expect(svc.summary("SL-1").available).toBe(BigInt(99) * CKB);
  });

  it("pays a valid request and takes it off the balance", async () => {
    ask("fibt-a", 40);
    const p = await svc.request("SL-1", "  fibt-a \n");
    expect(p.status).toBe("sent");
    expect(rail.paid).toEqual(["fibt-a"]);
    expect(svc.summary("SL-1")).toMatchObject({ sent: BigInt(40) * CKB, available: BigInt(59) * CKB });
  });

  it("refuses more than the balance, without paying", async () => {
    ask("fibt-big", 100);
    await expect(svc.request("SL-1", "fibt-big")).rejects.toMatchObject({ code: "too_much" });
    expect(rail.paid).toEqual([]);
    expect(svc.list("SL-1")).toEqual([]);
  });

  it("refuses unreadable, open-amount and other-network requests", async () => {
    await expect(svc.request("SL-1", "garbage")).rejects.toMatchObject({ code: "invalid_request" });
    ask("fibt-open", null);
    await expect(svc.request("SL-1", "fibt-open")).rejects.toMatchObject({ code: "no_amount" });
    ask("fibb-main", 1, "Fibb");
    await expect(svc.request("SL-1", "fibb-main")).rejects.toMatchObject({ code: "wrong_network" });
    expect(rail.paid).toEqual([]);
  });

  it("won't pay the same request twice", async () => {
    ask("fibt-a", 10);
    await svc.request("SL-1", "fibt-a");
    await expect(svc.request("SL-1", "fibt-a")).rejects.toMatchObject({ code: "duplicate" });
    expect(rail.paid).toHaveLength(1);
  });

  it("gives the money back to the balance when the payment fails", async () => {
    ask("fibt-a", 10);
    rail.outcome = "Failed";
    await expect(svc.request("SL-1", "fibt-a")).rejects.toMatchObject({ code: "failed" });
    expect(svc.list("SL-1")[0]).toMatchObject({ status: "failed", error: "no path found" });
    expect(svc.summary("SL-1").available).toBe(BigInt(99) * CKB);
    // The same request can be tried again once the first attempt failed.
    rail.outcome = "Success";
    expect((await svc.request("SL-1", "fibt-a")).status).toBe("sent");
  });

  it("holds an in-flight payout against the balance until the watcher sees it land", async () => {
    ask("fibt-a", 30);
    rail.outcome = "Inflight";
    rail.later = "Inflight";
    const p = await svc.request("SL-1", "fibt-a");
    expect(p.status).toBe("pending");
    expect(svc.summary("SL-1")).toMatchObject({ pending: BigInt(30) * CKB, available: BigInt(69) * CKB });
    rail.later = "Success";
    await svc.reconcile();
    expect(svc.get(p.id).status).toBe("sent");
  });

  it("is off when the payment rail can't pay out (preview mode)", async () => {
    const preview = new PayoutService(db, {} as Escrow, { currency: "Fibt", feeBps: 100 });
    expect(preview.enabled).toBe(false);
    await expect(preview.request("SL-1", "fibt-a")).rejects.toMatchObject({ code: "unavailable" });
  });
});
