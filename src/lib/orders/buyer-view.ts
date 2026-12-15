import type { ReportReason } from "./feedback";
import type { ClosedBy, OrderState } from "./state";

/** The order as its buyer sees it: no buyer contact details, no internal ids. The seller's own phone, if they shared one, is public. Shared by the API and the order page. */
export interface BuyerOrderView {
  id: string;
  state: OrderState;
  amountNaira: number;
  amountRusd: string;
  createdAt: number;
  paymentDueAt: number | null;
  lockedAt: number | null;
  expiresAt: number | null;
  completedAt: number | null;
  closedAt: number | null;
  closedBy: ClosedBy | null;
  paymentHash: string | null;
  /** Only while waiting for payment: the hold invoice, for buyers paying from their own Fiber wallet. */
  invoiceAddress: string | null;
  /** address: where the seller hands the item over. It's on the public product page too. */
  product: { id: string; title: string; category: string; imageUrl: string | null; address: string | null };
  seller: { name: string; slug: string; phone: string | null };
  /** The buyer can report a problem from the phone they paid with. False on orders placed before reports existed. */
  reportable: boolean;
  report: { reason: ReportReason; note: string | null; createdAt: number } | null;
  rating: { stars: number; comment: string | null } | null;
}

export function buyerView(order: BuyerOrderView & { seller: { name: string; slug: string; phone: string | null } }): BuyerOrderView {
  return {
    id: order.id,
    state: order.state,
    amountNaira: order.amountNaira,
    amountRusd: order.amountRusd,
    createdAt: order.createdAt,
    paymentDueAt: order.paymentDueAt,
    lockedAt: order.lockedAt,
    expiresAt: order.expiresAt,
    completedAt: order.completedAt,
    closedAt: order.closedAt,
    closedBy: order.closedBy,
    paymentHash: order.paymentHash,
    invoiceAddress: order.state === "awaiting_payment" ? order.invoiceAddress : null,
    product: order.product,
    seller: { name: order.seller.name, slug: order.seller.slug, phone: order.seller.phone },
    reportable: order.reportable,
    report: order.report,
    rating: order.rating,
  };
}
