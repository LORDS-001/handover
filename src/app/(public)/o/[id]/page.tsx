import type { Metadata } from "next";
import { BuyerOrder, PreviewOrderLoader } from "@/components/buyer/buyer-order";
import { DEMO_CODES, isDemoOrder } from "@/data/demo-codes";
import { orderById } from "@/server/queries";
import { database } from "@/server/services";

export const metadata: Metadata = { title: "Your order · Handover", robots: { index: false } };

/** PRD B4-B6: the buyer's order page. No login: the link and the code on this device are the access. */
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await database();
  const order = orderById(db, id.toUpperCase());

  return (
    <div className="px-4 py-6 sm:py-10">
      {order ? (
        <BuyerOrder
          preview={isDemoOrder(order.id)}
          fallbackCode={DEMO_CODES[order.id] ?? null}
          order={{
            id: order.id,
            state: order.state,
            amountNaira: order.amountNaira,
            createdAt: order.createdAt,
            paymentDueAt: order.paymentDueAt,
            lockedAt: order.lockedAt,
            expiresAt: order.expiresAt,
            completedAt: order.completedAt,
            closedAt: order.closedAt,
            paymentHash: order.paymentHash,
            product: order.product,
            seller: { name: order.seller.name, slug: order.seller.slug },
          }}
        />
      ) : (
        <PreviewOrderLoader id={id.toUpperCase()} />
      )}
    </div>
  );
}
