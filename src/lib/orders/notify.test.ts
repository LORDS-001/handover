import { describe, expect, it } from "vitest";
import { parseConfig } from "../config";
import { openDatabase } from "../db";
import { escapeHtml } from "../email";
import { BUYER_EMAILS_PER_DAY, createOrderNotifier, orderNotices, type NoticeOrder } from "./notify";

const order: NoticeOrder = {
  id: "HO-ABC123",
  item: "Vintage denim jacket",
  amountNaira: 25000,
  expiresAt: Date.UTC(2026, 11, 14, 18, 0),
  sellerName: "Tola",
  sellerEmail: "tola@example.com",
  buyerContact: "buyer@example.com",
};
const url = "https://handover.test";

describe("order emails", () => {
  it("tells both sides when money locks, with links to their own pages", () => {
    const [seller, buyer] = orderNotices(order, "locked", null, url);
    expect(seller.to).toBe("tola@example.com");
    expect(seller.button.url).toBe("https://handover.test/dashboard/orders/HO-ABC123");
    expect(seller.lines.join(" ")).toMatch(/rider/);
    expect(seller.lines.join(" ")).toContain("Buyer's contact: buyer@example.com");
    expect(buyer.to).toBe("buyer@example.com");
    expect(buyer.button.url).toBe("https://handover.test/o/HO-ABC123");
    expect(buyer.lines.join(" ")).toContain("₦25,000");
    expect(buyer.lines.join(" ")).not.toContain("Handover address");
  });

  it("tells the buyer where to collect the item", () => {
    const [, buyer] = orderNotices({ ...order, address: "Shop 4, Yaba Market, Lagos" }, "locked", null, url);
    expect(buyer.lines).toContain("Handover address: Shop 4, Yaba Market, Lagos");
  });

  it("says who released or refunded", () => {
    expect(orderNotices(order, "completed", "buyer", url)[0].lines[0]).toMatch(/buyer confirmed/);
    expect(orderNotices(order, "completed", "seller", url)[0].lines[0]).toMatch(/You scanned/);
    expect(orderNotices(order, "expired_refunded", "seller", url)[1].lines[0]).toMatch(/Tola couldn't complete/);
    expect(orderNotices(order, "expired_refunded", "timeout", url)[1].lines[0]).toMatch(/hold ended/);
  });

  it("doesn't promise a cash-out for demo-wallet test money", () => {
    expect(orderNotices(order, "completed", "seller", url)[0].lines[1]).toMatch(/now in your wallet/);
    expect(orderNotices({ ...order, testMoney: true }, "completed", "seller", url)[0].lines[1]).toMatch(/can't be cashed out/);
  });

  it("only emails the buyer if they left an email address", () => {
    expect(orderNotices({ ...order, buyerContact: "+234 801 234 5678" }, "locked", null, url)).toHaveLength(1);
    expect(orderNotices({ ...order, buyerContact: null }, "completed", "buyer", url)).toHaveLength(1);
  });

  it("sends nothing for other states", () => {
    expect(orderNotices(order, "cancelled", null, url)).toEqual([]);
  });

  it("escapes shop and item names in HTML", () => {
    expect(escapeHtml(`<b>"Tola's" & co</b>`)).toBe("&lt;b&gt;&quot;Tola&#39;s&quot; &amp; co&lt;/b&gt;");
  });

  it("loads the order and sends in the background, skipping seeded demo orders", async () => {
    const db = openDatabase(":memory:");
    db.prepare("INSERT INTO sellers (id, email, handle, shop_slug, display_name, created_at) VALUES ('SL-1','tola@example.com','tola','tola','Tola',0)").run();
    db.prepare(
      "INSERT INTO products (id, seller_id, title, price_naira, price_rusd, stock, created_at, updated_at) VALUES ('PR-1','SL-1','Jacket',25000,'1',1,0,0)",
    ).run();
    for (const id of ["HO-1", "HO-2"]) {
      db.prepare(
        "INSERT INTO orders (id, product_id, seller_id, buyer_contact, state, amount_naira, amount_rusd, created_at) VALUES (?, 'PR-1','SL-1','b@example.com','locked',25000,'1',0)",
      ).run(id);
    }
    db.prepare("INSERT INTO events (order_id, type, created_at) VALUES ('HO-2', 'seeded_demo_data', 0)").run();

    const sent: string[] = [];
    const config = parseConfig({ SMTP_HOST: "smtp.test", SMTP_USER: "u", SMTP_PASS: "p", APP_URL: "https://handover.test/" });
    const notify = createOrderNotifier(config, db, async (_c, n) => {
      sent.push(`${n.to} ${n.button.url}`);
    });
    notify({ orderId: "HO-1", to: "locked", by: null });
    notify({ orderId: "HO-2", to: "locked", by: null });
    notify({ orderId: "HO-1", to: "cancelled", by: null });
    await Promise.resolve();
    expect(sent).toEqual(["tola@example.com https://handover.test/dashboard/orders/HO-1", "b@example.com https://handover.test/o/HO-1"]);
  });

  it("caps how many emails one buyer address gets in a day, but always tells the seller", async () => {
    const db = openDatabase(":memory:");
    db.prepare("INSERT INTO sellers (id, email, handle, shop_slug, display_name, created_at) VALUES ('SL-1','tola@example.com','tola','tola','Tola',0)").run();
    db.prepare(
      "INSERT INTO products (id, seller_id, title, price_naira, price_rusd, stock, created_at, updated_at) VALUES ('PR-1','SL-1','Jacket',25000,'1',1,0,0)",
    ).run();
    db.prepare(
      "INSERT INTO orders (id, product_id, seller_id, buyer_contact, state, amount_naira, amount_rusd, created_at) VALUES ('HO-1', 'PR-1','SL-1','Victim@Example.com','locked',25000,'1',0)",
    ).run();
    const sent: string[] = [];
    const config = parseConfig({ SMTP_HOST: "smtp.test", SMTP_USER: "u", SMTP_PASS: "p" });
    const notify = createOrderNotifier(config, db, async (_c, n) => {
      sent.push(n.to);
    });
    for (let i = 0; i < BUYER_EMAILS_PER_DAY + 3; i++) notify({ orderId: "HO-1", to: "locked", by: null });
    await Promise.resolve();
    expect(sent.filter((to) => to === "tola@example.com")).toHaveLength(BUYER_EMAILS_PER_DAY + 3);
    expect(sent.filter((to) => to !== "tola@example.com")).toHaveLength(BUYER_EMAILS_PER_DAY);
  });
});

describe("problem reports", () => {
  it("tells only the seller what the buyer said, and that the money stays locked", () => {
    const notices = orderNotices({ ...order, report: { reason: "not_received", note: "Rider never came" } }, "reported", "buyer", url);
    expect(notices).toHaveLength(1);
    const [seller] = notices;
    expect(seller.to).toBe("tola@example.com");
    expect(seller.subject).toBe("Problem reported: Vintage denim jacket");
    expect(seller.lines.join(" ")).toContain("I haven't received it");
    expect(seller.lines.join(" ")).toContain('"Rider never came"');
    expect(seller.lines.join(" ")).toMatch(/stays locked/);
    expect(seller.lines.join(" ")).toContain("buyer@example.com");
  });
});
