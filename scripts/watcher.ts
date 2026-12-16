/**
 * Standalone order watcher (PRD Y2, Y4). The web server already runs one
 * (src/instrumentation.ts); use this when the watcher should live in its own
 * process, and start the web server with WATCHER=off.
 *
 *   npm run watcher
 */
import { getConfig } from "../src/lib/config";
import { openDatabase } from "../src/lib/db";
import { createOrderNotifier } from "../src/lib/orders/notify";
import { OrderService } from "../src/lib/orders/service";
import { startWatcher } from "../src/lib/orders/watcher";
import { createEscrow } from "../src/lib/payments";
import { PayoutService } from "../src/lib/payouts";
import { PLATFORM_FEE_RATE } from "../src/lib/catalog";
import { allNotifiers, createInAppNotifier } from "../src/lib/notifications";
import { PushService, pushSubject } from "../src/lib/push";

const INTERVAL_MS = Number(process.env.WATCHER_INTERVAL_MS ?? 3000);

const config = getConfig();
const db = openDatabase(config.DATABASE_PATH);
const orders = new OrderService(db, createEscrow({ ...config, FIBER_LOG_CALLS: "0" }, db), config, Date.now, {
  reconcileSeeded: config.ESCROW_MODE === "simulated",
  notify: allNotifiers(createOrderNotifier(config, db), createInAppNotifier(db, new PushService(db, pushSubject(config.APP_URL)))),
});

console.log(`Watching orders every ${INTERVAL_MS}ms (${config.ESCROW_MODE} payments)`);
const escrow = createEscrow({ ...config, FIBER_LOG_CALLS: "0" }, db);
const payouts = new PayoutService(db, escrow, { feeBps: Math.round(PLATFORM_FEE_RATE * 10_000) });
const stop = startWatcher(
  orders,
  INTERVAL_MS,
  (line) => console.log(`${new Date().toISOString()} ${line}`),
  () => payouts.reconcile(),
);
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
