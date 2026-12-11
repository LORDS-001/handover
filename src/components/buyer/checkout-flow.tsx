"use client";

import { ArrowLeft, Check, KeyRound, Loader2, Lock, Plus, RotateCcw, ScanLine, Wallet } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PreviewBadge } from "@/components/ui/preview-badge";
import { ProductImage } from "@/components/ui/product-image";
import { useToast } from "@/components/ui/toast";
import { saveCode, savePreviewOrder } from "@/lib/buyer-codes";
import { cn } from "@/lib/cn";
import { newOrderId } from "@/lib/ids";
import { formatNaira, formatRusd } from "@/lib/money";
import { generatePreimage, paymentHashFor } from "@/lib/secret";
import { LockedPanel, type LockedOrder } from "./locked-panel";

export interface CheckoutProduct {
  id: string;
  title: string;
  category: string;
  imageUrl: string | null;
  priceNaira: number;
  priceRusd: string;
  seller: { name: string; slug: string };
}

type Step = "review" | "pay" | "paying" | "locked";

const WALLET_KEY = "handover.demoWallet";
const HOLD_HOURS = 12;

function useDemoWallet(decimals: number) {
  const start = BigInt(250) * BigInt(10) ** BigInt(decimals);
  const [balance, setBalance] = useState<bigint>(start);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(WALLET_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the demo balance after mount
      if (saved) setBalance(BigInt(saved));
    } catch {
      /* ignore */
    }
  }, []);
  const set = (v: bigint) => {
    setBalance(v);
    try {
      localStorage.setItem(WALLET_KEY, v.toString());
    } catch {
      /* ignore */
    }
  };
  return [balance, set] as const;
}

const STEPS = ["Review", "Pay", "Locked"];

/**
 * Buyer checkout (PRD B1-B4). Guest checkout, no account.
 * REAL: the code is generated in this browser and only its hash would be sent.
 * [PREVIEW]: the demo wallet and the payment itself are simulated here.
 */
