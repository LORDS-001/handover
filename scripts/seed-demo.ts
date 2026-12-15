/**
 * Seeds DEMO sellers, products and 16 months of order history so every screen
 * has something to show before real orders exist.
 *
 *   npm run seed:demo
 *   npm run seed:demo -- --catalog-only  (shops and products only; safe for Fiber mode)
 *
 * These orders never touched Fiber. Each one carries a `seeded_demo_data` event,
 * and only the fixed HO-DEMO* orders have payment hashes (from src/data/demo-codes.ts).
 * Don't seed the database you demo real Fiber orders from: use
 * DATABASE_PATH=./data/demo.db. Deterministic (fixed PRNG seed). Refuses to run
 * if any seller exists.
 */
import { getConfig } from "../src/lib/config";
import type { CategoryId } from "../src/lib/catalog";
import { DEMO_CODES } from "../src/data/demo-codes";
import { openDatabase } from "../src/lib/db";
import { newOrderId } from "../src/lib/ids";
import { nairaToRusdUnits } from "../src/lib/money";
import type { OrderSource } from "../src/lib/orders/service";
import type { OrderState } from "../src/lib/orders/state";
import { paymentHashFor } from "../src/lib/secret";

const config = getConfig();
const db = openDatabase(config.DATABASE_PATH);
const catalogOnly = process.argv.includes("--catalog-only");

const existingDemoSellers = (db.prepare("SELECT COUNT(*) AS n FROM sellers WHERE id LIKE 'SL-DEMO%'").get() as { n: number }).n;
if (existingDemoSellers > 0) {
  console.error(`${config.DATABASE_PATH} already contains demo shops. Refusing to duplicate them.`);
  process.exit(1);
}
if (!catalogOnly && (db.prepare("SELECT COUNT(*) AS n FROM sellers").get() as { n: number }).n > 0) {
  console.error(`${config.DATABASE_PATH} already has sellers. Use --catalog-only to add demo shops without orders.`);
  process.exit(1);
}

// mulberry32
let seed = 20261211;
const rand = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = <T,>(items: readonly (readonly [T, number])[]): T => {
  let r = rand() * items.reduce((s, [, w]) => s + w, 0);
  for (const [v, w] of items) if ((r -= w) <= 0) return v;
  return items[0][0];
};

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const MIN = 60_000;
const now = Date.now();
const rusd = (naira: number) => nairaToRusdUnits(naira, config.NAIRA_PER_RUSD, config.RUSD_DECIMALS).toString();

/** `image` is a file under public/images/products (credits in public/images/CREDITS.md). */
type ProductSeed = { title: string; price: number; stock: number; weight: number; description: string; image: string };
type SellerSeed = {
  id: string;
  email: string;
  handle: string;
  slug: string;
  name: string;
  bio: string;
  location: string;
  verified: boolean;
  category: CategoryId;
  /** Files under public/images/sellers. */
  avatar: string;
  cover: string;
  /** Days of history and orders per day at the start / end of it. */
  historyDays: number;
  rate: [number, number];
  products: ProductSeed[];
};

