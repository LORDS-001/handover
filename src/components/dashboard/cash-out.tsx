"use client";

import { ArrowUpRight, Landmark, ShieldCheck, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PreviewBadge } from "@/components/ui/preview-badge";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client/api";
import { ASSET, formatNaira, formatRusd, parseUnits, unitsToInput } from "@/lib/money";
import { formatDateTime } from "@/lib/time";

const BANKS = ["Access Bank", "GTBank", "Kuda", "Moniepoint", "OPay", "Zenith Bank"];

const triggerClass =
  "border-transparent bg-surface hover:bg-surface-2 dark:bg-accent dark:text-on-accent dark:hover:bg-accent-hover";

export interface CashOutWallet {
  /** The confirmed wallet, or null. */
  walletId: string | null;
  /** When cash-outs to it may start (ms). */
  activeAt: number | null;
  /** Paused after a recent change. */
  onHold: boolean;
  /** Hours cash-outs pause after a change. */
  holdHours: number;
  /** A wallet waiting for its emailed code (still valid), so a reload doesn't start over. */
  pendingWalletId: string | null;
}

const short = (id: string) => `${id.slice(0, 6)}…${id.slice(-6)}`;

/**
 * PRD S7. With live payments, sellers cash out for real to their own Fiber wallet.
 * In preview mode it stays the bank form, which moves no money.
 */
export function CashOut({
  balance,
  live,
}: {
  balance: number;
  live?: { available: string; decimals: number; wallet: CashOutWallet };
}) {
  return live ? <WalletCashOut balance={balance} {...live} /> : <BankCashOut balance={balance} />;
}

type Step = "wallet" | "code" | "amount";

/**
 * Real: the money goes to the seller's saved Fiber wallet. Adding or changing that wallet
 * needs a code from the seller's sign-in email, so a stolen session can't redirect money.
 */
