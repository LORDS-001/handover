import type { Metadata } from "next";
import Link from "next/link";
import { BuyerOrder } from "@/components/buyer/buyer-order";
import { DEMO_CODES, isDemoOrder } from "@/data/demo-codes";
import { buyerView } from "@/lib/orders/buyer-view";
import { orderById } from "@/server/queries";
import { pageData } from "@/server/services";

export const metadata: Metadata = { title: "Your order · Handover", robots: { index: false } };

/** PRD B4-B6: the buyer's order page. No login: the link and the code on this device are the access. */
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, simulated } = await pageData();
  const order = orderById(db, id.toUpperCase());

  if (!order || order.state === "created") {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-3 px-4 py-16 text-center">
        <h1 className="text-h1 font-bold">We can&apos;t find that order</h1>
        <p className="text-body text-text-2">Check the link, or open it on the phone you paid with.</p>
        <Link href="/discover" className="font-medium text-accent-ink hover:underline">
          Browse shops
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:py-10">
      <BuyerOrder
        preview={simulated || isDemoOrder(order.id)}
        fallbackCode={DEMO_CODES[order.id] ?? null}
        order={buyerView(order)}
      />
    </div>
  );
}
