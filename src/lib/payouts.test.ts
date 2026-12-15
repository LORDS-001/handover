import { beforeEach, describe, expect, it } from "vitest";
import { openDatabase, type DB } from "./db";
import type { Escrow } from "./escrow";
import type { Hash256, PaymentStatus } from "./fiber/types";
import { MAX_CODE_TRIES, normaliseWalletId, PayoutService } from "./payouts";

const CKB = BigInt(100_000_000);
const HOUR = 3_600_000;
const hash = (n: number) => `0x${n.toString(16).padStart(64, "0")}` as Hash256;
const WALLET = `02${"ab".repeat(32)}`;
const OTHER = `03${"cd".repeat(32)}`;

class RpcError extends Error {
  name = "FiberRpcError";
}

/** A platform node that pays wallets directly by ID. */
class FakeRail implements Partial<Escrow> {
  outcome: PaymentStatus = "Success";
  later: PaymentStatus = "Success";
  throwWith: Error | null = null;
  reachable = true;
  paid: { walletId: string; amount: bigint }[] = [];
  private n = 0;
  async canReach() {
    return this.reachable;
  }
  async sendPayout(to: { walletId: string; amount: bigint }) {
    if (this.throwWith) throw this.throwWith;
    this.paid.push(to);
    return { paymentHash: hash(++this.n), status: this.outcome, error: this.outcome === "Failed" ? "no path found" : undefined };
  }
  async payoutStatus() {
    return { status: this.later };
  }
}

let db: DB;
let rail: FakeRail;
let svc: PayoutService;
let clock: number;

function completedOrder(id: string, ckb: number, opts: { seeded?: boolean; invoice?: string; practice?: boolean } = {}) {
  db.prepare(
    `INSERT INTO orders (id, product_id, seller_id, state, amount_naira, amount_rusd, invoice_address, created_at, completed_at)
     VALUES (?, 'PR-1', 'SL-1', 'completed', 1600, ?, ?, 0, 0)`,
  ).run(id, (BigInt(ckb) * CKB).toString(), opts.invoice ?? `fibt1${id}`);
  if (opts.seeded) db.prepare("INSERT INTO events (order_id, type, created_at) VALUES (?, 'seeded_demo_data', 0)").run(id);
  if (opts.practice) db.prepare("INSERT INTO events (order_id, type, created_at) VALUES (?, 'demo_wallet_paid', 0)").run(id);
}

/** Adds WALLET as the confirmed cash-out wallet, reading the code the way the route would email it. */
async function addWallet(walletId = WALLET) {
  const { code } = await svc.startWalletChange("SL-1", walletId);
  return svc.confirmWallet("SL-1", code);
}

beforeEach(() => {
  db = openDatabase(":memory:");
  db.prepare("INSERT INTO sellers (id, email, handle, shop_slug, display_name, created_at) VALUES ('SL-1','a@b.co','a','a','A',0)").run();
  db.prepare("INSERT INTO products (id, seller_id, title, price_naira, price_rusd, stock, created_at, updated_at) VALUES ('PR-1','SL-1','T',1,'1',1,0,0)").run();
  rail = new FakeRail();
  clock = 1_000_000;
  svc = new PayoutService(db, rail as unknown as Escrow, { feeBps: 100, pollMs: 1, pollTries: 3 }, () => clock);
  completedOrder("HO-1", 100);
  completedOrder("HO-2", 100, { seeded: true }); // demo data: never real money
});

describe("cash-out balance", () => {
  it("counts only real released orders, less the 1% fee", () => {
    expect(svc.summary("SL-1").available).toBe(BigInt(99) * CKB);
  });

  it("leaves out demo-wallet and simulated sales, and says how much that is", () => {
    completedOrder("HO-3", 50, { practice: true });
    completedOrder("HO-4", 50, { invoice: `sim:${hash(9)}` });
    const s = svc.summary("SL-1");
    expect(s.available).toBe(BigInt(99) * CKB);
    expect(s.practice).toBe(BigInt(99) * CKB);
  });
});