const SELLERS: SellerSeed[] = [
  {
    id: "SL-DEMO0001",
    email: "tola@demo.handover",
    handle: "tolathrift",
    slug: "tola-thrift",
    avatar: "tola-avatar.webp",
    cover: "tola-cover.webp",
    name: "Tola Thrift (Demo)",
    bio: "Curated thrift from Yaba market. Pickup in Yaba or rider drop-off across Lagos.",
    location: "Yaba, Lagos",
    verified: true,
    category: "fashion",
    historyDays: 480,
    rate: [0.25, 1.85],
    products: [
      { title: "Vintage Levi's denim jacket", price: 25_000, stock: 3, weight: 6, description: "Classic trucker cut, size M. Light fading on the sleeves, no tears. Washed and steamed.", image: "denim-jacket.webp" },
      { title: "Oversized band tee, washed black", price: 9_500, stock: 12, weight: 10, description: "Heavyweight cotton, boxy fit. Fits M to XL. Print is cracked in a good way.", image: "band-tee.webp" },
      { title: "Y2K cargo trousers", price: 14_000, stock: 5, weight: 7, description: "Low rise, six pockets, adjustable hem. Waist 30-32.", image: "cargo-trousers.webp" },
      { title: "Embroidered kaftan shirt, blue", price: 32_000, stock: 4, weight: 4, description: "Sky-blue kaftan with hand-embroidered neckline and cuffs. Relaxed fit, sizes M to XL. Made in Abeokuta.", image: "kaftan-shirt.webp" },
      { title: "Nike Air Force 1, UK 9", price: 48_000, stock: 2, weight: 3, description: "White on white, worn twice. Comes with the original box.", image: "air-force-1.webp" },
      { title: "Corduroy cap, mustard", price: 6_500, stock: 15, weight: 8, description: "Soft mustard corduroy with a woven patch. Adjustable strap, one size.", image: "corduroy-cap.webp" },
      { title: "Thrifted leather loafers", price: 21_000, stock: 0, weight: 3, description: "Tan horsebit loafers, UK 8. Resoled and polished.", image: "loafers.webp" },
      { title: "Linen shirt, cream", price: 12_500, stock: 8, weight: 6, description: "Breathable linen, short sleeve, size L. Perfect for Lagos heat.", image: "linen-shirt.webp" },
    ],
  },
  {
    id: "SL-DEMO0002",
    email: "gadgets@demo.handover",
    handle: "lekkigadgets",
    slug: "lekki-gadgets",
    avatar: "lekki-avatar.webp",
    cover: "lekki-cover.webp",
    name: "Lekki Gadgets (Demo)",
    bio: "UK-used phones and accessories, tested before sale. Meet at our Lekki Phase 1 shop.",
    location: "Lekki, Lagos",
    verified: true,
    category: "gadgets",
    historyDays: 300,
    rate: [0.1, 0.6],
    products: [
      { title: "iPhone 13, 128GB, UK used", price: 385_000, stock: 3, weight: 5, description: "Battery health 89%. Face ID works. Small scratch on the back glass.", image: "iphone.webp" },
      { title: "Samsung Galaxy A54, 256GB", price: 245_000, stock: 2, weight: 3, description: "Awesome Lime colour, boxed, with charger.", image: "galaxy.webp" },
      { title: "AirPods Pro (2nd gen)", price: 145_000, stock: 4, weight: 4, description: "Sealed box. USB-C case.", image: "airpods-pro.webp" },
      { title: "20,000mAh power bank", price: 18_500, stock: 20, weight: 8, description: "Fast charging, two USB-A and one USB-C. Survives a full NEPA blackout.", image: "power-bank.webp" },
      { title: "MacBook Air M1, 8GB/256GB", price: 520_000, stock: 1, weight: 1, description: "Space grey, 92 battery cycles. Includes original charger.", image: "macbook-air.webp" },
    ],
  },
  {
    id: "SL-DEMO0003",
    email: "ada@demo.handover",
    handle: "mamaadakitchen",
    slug: "mama-ada-kitchen",
    avatar: "ada-avatar.webp",
    cover: "ada-cover.webp",
    name: "Mama Ada's Kitchen (Demo)",
    bio: "Home-cooked party trays and soups. Order a day ahead. Pickup in Surulere.",
    location: "Surulere, Lagos",
    verified: false,
    category: "food",
    historyDays: 120,
    rate: [0.2, 0.7],
    products: [
      { title: "Jollof party tray (serves 10)", price: 45_000, stock: 6, weight: 6, description: "Smoky party jollof with fried plantain and chicken.", image: "jollof-tray.webp" },
      { title: "Egusi soup, 2 litres", price: 22_000, stock: 8, weight: 5, description: "With assorted meat and stockfish. Frozen in a sealed bowl.", image: "egusi-soup.webp" },
      { title: "Small chops box", price: 15_000, stock: 10, weight: 7, description: "Puff-puff, samosa, spring rolls and peppered gizzard for 6.", image: "small-chops.webp" },
      { title: "Zobo, 6 bottles", price: 6_000, stock: 24, weight: 8, description: "Hibiscus with ginger and pineapple. No added sugar option on request.", image: "zobo.webp" },
    ],
  },
  {
    id: "SL-DEMO0004",
    email: "kemi@demo.handover",
    handle: "glowbykemi",
    slug: "glow-by-kemi",
    avatar: "kemi-avatar.webp",
    cover: "kemi-cover.webp",
    name: "Glow by Kemi (Demo)",
    bio: "Skincare made for Nigerian weather. Shea, black soap and gentle actives.",
    location: "Ikeja, Lagos",
    verified: true,
    category: "beauty",
    historyDays: 200,
    rate: [0.15, 0.8],
    products: [
      { title: "Shea butter body cream, 250ml", price: 8_500, stock: 30, weight: 8, description: "Unrefined shea whipped with coconut oil. Lightly scented.", image: "shea-cream.webp" },
      { title: "African black soap bar", price: 3_500, stock: 50, weight: 9, description: "Traditional ose dudu from Ogun. Pack of two.", image: "black-soap.webp" },
      { title: "Vitamin C serum, 30ml", price: 14_000, stock: 12, weight: 5, description: "10% vitamin C for dark spots. Store away from sunlight.", image: "serum.webp" },
      { title: "Glow starter kit", price: 24_000, stock: 6, weight: 3, description: "Cleanser, serum and body cream in a gift box.", image: "glow-kit.webp" },
    ],
  },
  {
    id: "SL-DEMO0005",
    email: "home@demo.handover",
    handle: "ikoyihome",
    slug: "ikoyi-home-co",
    avatar: "ikoyi-avatar.webp",
    cover: "ikoyi-cover.webp",
    name: "Ikoyi Home Co. (Demo)",
    bio: "Handwoven baskets, rattan and small furniture from Nigerian makers.",
    location: "Ikoyi, Lagos",
    verified: false,
    category: "home",
    historyDays: 25,
    rate: [0.05, 0.25],
    products: [
      { title: "Handwoven raffia basket", price: 12_000, stock: 9, weight: 5, description: "Made in Oyo, with carry handles. Great for market runs, laundry or plants.", image: "raffia-basket.webp" },
      { title: "Rattan bistro chair", price: 38_000, stock: 3, weight: 2, description: "Woven rattan seat and back on a bentwood frame. Natural finish.", image: "rattan-chair.webp" },
      { title: "Indigo print pillow cover", price: 9_000, stock: 14, weight: 4, description: "Hand-printed indigo and white cotton, zip closure. 45 x 45cm.", image: "pillow.webp" },
    ],
  },
];

