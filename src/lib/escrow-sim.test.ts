import { beforeEach, describe, expect, it } from "vitest";
import { openDatabase, type DB } from "./db";
import { SimulatedEscrow } from "./escrow-sim";
import { OrderService } from "./orders/service";
import { reconcileOpenOrders } from "./orders/watcher";
import { generatePreimage, paymentHashFor, preimageToCode } from "./secret";

const policy = { PAYMENT_WINDOW_MINUTES: 15, ORDER_HOLD_HOURS: 12, CODE_ATTEMPT_LIMIT: 3, CODE_ATTEMPT_WINDOW_MINUTES: 10 };

let db: DB;
let clock: number;
let svc: OrderService;
let escrow: SimulatedEscrow;

beforeEach(() => {
  db = openDatabase(":memory:");
  clock = 5_000_000;
  escrow = new SimulatedEscrow(db, () => clock);
  svc = new OrderService(db, escrow, policy, () => clock);
  db.prepare("INSERT INTO sellers (id, email, handle, shop_slug, display_name, created_at) VALUES ('SL-1','a@b.c','t','t','T',0)").run();
  db.prepare(
    `INSERT INTO products (id, seller_id, title, price_naira, price_rusd, stock, status, created_at, updated_at)
     VALUES ('PR-1','SL-1','Jacket',25000,'1500000000',1,'active',0,0)`,
  ).run();
});

const stock = () => (db.prepare("SELECT stock FROM products WHERE id = 'PR-1'").get() as { stock: number }).stock;
const invoice = (hash: string) =>
  (db.prepare("SELECT status FROM sim_invoices WHERE payment_hash = ?").get(hash) as { status: string }).status;

async function lock() {
  const preimage = generatePreimage();
  const order = svc.start({ productId: "PR-1" });
  await svc.commit(order.id, await paymentHashFor(preimage));
  return { order: await svc.payFromDemoWallet(order.id), preimage };
}

describe("simulated payment rail through the order service", () => {
  it("locks on payment and releases only with the buyer's code", async () => {
    const { order, preimage } = await lock();
    expect(order.state).toBe("locked");
    expect(invoice(order.payment_hash!)).toBe("Received");

    await expect(svc.complete({ orderId: order.id, sellerId: "SL-1", code: preimageToCode(generatePreimage()) })).rejects.toMatchObject({
      code: "wrong_code",
    });
    expect(invoice(order.payment_hash!)).toBe("Received");

    const done = await svc.complete({ orderId: order.id, sellerId: "SL-1", code: preimageToCode(preimage) });
    expect(done.state).toBe("completed");
    expect(invoice(order.payment_hash!)).toBe("Paid");
  });

  it("refunds an expired hold through the watcher and restores stock", async () => {
    const { order } = await lock();
    expect(stock()).toBe(0);
    clock += 12 * 3_600_000 + 1;
    await reconcileOpenOrders(svc);
    expect(svc.get(order.id).state).toBe("expired_refunded");
    expect(invoice(order.payment_hash!)).toBe("Cancelled");
    expect(stock()).toBe(1);
  });

  it("closes an unpaid order when the payment window lapses", async () => {
    const preimage = generatePreimage();
    const order = svc.start({ productId: "PR-1" });
    await svc.commit(order.id, await paymentHashFor(preimage));
    clock += 16 * 60_000;
    await reconcileOpenOrders(svc);
    expect(svc.get(order.id).state).toBe("cancelled");
    expect(stock()).toBe(1);
    await expect(svc.payFromDemoWallet(order.id)).rejects.toMatchObject({ code: "bad_state" });
  });

  it("won't settle with a preimage for a different hash", async () => {
    const { order } = await lock();
    await expect(escrow.settle(order.payment_hash!, generatePreimage())).rejects.toThrow(/doesn't match/);
  });
});
