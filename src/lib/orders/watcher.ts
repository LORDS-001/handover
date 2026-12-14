import type { OrderService } from "./service";

/**
 * PRD Y2, Y4: bring every open order in line with its invoice. Locks paid
 * orders, cancels unpaid ones and refunds expired holds. Safe to run from more
 * than one process: each change is a compare-and-set on the order's state.
 */
export async function reconcileOpenOrders(orders: OrderService, log: (line: string) => void = () => undefined) {
  for (const id of orders.openOrderIds()) {
    const before = orders.get(id).state;
    try {
      const after = (await orders.reconcile(id)).state;
      if (after !== before) log(`${id}: ${before} → ${after}`);
    } catch (error) {
      log(`${id}: reconcile failed ${String(error)}`);
    }
  }
}

/** Runs once immediately (to catch up after a restart, PRD §16), then on an interval. `also` runs each round too (seller payouts in flight). */
export function startWatcher(orders: OrderService, intervalMs: number, log: (line: string) => void, also?: () => Promise<void>) {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const loop = async () => {
    await reconcileOpenOrders(orders, log);
    if (also) await also().catch((error) => log(`extra check failed ${String(error)}`));
    if (!stopped) timer = setTimeout(loop, intervalMs);
  };
  void loop();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