const SOURCES = [
  ["instagram", 42],
  ["whatsapp", 36],
  ["x", 10],
  ["direct", 12],
] as const satisfies readonly (readonly [OrderSource, number])[];

/** A pool of buyers with a long tail, so some buy again (repeat buyers). */
const buyer = () => `buyer-${String(Math.floor(Math.pow(rand(), 1.8) * 260)).padStart(3, "0")}@demo.handover`;

async function main() {
  const hashes = catalogOnly ? {} : Object.fromEntries(
    await Promise.all(Object.entries(DEMO_CODES).map(async ([id, code]) => [id, await paymentHashFor(code)] as const)),
  );

  const insertOrder = db.prepare(
    `INSERT INTO orders (id, product_id, seller_id, buyer_contact, payment_hash, state, amount_naira, amount_rusd,
       invoice_address, stock_reserved, created_at, payment_due_at, expires_at, locked_at, completed_at, closed_at, source)
     VALUES (@id, @product_id, @seller_id, @buyer_contact, @payment_hash, @state, @amount_naira, @amount_rusd,
       NULL, @stock_reserved, @created_at, @payment_due_at, @expires_at, @locked_at, @completed_at, @closed_at, @source)`,
  );
  // [SIMULATED] Open demo orders get a stand-in invoice so ESCROW_MODE=simulated can release or refund them.
  // With real Fiber nodes the watcher skips seeded orders (they never touched a node).
  const insertSimInvoice = db.prepare(
    `INSERT INTO sim_invoices (payment_hash, amount, status, created_at, expires_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const insertEvent = db.prepare(
    "INSERT INTO events (order_id, type, payload_json, created_at) VALUES (?, 'seeded_demo_data', '{}', ?)",
  );

  let orders = 0;
  db.transaction(() => {
    for (const [sIndex, s] of SELLERS.entries()) {
      const start = catalogOnly ? now : now - s.historyDays * DAY;
      db.prepare(
        `INSERT INTO sellers (id, email, handle, shop_slug, display_name, bio, created_at, location, verified, avatar_url, cover_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        s.id, s.email, s.handle, s.slug, s.name, s.bio, start - 20 * DAY, s.location, !catalogOnly && s.verified ? 1 : 0,
        `/images/sellers/${s.avatar}`, `/images/sellers/${s.cover}`,
      );

      const productIds = s.products.map((p, i) => {
        const id = `PR-DEMO${sIndex + 1}${String(i + 1).padStart(3, "0")}`;
        const created = start - 10 * DAY + i * DAY;
        db.prepare(
          `INSERT INTO products (id, seller_id, title, description, price_naira, price_rusd, stock, status, created_at, updated_at, category, handover_address)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)`,
        ).run(id, s.id, p.title, p.description, p.price, rusd(p.price), p.stock, created, created, s.category, s.location);
        db.prepare("INSERT INTO product_images (id, product_id, url, position) VALUES (?, ?, ?, 0)").run(
          `IM-${id.slice(3)}`,
          id,
          `/images/products/${p.image}`,
        );
        return id;
      });

      if (catalogOnly) continue;

      const add = (
        createdAt: number,
        state: OrderState,
        fixed?: { id: string; productIndex?: number; hash?: string; lockedAgo?: number },
      ) => {
        const pi = fixed?.productIndex ?? pick(s.products.map((p, i) => [i, p.weight] as const));
        const p = s.products[pi];
        const paid = state !== "cancelled" && state !== "awaiting_payment" && state !== "created";
        const lockedAt = paid ? createdAt + Math.round((1 + rand() * 4) * MIN) : null;
        const completedAt = state === "completed" && lockedAt ? lockedAt + Math.round((1 + rand() * 9) * HOUR) : null;
        const closedAt =
          state === "expired_refunded" && lockedAt ? lockedAt + 12 * HOUR : state === "cancelled" ? createdAt + 15 * MIN : null;
        const id = fixed?.id ?? newOrderId();
        insertOrder.run({
          id,
          product_id: productIds[pi],
          seller_id: s.id,
          buyer_contact: buyer(),
          payment_hash: fixed?.hash ?? null,
          state,
          amount_naira: p.price,
          amount_rusd: rusd(p.price),
          stock_reserved: state === "locked" || state === "awaiting_payment" ? 1 : 0,
          created_at: createdAt,
          payment_due_at: createdAt + 15 * MIN,
          expires_at: lockedAt ? lockedAt + 12 * HOUR : null,
          locked_at: lockedAt,
          completed_at: completedAt,
          closed_at: completedAt ?? closedAt,
          source: pick(SOURCES),
        });
        insertEvent.run(id, createdAt);
        if (fixed?.hash && (state === "locked" || state === "awaiting_payment")) {
          db.prepare("UPDATE orders SET invoice_address = ? WHERE id = ?").run(`sim:${fixed.hash}`, id);
          insertSimInvoice.run(fixed.hash, rusd(p.price), state === "locked" ? "Received" : "Open", createdAt, createdAt + 15 * MIN, createdAt);
        }
        orders++;
      };

      // History: volume grows over time, with a December bump.
      for (let day = start; day < now - DAY; day += DAY) {
        const progress = (day - start) / (now - start);
        const december = new Date(day).getUTCMonth() === 11 ? 1.6 : 1;
        const expected = (s.rate[0] + progress * (s.rate[1] - s.rate[0])) * december;
        const n = Math.floor(expected + rand());
        for (let k = 0; k < n; k++) {
          add(day + Math.round((8 + rand() * 13) * HOUR), pick([["completed", 88], ["expired_refunded", 5], ["cancelled", 7]] as const));
        }
      }

      if (s.id === "SL-DEMO0001") {
        // Fixed orders for walking through every buyer and seller state.
        add(now - 3 * HOUR, "locked", { id: "HO-DEMOLCK1", productIndex: 0, hash: hashes["HO-DEMOLCK1"] });
        add(now - 50 * MIN, "locked", { id: "HO-DEMOLCK2", productIndex: 1, hash: hashes["HO-DEMOLCK2"] });
        add(now - 20 * MIN, "locked", { id: "HO-DEMOLCK3", productIndex: 7, hash: hashes["HO-DEMOLCK3"] });
        add(now - 4 * MIN, "awaiting_payment", { id: "HO-DEMOPAY1", productIndex: 5, hash: hashes["HO-DEMOPAY1"] });
        add(now - 6 * HOUR, "completed", { id: "HO-DEMODONE", productIndex: 3, hash: hashes["HO-DEMODONE"] });
        add(now - 30 * HOUR, "expired_refunded", { id: "HO-DEMORFND", productIndex: 2, hash: hashes["HO-DEMORFND"] });
      }
    }

    // Tola follows two other sellers (Following page).
    if (!catalogOnly) {
      const follow = db.prepare("INSERT INTO follows (follower_id, seller_id, created_at) VALUES (?, ?, ?)");
      follow.run("SL-DEMO0001", "SL-DEMO0002", now - 40 * DAY);
      follow.run("SL-DEMO0001", "SL-DEMO0004", now - 12 * DAY);
    }
  })();

  console.log(
    `Seeded ${SELLERS.length} ${catalogOnly ? "demo shops" : "sellers"}, ${SELLERS.reduce((n, s) => n + s.products.length, 0)} products and ${orders} orders into ${config.DATABASE_PATH}`,
  );
  if (!catalogOnly) console.log("Demo orders: HO-DEMOLCK1..3 (locked), HO-DEMOPAY1, HO-DEMODONE, HO-DEMORFND");
}

main();