describe("cash-out wallet", () => {
  it("accepts a Fiber node ID with or without 0x, and nothing else", () => {
    expect(normaliseWalletId(` 0x${WALLET.toUpperCase()} `)).toBe(WALLET);
    expect(normaliseWalletId(`04${"ab".repeat(32)}`)).toBeNull();
    expect(normaliseWalletId("fibt1qq...")).toBeNull();
  });

  it("only counts after the emailed code is entered", async () => {
    const { code, reachable, changing } = await svc.startWalletChange("SL-1", WALLET);
    expect(code).toMatch(/^\d{6}$/);
    expect({ reachable, changing }).toEqual({ reachable: true, changing: false });
    expect(svc.destination("SL-1")).toMatchObject({ walletId: null, pendingWalletId: WALLET });
    await expect(svc.request("SL-1", CKB)).rejects.toMatchObject({ code: "no_wallet" });
    // The first wallet works straight away.
    expect(svc.confirmWallet("SL-1", code)).toMatchObject({ walletId: WALLET, activeAt: clock, previous: null });
    expect(svc.destination("SL-1")).toMatchObject({ walletId: WALLET, pendingWalletId: null });
  });

  it("drops the pending wallet after too many wrong codes", async () => {
    const { code } = await svc.startWalletChange("SL-1", WALLET);
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 1; i < MAX_CODE_TRIES; i++) {
      await expect(async () => svc.confirmWallet("SL-1", wrong)).rejects.toMatchObject({ code: "wrong_code" });
    }
    await expect(async () => svc.confirmWallet("SL-1", wrong)).rejects.toMatchObject({ code: "no_code" });
    // Even the right code is useless now.
    await expect(async () => svc.confirmWallet("SL-1", code)).rejects.toMatchObject({ code: "no_code" });
    expect(svc.destination("SL-1").walletId).toBeNull();
  });

  it("expires codes after 15 minutes", async () => {
    const { code } = await svc.startWalletChange("SL-1", WALLET);
    clock += 16 * 60_000;
    await expect(async () => svc.confirmWallet("SL-1", code)).rejects.toMatchObject({ code: "no_code" });
  });

  it("a code is tied to the wallet it was sent for", async () => {
    const first = await svc.startWalletChange("SL-1", WALLET);
    await svc.startWalletChange("SL-1", OTHER); // replaces the pending wallet
    await expect(async () => svc.confirmWallet("SL-1", first.code)).rejects.toMatchObject({ code: "wrong_code" });
  });

  it("holds cash-outs for a day after a change, and pays the new wallet after that", async () => {
    await addWallet(WALLET);
    const change = await svc.startWalletChange("SL-1", OTHER);
    expect(change.changing).toBe(true);
    expect(svc.confirmWallet("SL-1", change.code)).toMatchObject({ walletId: OTHER, previous: WALLET, activeAt: clock + 24 * HOUR });
    await expect(svc.request("SL-1", CKB)).rejects.toMatchObject({ code: "on_hold" });
    clock += 24 * HOUR + 1;
    await svc.request("SL-1", CKB);
    expect(rail.paid).toEqual([{ walletId: OTHER, amount: CKB }]);
  });

  it("limits how many codes can be sent", async () => {
    for (let i = 0; i < 5; i++) await svc.startWalletChange("SL-1", WALLET);
    await expect(svc.startWalletChange("SL-1", WALLET)).rejects.toMatchObject({ code: "rate_limited" });
    clock += HOUR + 1;
    await expect(svc.startWalletChange("SL-1", WALLET)).resolves.toBeTruthy();
  });

  it("rejects bad IDs and the wallet already saved", async () => {
    await expect(svc.startWalletChange("SL-1", "not a wallet")).rejects.toMatchObject({ code: "invalid_wallet" });
    await addWallet(WALLET);
    await expect(svc.startWalletChange("SL-1", WALLET)).rejects.toMatchObject({ code: "same_wallet" });
  });

  it("says when the wallet can't be reached yet, but still lets the seller save it", async () => {
    rail.reachable = false;
    expect((await svc.startWalletChange("SL-1", WALLET)).reachable).toBe(false);
  });
});

