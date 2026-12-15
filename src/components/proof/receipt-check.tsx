"use client";

import { CheckCircle2, ShieldQuestion } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { loadCode } from "@/lib/buyer-codes";
import { useI18n } from "@/lib/i18n/client";
import { paymentHashFor } from "@/lib/secret";

/** On the buyer's own phone, the receipt checks that their saved code really is the one behind this payment ID. */
export function ReceiptCheck({ orderId, paymentHash }: { orderId: string; paymentHash: string }) {
  const { m } = useI18n();
  const [state, setState] = useState<"checking" | "match" | "mismatch" | "no_code">("checking");

  useEffect(() => {
    let live = true;
    const code = loadCode(orderId);
    (code ? paymentHashFor(code).then((h) => (h === paymentHash ? "match" : "mismatch")) : Promise.resolve("no_code" as const)).then(
      (s) => live && setState(s),
      () => live && setState("no_code"),
    );
    return () => {
      live = false;
    };
  }, [orderId, paymentHash]);

  if (state === "checking") return null;
  if (state === "match") {
    return (
      <p className="flex items-start gap-2 rounded-card bg-accent-soft p-3 text-small text-text">
        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
        <span>{m.receipt.checkMatch}</span>
      </p>
    );
  }
  return (
    <p className="flex items-start gap-2 rounded-card border border-border p-3 text-small text-text-2 print:hidden">
      <ShieldQuestion size={16} className="mt-0.5 shrink-0" aria-hidden />
      <span>
        {state === "mismatch" ? m.receipt.checkMismatchBefore : m.receipt.checkNoCodeBefore}
        <Link href="/proof#check" className="font-medium text-accent-ink hover:underline">
          {state === "mismatch" ? m.receipt.checkMismatchLink : m.receipt.checkNoCodeLink}
        </Link>
        {m.receipt.checkAfter}
      </span>
    </p>
  );
}
