/**
 * Standalone order watcher (PRD Y2, Y4). The web server already runs one
 * (src/instrumentation.ts); use this when the watcher should live in its own
 * process, and start the web server with WATCHER=off.
 *
 *   npm run watcher
 */
import { getConfig } from "../src/lib/config";
import { openDatabase } from "../src/lib/db";
import { OrderService } from "../src/lib/orders/service";
import { startWatcher } from "../src/lib/orders/watcher";
import { createEscrow } from "../src/lib/payments";

const INTERVAL_MS = Number(process.env.WATCHER_INTERVAL_MS ?? 3000);

const config = getConfig();
const db = openDatabase(config.DATABASE_PATH);
const orders = new OrderService(db, createEscrow({ ...config, FIBER_LOG_CALLS: "0" }, db), config, Date.now, {
  reconcileSeeded: config.ESCROW_MODE === "simulated",
});

console.log(`Watching orders every ${INTERVAL_MS}ms (${config.ESCROW_MODE} payments)`);
const stop = startWatcher(orders, INTERVAL_MS, (line) => console.log(`${new Date().toISOString()} ${line}`));
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