function WalletCashOut({ balance, available, decimals, wallet }: { balance: number; available: string; decimals: number; wallet: CashOutWallet }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("amount");
  const [walletInput, setWalletInput] = useState("");
  const [pending, setPending] = useState<{ walletId: string; reachable: boolean } | null>(
    wallet.pendingWalletId ? { walletId: wallet.pendingWalletId, reachable: true } : null,
  );
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const units = BigInt(available);
  const availableText = formatRusd(units, decimals);
  const onHold = wallet.onHold;

  const openAt = (s: Step) => {
    setStep(s);
    setError(null);
    setOpen(true);
  };
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      if (!walletInput.trim()) throw new Error("Enter your Fiber wallet ID first.");
      const res = await api<{ pending: string; reachable: boolean }>("/api/payouts/wallet", { walletId: walletInput });
      setPending({ walletId: res.pending, reachable: res.reachable });
      setCode("");
      setStep("code");
    });

  const confirm = () =>
    run(async () => {
      const res = await api<{ walletId: string; activeAt: number; onHold: boolean }>("/api/payouts/wallet/confirm", { code });
      setPending(null);
      setWalletInput("");
      router.refresh();
      if (res.onHold) {
        setOpen(false);
        toast(`Wallet changed. Cash-outs to it start ${formatDateTime(res.activeAt)}.`);
      } else {
        toast("Wallet saved");
        if (units > BigInt(0)) setStep("amount");
        else setOpen(false);
      }
    });

  const cashOut = () =>
    run(async () => {
      const value = parseUnits(amount, decimals);
      if (value === null || value <= BigInt(0)) throw new Error(`Enter an amount in ${ASSET}, like 2.5`);
      if (value > units) throw new Error(`You have ${availableText} available.`);
      const res = await api<{ payout: { status: string; amount: string } }>("/api/payouts", { amount: value.toString() });
      setOpen(false);
      setAmount("");
      toast(
        res.payout.status === "sent"
          ? `${formatRusd(res.payout.amount, decimals)} sent to your wallet`
          : `${formatRusd(res.payout.amount, decimals)} is on its way to your wallet`,
      );
      router.refresh();
    });

  const titles: Record<Step, string> = {
    wallet: wallet.walletId ? "Change your cash-out wallet" : "Add your cash-out wallet",
    code: "Check your email",
    amount: "Cash out to your Fiber wallet",
  };
  const descriptions: Record<Step, string> = {
    wallet: "Your money only ever goes to this wallet.",
    code: "We sent a 6-digit code to the email you sign in with.",
    amount: `Available: ${availableText} (about ${formatNaira(balance)})`,
  };

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <Button
        variant="secondary"
        size="lg"
        className={triggerClass}
        onClick={() => openAt(wallet.walletId ? "amount" : pending ? "code" : "wallet")}
        disabled={units <= BigInt(0) && !!wallet.walletId}
        icon={<ArrowUpRight size={18} aria-hidden />}
      >
        {wallet.walletId ? "Cash out" : "Add wallet to cash out"}
      </Button>
      {wallet.walletId && (
        <p className="text-caption opacity-75">
          To <span className="mono">{short(wallet.walletId)}</span> ·{" "}
          <button type="button" className="font-medium underline-offset-2 hover:underline" onClick={() => openAt(pending ? "code" : "wallet")}>
            Change
          </button>
        </p>
      )}
      {pending && (
        <p className="text-caption opacity-75">
          A code for <span className="mono">{short(pending.walletId)}</span> is in your email ·{" "}
          <button type="button" className="font-medium underline-offset-2 hover:underline" onClick={() => openAt("code")}>
            Enter code
          </button>
        </p>
      )}

      <Dialog open={open} onClose={() => !busy && setOpen(false)} title={titles[step]} description={descriptions[step]}>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void (step === "wallet" ? sendCode() : step === "code" ? confirm() : cashOut());
          }}
        >
          {step === "wallet" && (
            <>
              <Input
                label="Fiber wallet ID"
                hint="In your Fiber wallet, look for your node ID: 66 letters and numbers starting with 02 or 03."
                value={walletInput}
                onChange={(e) => {
                  setWalletInput(e.target.value);
                  setError(null);
                }}
                error={error ?? undefined}
                className="mono text-small"
                placeholder="02…"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
              />
              <p className="flex gap-2 text-small text-text-2">
                <ShieldCheck size={18} className="mt-0.5 shrink-0 text-success" aria-hidden />
                <span>
                  We&apos;ll email you a code to confirm it&apos;s you.
                  {wallet.walletId ? ` For your safety, cash-outs pause for ${wallet.holdHours} hours after a change.` : ""}
                </span>
              </p>
            </>
          )}

          {step === "code" && pending && (
            <>
              <p className="text-small text-text-2">
                Enter it to {wallet.walletId ? "switch to" : "save"} <span className="mono text-text">{short(pending.walletId)}</span>. It works for 15
                minutes.
              </p>
              {!pending.reachable && (
                <p className="flex gap-2 rounded-control bg-warning-soft p-3 text-small text-warning" role="status">
                  <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
                  <span>We couldn&apos;t reach that wallet just now. You can still save it; make sure it&apos;s online and connected before you cash out.</span>
                </p>
              )}
              <Input
                label="Code"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  setError(null);
                }}
                error={error ?? undefined}
                className="num tracking-[0.3em]"
                placeholder="123456"
              />
              <button type="button" className="-mt-2 self-start text-caption font-medium text-accent-ink hover:underline" onClick={() => openAt("wallet")}>
                Use a different wallet
              </button>
            </>
          )}

          {step === "amount" && wallet.walletId && (
            <>
              <p className="text-small text-text-2">
                Sending to your Fiber wallet <span className="mono text-text">{short(wallet.walletId)}</span>.
              </p>
              {onHold ? (
                <p className="flex gap-2 rounded-control bg-warning-soft p-3 text-small text-warning" role="status">
                  <ShieldCheck size={18} className="mt-0.5 shrink-0" aria-hidden />
                  <span>You changed your wallet recently. For your safety, cash-outs to it start {formatDateTime(wallet.activeAt!)}.</span>
                </p>
              ) : (
                <>
                  <Input
                    label={`Amount (${ASSET})`}
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value.replace(/[^\d.,]/g, "").slice(0, 24));
                      setError(null);
                    }}
                    error={error ?? undefined}
                    className="num"
                    placeholder={unitsToInput(units, decimals)}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setAmount(unitsToInput(units, decimals));
                      setError(null);
                    }}
                    className="-mt-2 self-start text-caption font-medium text-accent-ink hover:underline"
                  >
                    Use full balance
                  </button>
                </>
              )}
            </>
          )}

          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" variant="secondary" disabled={busy} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            {!(step === "amount" && onHold) && (
              <Button type="submit" loading={busy}>
                {step === "wallet" ? "Email me a code" : step === "code" ? "Confirm wallet" : "Send to my wallet"}
              </Button>
            )}
          </div>
        </form>
      </Dialog>
    </div>
  );
}

