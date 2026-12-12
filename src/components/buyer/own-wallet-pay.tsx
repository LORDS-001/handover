"use client";

import { ChevronDown, Wallet } from "lucide-react";
import QRCode from "react-qr-code";
import { CopyButton } from "@/components/ui/copy-button";

/**
 * For buyers who run their own Fiber wallet: the hold invoice to pay directly.
 * The money locks exactly as it does from the demo wallet, because the lock is the
 * invoice itself. The page watching the order picks the payment up on its own.
 */
export function OwnWalletPay({
  invoice,
  onToggle,
}: {
  invoice: string;
  /** Called with true while the panel is open, so the caller can watch for the payment. */
  onToggle?: (open: boolean) => void;
}) {
  return (
    <details
      className="group rounded-stat border border-border text-left"
      onToggle={(e) => onToggle?.((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-stat px-4 py-3 text-small font-medium text-text hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
        <Wallet size={16} className="text-text-2" aria-hidden />
        <span className="flex-1">Pay from your own Fiber wallet</span>
        <ChevronDown size={16} className="text-text-2 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="flex flex-col items-center gap-4 border-t border-border px-4 pt-4 pb-5">
        <p className="text-small text-text-2">
          Scan or paste this invoice into your Fiber wallet. Your money is locked the same way, and this page updates by
          itself once the payment arrives.
        </p>
        <div className="rounded-image bg-white p-3">
          <QRCode value={invoice} size={184} level="L" bgColor="#FFFFFF" fgColor="#0E1220" title="Fiber invoice" />
        </div>
        <p
          className="mono w-full break-all rounded-stat bg-surface-2 p-3 text-caption text-text-2"
          aria-label="Fiber invoice"
        >
          {invoice}
        </p>
        <CopyButton value={invoice} label="Copy invoice" copiedMessage="Invoice copied" block />
        <p className="text-caption text-text-3">
          Your wallet needs a payment route to Handover&apos;s Fiber node on testnet.
        </p>
      </div>
    </details>
  );
}
