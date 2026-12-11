/**
 * Order watcher (PRD Y2, Y4): polls open orders against the seller node,
 * locks paid orders, cancels unpaid ones and refunds expired holds.
 * Runs once on start to reconcile after a restart (PRD §16), then every few seconds.
 *
 *   npm run watcher
 */
import { getConfig } from "../src/lib/config";
import { openDatabase } from "../src/lib/db";
import { FiberEscrow } from "../src/lib/escrow";
import { OrderService } from "../src/lib/orders/service";

const INTERVAL_MS = Number(process.env.WATCHER_INTERVAL_MS ?? 3000);

const config = getConfig();
const orders = new OrderService(openDatabase(config.DATABASE_PATH), new FiberEscrow({ ...config, FIBER_LOG_CALLS: "0" }), config);

let running = true;
process.on("SIGINT", () => (running = false));
process.on("SIGTERM", () => (running = false));

async function tick() {
  for (const id of orders.openOrderIds()) {
    const before = orders.get(id).state;
    try {
      const after = (await orders.reconcile(id)).state;
      if (after !== before) console.log(`${new Date().toISOString()} ${id}: ${before} → ${after}`);
    } catch (error) {
      console.error(`${new Date().toISOString()} ${id}: reconcile failed`, String(error));
    }
  }
}

(async () => {
  console.log(`Watching orders every ${INTERVAL_MS}ms (seller node ${config.FIBER_SELLER_RPC_URL})`);
  while (running) {
    await tick();
    await new Promise((r) => setTimeout(r, INTERVAL_MS));
  }
})();
