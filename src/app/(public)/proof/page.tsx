import type { Metadata } from "next";
import { Fingerprint, Lock, Network, Wallet } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { StatusChip } from "@/components/ui/chips";
import { FiberNodes } from "@/components/proof/fiber-nodes";
import { VerifyCode } from "@/components/proof/verify-code";
import { CopyButton } from "@/components/ui/copy-button";
import { ASSET, formatNaira, formatRusd } from "@/lib/money";
import type { ClosedBy, OrderState } from "@/lib/orders/state";
import { formatDateTime, formatElapsed, formatSpan } from "@/lib/time";
import { proofPayments, proofSummary } from "@/server/queries";
import { pageData } from "@/server/services";

export const metadata: Metadata = {
  title: "Every payment, in the open · Handover",
  description: "Every payment locked on Handover's Fiber node: how many were released at a handover, how many went back to buyers, and each payment ID.",
};

function ending(state: OrderState, by: ClosedBy | null) {
  if (state === "locked") return "Locked now, waiting for the handover";
  if (state === "completed") return by === "buyer" ? "Released: buyer confirmed delivery" : "Released: seller scanned the buyer's code";
  if (state === "expired_refunded") return by === "seller" ? "Refunded by the seller" : "Refunded: the hold ran out";
  return "";
}

const shortId = (hash: string) => `${hash.slice(0, 10)}…${hash.slice(-8)}`;

const HOW = [
  {
    Icon: Lock,
    title: "Each row is a real hold on Fiber",
    body: "When a buyer pays, our Fiber node accepts the payment but can't keep it. It stays locked in the payment channel until the handover.",
  },
  {
    Icon: Fingerprint,
    title: "The payment ID is the fingerprint of the buyer's code",
    body: "It's the SHA-256 hash of a secret made on the buyer's phone. Fiber only releases the money to whoever has that secret, so neither Handover nor the seller can take it early.",
  },
  {
    Icon: Network,
    title: "Off-chain, so it's fast",
    body: "Fiber payments move inside payment channels on the CKB testnet, so they don't appear one by one on a block explorer. That's why they lock in seconds and cost almost nothing. What you can see on the explorer is the transaction that opened each channel, linked under our nodes below.",
  },
  {
    Icon: Wallet,
    title: "Demo wallet payments are labelled",
    body: "Visitors can pay from Handover's demo wallet without installing anything. Those are real Fiber payments of test CKB from our own node, marked \"Demo wallet\" below.",
  },
];

