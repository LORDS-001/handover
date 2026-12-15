"use client";

import { ArrowRight, Receipt } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { recentOrderFor } from "@/lib/buyer-codes";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/client";

/**
 * "You already have an order for this" — the way back for a buyer who reopens the
 * product link or the checkout after starting to pay. The order list lives only in
 * this browser, so this renders nothing until it has looked.
 */
export function YourOrderLink({ productId, className }: { productId: string; className?: string }) {
  const { m } = useI18n();
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- saved orders are only readable in the browser
    setOrderId(recentOrderFor(productId));
  }, [productId]);

  if (!orderId) return null;
  return (
    <Link
      href={`/o/${orderId}`}
      className={cn(
        "flex items-center gap-3 rounded-stat border border-accent/40 bg-accent-soft p-3.5 text-small text-text hover:border-accent",
        className,
      )}
    >
      <Receipt size={18} className="shrink-0 text-accent-ink" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{m.orderLink.title}</span>
        <span className="block text-text-2">{m.orderLink.body}</span>
      </span>
      <ArrowRight size={16} className="shrink-0 text-accent-ink" aria-hidden />
    </Link>
  );
}
