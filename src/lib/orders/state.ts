/**
 * Order state machine (PRD §8).
 *
 *   created → awaiting_payment → locked → completed
 *   created → cancelled
 *   awaiting_payment → cancelled
 *   locked → expired_refunded
 *
 * Stock: reserved when the order enters awaiting_payment (so two buyers can't
 * both pay for the last unit, Y5) and returned on cancelled / expired_refunded.
 * This is earlier than the PRD's "decrement on locked", which can't satisfy Y5
 * on its own: two buyers could both be mid-payment for the last unit.
 */

export const ORDER_STATES = [
  "created",
  "awaiting_payment",
  "locked",
  "completed",
  "cancelled",
  "expired_refunded",
] as const;

export type OrderState = (typeof ORDER_STATES)[number];

/** Who ended an order: the seller (scanned the code, or refunded), the buyer (confirmed delivery), or the hold ran out. */
export type ClosedBy = "seller" | "buyer" | "timeout";

const TRANSITIONS: Record<OrderState, readonly OrderState[]> = {
  created: ["awaiting_payment", "cancelled"],
  awaiting_payment: ["locked", "cancelled"],
  locked: ["completed", "expired_refunded"],
  completed: [],
  cancelled: [],
  expired_refunded: [],
};

export function canTransition(from: OrderState, to: OrderState): boolean {
  return TRANSITIONS[from].includes(to);
}

export function isTerminal(state: OrderState): boolean {
  return TRANSITIONS[state].length === 0;
}

/** Whether entering `to` returns a reserved unit of stock. */
export function releasesStock(to: OrderState): boolean {
  return to === "cancelled" || to === "expired_refunded";
}

/** User-facing labels (design.md §6 status chips; no crypto language). */
export const STATE_LABEL: Record<OrderState, string> = {
  created: "Started",
  awaiting_payment: "Awaiting payment",
  locked: "Locked",
  completed: "Released",
  cancelled: "Cancelled",
  expired_refunded: "Refunded",
};
