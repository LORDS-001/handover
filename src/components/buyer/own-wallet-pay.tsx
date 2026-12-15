"use client";

import { ChevronDown, Wallet } from "lucide-react";
import QRCode from "react-qr-code";
import { CopyButton } from "@/components/ui/copy-button";
import { useI18n } from "@/lib/i18n/client";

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
  const { m } = useI18n();
  const t = m.ownWallet;
  return (
    <details
      className="group rounded-stat border border-border text-left"
      onToggle={(e) => onToggle?.((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-stat px-4 py-3 text-small font-medium text-text hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
        <Wallet size={16} className="text-text-2" aria-hidden />
        <span className="flex-1">{t.summary}</span>
        <ChevronDown size={16} className="text-text-2 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="flex flex-col items-center gap-4 border-t border-border px-4 pt-4 pb-5">
        <p className="text-small text-text-2">{t.intro}</p>
        <div className="rounded-image bg-white p-3">
          <QRCode value={invoice} size={184} level="L" bgColor="#FFFFFF" fgColor="#0E1220" title={t.invoiceLabel} />
        </div>
        <p
          className="mono w-full break-all rounded-stat bg-surface-2 p-3 text-caption text-text-2"
          aria-label={t.invoiceLabel}
        >
          {invoice}
        </p>
        <CopyButton value={invoice} label={t.copyInvoice} copiedMessage={t.invoiceCopied} block />
        <p className="text-caption text-text-3">{t.routeNote}</p>
      </div>
    </details>
  );
}