/** PRD S7 [MOCK]: cash-out to a bank account. No payout partner yet. */
function BankCashOut({ balance }: { balance: number }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [bank, setBank] = useState(BANKS[1]);
  const [account, setAccount] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<Record<string, string>>({});
  const value = Number(amount) || 0;

  const submit = () => {
    const next: Record<string, string> = {};
    if (value < 1000) next.amount = "Cash out at least ₦1,000";
    else if (value > balance) next.amount = `You have ${formatNaira(balance)} available`;
    if (!/^\d{10}$/.test(account)) next.account = "Account numbers have 10 digits";
    setError(next);
    if (Object.keys(next).length) return;
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setOpen(false);
      setAmount("");
      toast(`${formatNaira(value)} is on its way to ${bank}. Usually within minutes.`);
    }, 1000);
  };

  return (
    <>
      <Button variant="secondary" size="lg" className={triggerClass} onClick={() => setOpen(true)} disabled={balance < 1000} icon={<ArrowUpRight size={18} aria-hidden />}>
        Cash out
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Cash out to your bank" description={`Available: ${formatNaira(balance)}`}>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Input
            label="Amount (₦)"
            inputMode="numeric"
            value={amount ? Number(amount).toLocaleString("en-NG") : ""}
            onChange={(e) => {
              setAmount(e.target.value.replace(/\D/g, "").slice(0, 10));
              setError((x) => ({ ...x, amount: "" }));
            }}
            error={error.amount || undefined}
            className="num"
            placeholder="50,000"
          />
          <button type="button" onClick={() => {
              setAmount(String(balance));
              setError((x) => ({ ...x, amount: "" }));
            }} className="-mt-2 self-start text-caption font-medium text-accent-ink hover:underline">
            Use full balance
          </button>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="bank" className="text-small font-medium">Bank</label>
            <div className="relative">
              <Landmark size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-3" aria-hidden />
              <select
                id="bank"
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className="h-11 w-full appearance-none rounded-control border border-border bg-surface-2 pl-10 pr-3.5 text-body outline-none focus:border-accent-ink focus:ring-2 focus:ring-accent/40"
              >
                {BANKS.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </div>
          </div>
          <Input
            label="Account number"
            inputMode="numeric"
            value={account}
            onChange={(e) => {
              setAccount(e.target.value.replace(/\D/g, "").slice(0, 10));
              setError((x) => ({ ...x, account: "" }));
            }}
            error={error.account || undefined}
            className="num"
            placeholder="0123456789"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <PreviewBadge label="Preview: no money moves" />
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={sending}>
                Cash out
              </Button>
            </div>
          </div>
        </form>
      </Dialog>
    </>
  );
}