export function CheckoutFlow({ product, rusdDecimals }: { product: CheckoutProduct; rusdDecimals: number }) {
  const toast = useToast();
  const [step, setStep] = useState<Step>("review");
  const [contact, setContact] = useState("");
  const [secret, setSecret] = useState<{ code: `0x${string}`; hash: string } | null>(null);
  const [order, setOrder] = useState<LockedOrder | null>(null);
  const [payingNote, setPayingNote] = useState("");
  const [balance, setBalance] = useDemoWallet(rusdDecimals);

  const price = BigInt(product.priceRusd);
  const enough = balance >= price;
  const stepIndex = step === "review" ? 0 : step === "locked" ? 2 : 1;

  const toPay = async () => {
    // B2: create the secret before paying. Only the hash would leave this browser.
    const code = generatePreimage();
    setSecret({ code, hash: await paymentHashFor(code) });
    setStep("pay");
  };

  const pay = async () => {
    if (!secret) return;
    setStep("paying");
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    setPayingNote("Sending your payment");
    await wait(900);
    setPayingNote("Locking your money");
    await wait(900);
    const id = newOrderId();
    const now = Date.now();
    saveCode(id, secret.code);
    setBalance(balance - price);
    const locked = {
      id,
      amountNaira: product.priceNaira,
      item: product.title,
      sellerName: product.seller.name,
      lockedAt: now,
      expiresAt: now + HOLD_HOURS * 3_600_000,
      paymentHash: secret.hash,
    };
    savePreviewOrder({ ...locked, sellerSlug: product.seller.slug, productId: product.id, category: product.category, imageUrl: product.imageUrl });
    setOrder(locked);
    setStep("locked");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <div className="flex items-center justify-between">
        {step === "review" ? (
          <Link href={`/p/${product.id}`} className="inline-flex items-center gap-1.5 text-small text-text-2 hover:text-text">
            <ArrowLeft size={16} aria-hidden />
            Back to item
          </Link>
        ) : (
          <span />
        )}
        <PreviewBadge label="Preview: payment is simulated" />
      </div>

      <ol className="grid grid-cols-3 gap-2" aria-label="Checkout progress">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-col gap-2" aria-current={i === stepIndex ? "step" : undefined}>
            <span className={cn("h-1 rounded-full transition-colors duration-300", i <= stepIndex ? "bg-accent" : "bg-border")} />
            <span className={cn("text-caption", i <= stepIndex ? "font-medium text-text" : "text-text-3")}>{label}</span>
          </li>
        ))}
      </ol>

      {step !== "locked" && (
        <div className="flex items-center gap-4 rounded-card bg-surface p-4 shadow-1 dark:border dark:border-border">
          <div className="photo-frame size-16 shrink-0 overflow-hidden rounded-image bg-surface-2">
            <ProductImage src={product.imageUrl} category={product.category} iconSize={22} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-body font-medium">{product.title}</p>
            <p className="text-small text-text-2">from {product.seller.name}</p>
          </div>
          <div className="text-right">
            <p className="num text-body font-bold">{formatNaira(product.priceNaira)}</p>
            <p className="num text-caption text-text-2">≈ {formatRusd(product.priceRusd, rusdDecimals)}</p>
          </div>
        </div>
      )}

      {step === "review" && (
        <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
          <div>
            <h1 className="text-h1 font-bold">Pay with protection</h1>
            <p className="mt-1 text-body text-text-2">No account needed. Here&apos;s what happens to your money:</p>
          </div>
          <ul className="flex flex-col gap-3">
            {[
              { Icon: Lock, t: "It's locked, not sent", d: `${product.seller.name} can see it's there but can't take it.` },
              { Icon: ScanLine, t: "Released when you show your code", d: "Only after you've checked the item." },
              { Icon: RotateCcw, t: "Returned if the handover doesn't happen", d: `Automatically, within ${HOLD_HOURS} hours.` },
            ].map(({ Icon, t, d }) => (
              <li key={t} className="flex gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                  <Icon size={17} strokeWidth={1.75} aria-hidden />
                </span>
                <span>
                  <span className="block text-body font-medium">{t}</span>
                  <span className="block text-small text-text-2">{d}</span>
                </span>
              </li>
            ))}
          </ul>
          <Input
            label="Phone or email (optional)"
            placeholder="So the seller can reach you"
            hint="Shared with the seller to arrange the handover. You can also just message them."
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            autoComplete="email"
          />
          <Button size="lg" block onClick={toPay} icon={<Lock size={18} strokeWidth={2} aria-hidden />}>
            Continue to payment
          </Button>
        </section>
      )}

      {(step === "pay" || step === "paying") && (
        <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
          <div className="flex items-start gap-3 rounded-stat bg-success-soft px-4 py-3">
            <KeyRound size={18} className="mt-0.5 shrink-0 text-success" aria-hidden />
            <p className="text-small text-text">
              <span className="font-medium">Your code is ready on this device.</span> You&apos;ll see it after you pay.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-stat border border-border p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-body font-medium">
                <Wallet size={18} className="text-text-2" aria-hidden />
                Demo wallet
              </span>
              <button
                type="button"
                onClick={() => {
                  setBalance(balance + BigInt(100) * BigInt(10) ** BigInt(rusdDecimals));
                  toast("Added 100 test RUSD", "info");
                }}
                disabled={step === "paying"}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-surface-2 px-3 text-caption font-medium text-text hover:bg-border disabled:opacity-40"
              >
                <Plus size={14} aria-hidden />
                Top up (test funds)
              </button>
            </div>
            <p className="num text-h1 font-bold">{formatRusd(balance, rusdDecimals)}</p>
            {!enough && <p className="text-small text-danger">Not enough to pay. Top up with test funds first.</p>}
          </div>

          <dl className="flex flex-col gap-2 text-small">
            <div className="flex justify-between">
              <dt className="text-text-2">Item</dt>
              <dd className="num">{formatNaira(product.priceNaira)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-2">Protection</dt>
              <dd>Free</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-2 text-body font-bold">
              <dt>You pay</dt>
              <dd className="num text-right">
                {formatRusd(product.priceRusd, rusdDecimals)}
                <span className="block text-caption font-normal text-text-2">≈ {formatNaira(product.priceNaira)}</span>
              </dd>
            </div>
          </dl>

          {step === "paying" ? (
            <div className="flex h-12 items-center justify-center gap-2 rounded-control bg-accent-soft text-body font-medium text-accent" role="status">
              <Loader2 size={18} className="animate-spin" aria-hidden />
              {payingNote}…
            </div>
          ) : (
            <Button size="lg" block disabled={!enough} onClick={pay} icon={<Lock size={18} strokeWidth={2} aria-hidden />}>
              Pay {formatNaira(product.priceNaira)} with protection
            </Button>
          )}
          <p className="text-center text-caption text-text-3">Test funds only. Nothing is charged.</p>
        </section>
      )}

      {step === "locked" && order && (
        <section className="rounded-window bg-surface p-6 shadow-1 sm:p-8 dark:border dark:border-border">
          <LockedPanel order={order} />
          <div className="mt-6 flex flex-col gap-2 border-t border-border pt-5 text-left text-small text-text-2">
            <p className="flex items-center gap-2 font-medium text-text">
              <Check size={16} className="text-success" aria-hidden />
              Next: message {product.seller.name} to agree a meetup or rider drop-off.
            </p>
            <p>
              Bookmark this page. Your order lives at{" "}
              <Link href={`/o/${order.id}`} className="mono font-medium text-accent hover:underline">
                /o/{order.id}
              </Link>
              .
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
