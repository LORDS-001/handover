"use client";

import { ArrowLeft, Check, KeyRound, Loader2, Lock, Plus, RotateCcw, ScanLine, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PreviewBadge } from "@/components/ui/preview-badge";
import { ProductImage } from "@/components/ui/product-image";
import { useToast } from "@/components/ui/toast";
import { saveCode } from "@/lib/buyer-codes";
import { api, ApiCallError, errorMessage } from "@/lib/client/api";
import { readRef } from "@/lib/client/ref-source";
import { cn } from "@/lib/cn";
import { ASSET, formatNaira, formatRusd } from "@/lib/money";
import type { BuyerOrderView } from "@/lib/orders/buyer-view";
import { buyerKeyFor, buyerKeyHash } from "@/lib/orders/feedback";
import { generatePreimage, paymentHashFor } from "@/lib/secret";
import { formatHoldLength } from "@/lib/time";
import { LockedPanel, type LockedOrder } from "./locked-panel";
import { OwnWalletPay } from "./own-wallet-pay";
import { YourOrderLink } from "./your-order-link";

export interface CheckoutProduct {
  id: string;
  title: string;
  category: string;
  imageUrl: string | null;
  priceNaira: number;
  priceRusd: string;
  seller: { name: string; slug: string };
  /** Where the seller hands it over. */
  address?: string | null;
}

type Step = "review" | "pay" | "paying" | "locked";

const WALLET_KEY = "handover.demoWallet";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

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
 * The code is generated in this browser and saved here; only its hash is sent.
 * [MOCK] The demo wallet balance and top-up are test funds kept in this browser.
 * When `simulated`, the payment rail itself is the in-database stand-in.
 */