describe("cash-out", () => {
  beforeEach(async () => {
    await addWallet();
  });

  it("pays the confirmed wallet and takes it off the balance", async () => {
    const p = await svc.request("SL-1", BigInt(40) * CKB);
    expect(p).toMatchObject({ status: "sent", destination: WALLET, payment_hash: hash(1) });
    expect(rail.paid).toEqual([{ walletId: WALLET, amount: BigInt(40) * CKB }]);
    expect(svc.summary("SL-1")).toMatchObject({ sent: BigInt(40) * CKB, available: BigInt(59) * CKB });
  });

  it("refuses more than the balance, and nothing, without paying", async () => {
    await expect(svc.request("SL-1", BigInt(100) * CKB)).rejects.toMatchObject({ code: "too_much" });
    await expect(svc.request("SL-1", BigInt(0))).rejects.toMatchObject({ code: "no_amount" });
    expect(rail.paid).toEqual([]);
    expect(svc.list("SL-1")).toEqual([]);
  });

  it("two cash-outs can't spend the same money", async () => {
    const results = await Promise.allSettled([svc.request("SL-1", BigInt(60) * CKB), svc.request("SL-1", BigInt(60) * CKB)]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(rail.paid).toHaveLength(1);
  });

  it("gives the money back to the balance when the node refuses or the payment fails", async () => {
    rail.throwWith = new RpcError("Failed to build route");
    await expect(svc.request("SL-1", BigInt(10) * CKB)).rejects.toMatchObject({ code: "failed" });
    rail.throwWith = null;
    rail.outcome = "Failed";
    await expect(svc.request("SL-1", BigInt(10) * CKB)).rejects.toMatchObject({ code: "failed" });
    expect(svc.list("SL-1").map((p) => p.status)).toEqual(["failed", "failed"]);
    expect(svc.summary("SL-1").available).toBe(BigInt(99) * CKB);
  });

  it("keeps the money set aside if contact is lost mid-send, so it can't be paid twice", async () => {
    rail.throwWith = Object.assign(new Error("timed out"), { name: "AbortError" });
    await expect(svc.request("SL-1", BigInt(50) * CKB)).rejects.toMatchObject({ code: "uncertain" });
    expect(svc.list("SL-1")[0]).toMatchObject({ status: "pending" });
    expect(svc.summary("SL-1").available).toBe(BigInt(49) * CKB);
    await svc.reconcile(); // no payment hash to look up: stays set aside
    expect(svc.list("SL-1")[0].status).toBe("pending");
  });

  it("holds an in-flight payout against the balance until the watcher sees it land", async () => {
    rail.outcome = "Inflight";
    rail.later = "Inflight";
    const p = await svc.request("SL-1", BigInt(30) * CKB);
    expect(p.status).toBe("pending");
    expect(svc.summary("SL-1")).toMatchObject({ pending: BigInt(30) * CKB, available: BigInt(69) * CKB });
    rail.later = "Success";
    await svc.reconcile();
    expect(svc.get(p.id).status).toBe("sent");
  });

  it("is off when the payment rail can't pay out (preview mode)", async () => {
    const preview = new PayoutService(db, {} as Escrow, { feeBps: 100 });
    expect(preview.enabled).toBe(false);
    await expect(preview.request("SL-1", CKB)).rejects.toMatchObject({ code: "unavailable" });
    await expect(preview.startWalletChange("SL-1", WALLET)).rejects.toMatchObject({ code: "unavailable" });
  });
});