/** Public proof that the payments are real: live counts and every payment ID, with no buyer details. */
export default function ProofPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex max-w-2xl flex-col gap-3">
        <p className="flex items-center gap-2 text-caption font-medium uppercase tracking-[0.14em] text-text-2">
          <span className="size-2 rounded-full bg-accent" aria-hidden />
          Live from this server · Fiber Network testnet
        </p>
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.02em]">Every payment, in the open</h1>
        <p className="text-body text-text-2">
          Every payment that locked on Handover&apos;s Fiber node, and how it ended. No names or contact details, just what happened to the
          money.
        </p>
      </header>

      <Suspense fallback={<div className="skeleton h-64 rounded-card" aria-hidden />}>
        <LivePayments />
      </Suspense>

      <Suspense fallback={<div className="skeleton h-48 rounded-card" aria-hidden />}>
        <FiberNodes />
      </Suspense>

      <section id="check" aria-labelledby="check-title" className="grid scroll-mt-6 gap-6 rounded-card border border-border p-5 md:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-2">
          <h2 id="check-title" className="text-h2 font-bold">
            Check it yourself
          </h2>
          <p className="text-body text-text-2">
            Paid for something on Handover? Your order page shows your code. Paste it here with the payment ID: if the SHA-256 of your code
            equals the payment ID, that code, and only that code, is what releases the payment.
          </p>
          <p className="text-small text-text-2">
            The check runs in your browser. Your code isn&apos;t sent anywhere, and you can run the same check in a terminal.
          </p>
        </div>
        <VerifyCode />
      </section>

      <section aria-labelledby="how" className="grid gap-4 sm:grid-cols-2">
        <h2 id="how" className="text-h2 font-bold sm:col-span-2">
          How to read this
        </h2>
        {HOW.map(({ Icon, title, body }) => (
          <div key={title} className="flex gap-3 rounded-card border border-border p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink">
              <Icon size={17} strokeWidth={1.75} aria-hidden />
            </span>
            <span>
              <span className="block text-body font-medium">{title}</span>
              <span className="block text-small text-text-2">{body}</span>
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}

async function LivePayments() {
  const { db, rusdDecimals, simulated } = await pageData();
  const summary = proofSummary(db);
  const payments = simulated ? [] : proofPayments(db);

  const stats = [
    { value: summary.locked.toLocaleString("en-US"), label: "Payments locked" },
    { value: summary.released.toLocaleString("en-US"), label: "Released at a handover" },
    { value: summary.refunded.toLocaleString("en-US"), label: "Refunded to buyers" },
    { value: summary.heldNow.toLocaleString("en-US"), label: "Locked right now" },
    { value: formatRusd(summary.volumeRusd, rusdDecimals, 0).replace(` ${ASSET}`, ""), label: `${ASSET} moved through locks` },
    { value: summary.medianLockMs === null ? "—" : formatSpan(summary.medianLockMs), label: "Typical time locked" },
  ];

  return (
    <>
      {simulated ? (
        <p className="rounded-card border border-border p-5 text-body text-text-2">
          This server runs in preview mode, so payments are simulated and there&apos;s nothing to prove here. The live site lists its real
          Fiber payments on this page.
        </p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse gap-1 rounded-card bg-surface p-4 shadow-1 dark:border dark:border-border">
                <dt className="text-small text-text-2">{s.label}</dt>
                <dd className="num text-[28px] font-bold leading-9">{s.value}</dd>
              </div>
            ))}
          </dl>

          <section aria-labelledby="payments" className="flex flex-col gap-3">
            <h2 id="payments" className="text-h2 font-bold">
              Latest payments
            </h2>
            {payments.length === 0 ? (
              <p className="text-body text-text-2">No payments yet. The first one will show here as soon as it locks.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {payments.map((p) => (
                  <li
                    key={p.orderId}
                    className="grid gap-3 rounded-card bg-surface p-4 shadow-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center dark:border dark:border-border"
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusChip state={p.state} />
                        {p.testMoney ? (
                          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-caption text-text-2">Demo wallet</span>
                        ) : (
                          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-caption text-accent-ink">Own Fiber wallet</span>
                        )}
                      </div>
                      <p className="truncate text-body font-medium">
                        {p.item}{" "}
                        <span className="font-normal text-text-2">
                          from{" "}
                          <Link href={`/s/${p.shopSlug}`} className="hover:text-text hover:underline">
                            {p.shop}
                          </Link>
                        </span>
                      </p>
                      <p className="text-small text-text-2">
                        Locked {formatDateTime(p.lockedAt)}
                        {p.closedAt && p.state !== "locked" ? ` · ${ending(p.state, p.closedBy)} after ${formatElapsed(p.closedAt - p.lockedAt)}` : ` · ${ending(p.state, p.closedBy)}`}
                      </p>
                      <p className="mono truncate text-caption text-text-2" title={p.paymentHash}>
                        Payment ID {shortId(p.paymentHash)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <p className="text-right">
                        <span className="num block text-body font-bold">{formatRusd(p.amountRusd, rusdDecimals)}</span>
                        <span className="num block text-caption text-text-2">≈ {formatNaira(p.amountNaira)}</span>
                      </p>
                      <CopyButton value={p.paymentHash} label="Copy ID" copiedMessage="Payment ID copied" variant="ghost" />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
