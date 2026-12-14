/**
 * Starts the order watcher inside the web server (PRD Y2, Y4), so a single
 * `next start` locks paid orders and refunds expired ones. Set WATCHER=off to
 * run it as its own process instead (npm run watcher).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.WATCHER === "off") return;
  // Skip during `next build`: there's nothing to watch and the build must not touch Fiber.
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { coreServices } = await import("./server/services");
  const { startWatcher } = await import("./lib/orders/watcher");
  const interval = Number(process.env.WATCHER_INTERVAL_MS ?? 3000);
  const { orders, payouts } = coreServices();
  startWatcher(orders, interval, (line) => console.log(`[watcher] ${line}`), () => payouts.reconcile());
}