export function CheckoutFlow({
  product,
  rusdDecimals,
  holdHours,
  simulated,
}: {
  product: CheckoutProduct;
  rusdDecimals: number;
  holdHours: number;
  simulated: boolean;
}) {
  const toast = useToast();
  const router = useRouter();
  const [step, setStep] = useState<Step>("review");
  const [contact, setContact] = useState("");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [order, setOrder] = useState<LockedOrder | null>(null);
  const [payingNote, setPayingNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [soldOut, setSoldOut] = useState(false);
  const [balance, setBalance] = useDemoWallet(rusdDecimals);
  const [invoice, setInvoice] = useState<string | null>(null);
  const [watchOwnWallet, setWatchOwnWallet] = useState(false);
  // Real payments: the hosted wallet's actual balance, read from its Fiber node.
  const [live, setLive] = useState<{ ready: boolean; spendable: bigint } | null>(null);

  const price = BigInt(product.priceRusd);
  const enough = simulated ? balance >= price : !!live?.ready && live.spendable >= price;

  useEffect(() => {
    if (simulated || step !== "pay") return;
    let stopped = false;
    api<{ demoWallet: { ready: boolean; spendable: string } | null }>("/api/health")
      .then(({ demoWallet }) => {
        if (!stopped) setLive({ ready: !!demoWallet?.ready, spendable: BigInt(demoWallet?.spendable ?? "0") });
      })
      .catch(() => {
        if (!stopped) setLive({ ready: false, spendable: BigInt(0) });
      });
    return () => {
      stopped = true;
    };
  }, [simulated, step]);
  const stepIndex = step === "review" ? 0 : step === "locked" ? 2 : 1;

  /** B1, B2: start the order, make the code here, save it, and send only its hash. */
  const toPay = async () => {
    setBusy(true);
    setError(null);
    let id: string | null = null;
    try {
      const code = generatePreimage();
      const hash = await paymentHashFor(code);
      // Lets this phone report a problem later without an account, and without revealing the code.
      const keyHash = await buyerKeyHash(await buyerKeyFor(code));
      ({
        order: { id },
      } = await api<{ order: BuyerOrderView }>("/api/orders", {
        productId: product.id,
        buyerContact: contact.trim() || undefined,
        source: readRef(),
      }));
      saveCode(id, code, product.id); // on this device before any money moves
      const { order: committed } = await api<{ order: BuyerOrderView }>(`/api/orders/${id}/commit`, { paymentHash: hash, buyerKeyHash: keyHash });
      setInvoice(committed.invoiceAddress);
      setOrderId(id);
      setStep("pay");
      // The button sat at the bottom of a long form; start the pay step at its heading.
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      if (e instanceof ApiCallError && e.code === "out_of_stock") setSoldOut(true);
      else setError(errorMessage(e));
      // A failed start leaves nothing to resume; the next attempt opens a fresh order.
      if (id) void api(`/api/orders/${id}/cancel`, {}).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  };

  const showLocked = (o: BuyerOrderView) => {
    setOrder({
      id: o.id,
      amountNaira: o.amountNaira,
      item: o.product.title,
      sellerName: o.seller.name,
      lockedAt: o.lockedAt ?? Date.now(),
      expiresAt: o.expiresAt ?? Date.now() + holdHours * 3_600_000,
      paymentHash: o.paymentHash,
      address: o.product.address,
    });
    setStep("locked");
    window.scrollTo({ top: 0, behavior: "smooth" });
    // Move to the order's own page, so a reload or bookmark keeps the locked view and the code.
    router.replace(`/o/${o.id}`);
  };

  // Paying from their own Fiber wallet: watch the order while that panel is open.
  useEffect(() => {
    if (!watchOwnWallet || step !== "pay" || !orderId) return;
    let stopped = false;
    const timer = setInterval(async () => {
      try {
        const { order: o } = await api<{ order: BuyerOrderView }>(`/api/orders/${orderId}`);
        if (stopped) return;
        if (o.state === "locked") showLocked(o);
        else if (o.state !== "awaiting_payment") router.push(`/o/${o.id}`);
      } catch {
        /* keep waiting */
      }
    }, 3000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- showLocked only reads stable props
  }, [watchOwnWallet, step, orderId]);

  /** B4: pay from the demo wallet, then wait for the seller's node to report the payment as held. */
  const pay = async () => {
    if (!orderId) return;
    setStep("paying");
    setError(null);
    setPayingNote("Sending your payment");
    try {
      let { order: o } = await api<{ order: BuyerOrderView }>(`/api/orders/${orderId}/pay`, {});
      setPayingNote("Locking your money");
      const until = Date.now() + 45_000;
      while (o.state === "awaiting_payment" && Date.now() < until) {
        await wait(1500);
        ({ order: o } = await api<{ order: BuyerOrderView }>(`/api/orders/${orderId}`));
      }
      if (o.state === "locked") {
        if (simulated) setBalance(balance - price);
        showLocked(o);
      } else if (o.state === "awaiting_payment") {
        // Still on its way. The order page keeps watching and shows the lock when it lands.
        router.push(`/o/${o.id}`);
      } else {
        setOrderId(null);
        setStep("review");
        setError("The payment didn't go through, so the order was closed. Nothing was charged. You can try again.");
      }
    } catch (e) {
      setStep("pay");
      setError(errorMessage(e));
    }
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
        {simulated && <PreviewBadge label="Preview: payment is simulated" />}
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
            {product.address && <p className="line-clamp-2 text-caption text-text-2">Handover at {product.address}</p>}
          </div>
          <div className="text-right">
            <p className="num text-body font-bold">{formatNaira(product.priceNaira)}</p>
            <p className="num text-caption text-text-2">≈ {formatRusd(product.priceRusd, rusdDecimals)}</p>
          </div>
        </div>
      )}

      {step === "review" && (
        <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
          {!error && <YourOrderLink productId={product.id} />}
          <div>
            <h1 className="text-h1 font-bold">Pay with protection</h1>
            <p className="mt-1 text-body text-text-2">No account needed. Here&apos;s what happens to your money:</p>
          </div>
          <ul className="flex flex-col gap-3">
            {[
              { Icon: Lock, t: "It's locked, not sent", d: `${product.seller.name} can see it's there but can't take it.` },
              { Icon: ScanLine, t: "Released when you show your code", d: "Only after you've checked the item." },
              { Icon: RotateCcw, t: "Returned if the handover doesn't happen", d: `You have ${formatHoldLength(holdHours)} from paying to meet. If you don't, it comes back on its own.` },
            ].map(({ Icon, t, d }) => (
              <li key={t} className="flex gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink">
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
            hint="The seller uses it to arrange the handover with you; a WhatsApp number works best. An email also gets you order updates."
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            autoComplete="email"
          />
          {soldOut ? (
            <div className="flex flex-col gap-1 rounded-stat bg-surface-2 p-4 text-center" role="alert">
              <p className="text-body font-medium">This item just sold out</p>
              <p className="text-small text-text-2">
                Nothing was charged.{" "}
                <Link href={`/s/${product.seller.slug}`} className="font-medium text-accent-ink hover:underline">
                  See what else {product.seller.name} has
                </Link>
              </p>
            </div>
          ) : (
            <Button size="lg" block loading={busy} onClick={toPay} icon={<Lock size={18} strokeWidth={2} aria-hidden />}>
              Continue to payment
            </Button>
          )}
          {error && (
            <p className="text-small text-danger" role="alert">
              {error}
            </p>
          )}
        </section>
      )}

      {(step === "pay" || step === "paying") && (
        <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
          <h1 className="sr-only">Pay for {product.title}</h1>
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
              {simulated ? (
                <button
                  type="button"
                  onClick={() => {
                    setBalance(balance + BigInt(100) * BigInt(10) ** BigInt(rusdDecimals));
                    toast(`Added 100 test ${ASSET}`, "info");
                  }}
                  disabled={step === "paying"}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-surface-2 px-3 text-caption font-medium text-text hover:bg-border disabled:opacity-40"
                >
                  <Plus size={14} aria-hidden />
                  Top up (test funds)
                </button>
              ) : (
                <span className="text-caption text-text-2">Shared testnet wallet</span>
              )}
            </div>
            {simulated ? (
              <>
                <p className="num text-h1 font-bold">{formatRusd(balance, rusdDecimals)}</p>
                {!enough && <p className="text-small text-danger">Not enough to pay. Top up with test funds first.</p>}
              </>
            ) : live === null ? (
              <p className="flex items-center gap-2 text-small text-text-2" role="status">
                <Loader2 size={16} className="animate-spin" aria-hidden />
                Checking the wallet…
              </p>
            ) : (
              <>
                <p className="num text-h1 font-bold">{formatRusd(live.spendable, rusdDecimals)}</p>
                {!live.ready ? (
                  <p className="text-small text-danger" role="alert">
                    The demo wallet can&apos;t pay right now. You can still pay from your own Fiber wallet below.
                  </p>
                ) : (
                  !enough && (
                    <p className="text-small text-danger" role="alert">
                      The demo wallet is running low. Try a cheaper item, or pay from your own Fiber wallet below.
                    </p>
                  )
                )}
              </>
            )}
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
            <div className="flex h-12 items-center justify-center gap-2 rounded-control bg-accent-soft text-body font-medium text-accent-ink" role="status">
              <Loader2 size={18} className="animate-spin" aria-hidden />
              {payingNote}…
            </div>
          ) : (
            <Button size="lg" block disabled={!enough} onClick={pay} icon={<Lock size={18} strokeWidth={2} aria-hidden />}>
              Pay {formatNaira(product.priceNaira)} with protection
            </Button>
          )}
          {error && (
            <p className="text-small text-danger" role="alert">
              {error}
            </p>
          )}
          {!simulated && invoice && step === "pay" && <OwnWalletPay invoice={invoice} onToggle={setWatchOwnWallet} />}
          <p className="text-center text-caption text-text-3">Test funds only. Nothing is charged.</p>
        </section>
      )}

      {step === "locked" && order && (
        <section className="rounded-window bg-surface p-6 shadow-1 sm:p-8 dark:border dark:border-border">
          <LockedPanel
            order={order}
            onRelease={async (code) => {
              await api(`/api/orders/${order.id}/release`, { code });
              router.push(`/o/${order.id}`);
            }}
          />
          <div className="mt-6 flex flex-col gap-2 border-t border-border pt-5 text-left text-small text-text-2">
            <p className="flex items-center gap-2 font-medium text-text">
              <Check size={16} className="text-success" aria-hidden />
              Next: message {product.seller.name} to agree a meetup or rider drop-off.
            </p>
            <p>
              Bookmark this page. Your order lives at{" "}
              <Link href={`/o/${order.id}`} className="mono font-medium text-accent-ink hover:underline">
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
