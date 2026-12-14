"use client";

import { ArrowUpRight, Landmark } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PreviewBadge } from "@/components/ui/preview-badge";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client/api";
import { formatNaira, formatRusd } from "@/lib/money";

const BANKS = ["Access Bank", "GTBank", "Kuda", "Moniepoint", "OPay", "Zenith Bank"];

const triggerClass =
  "border-transparent bg-surface hover:bg-surface-2 dark:bg-accent dark:text-on-accent dark:hover:bg-accent-hover";

/**
 * PRD S7. With live payments, sellers cash out for real to their own Fiber wallet.
 * In preview mode it stays the bank form, which moves no money.
 */
export function CashOut({ balance, live }: { balance: number; live?: { available: string; decimals: number } }) {
  return live ? <WalletCashOut balance={balance} available={live.available} decimals={live.decimals} /> : <BankCashOut balance={balance} />;
}

/** Real: the seller pastes a payment request from their own Fiber wallet and the platform pays it. */
function WalletCashOut({ balance, available, decimals }: { balance: number; available: string; decimals: number }) {
  const router = useRouter();
  const toast = useToast();
  const fieldId = useId();
  const [open, setOpen] = useState(false);
  const [invoice, setInvoice] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const units = BigInt(available);
  const amount = formatRusd(units, decimals);

  const submit = async () => {
    if (!invoice.trim()) return setError("Paste the payment request from your wallet first.");
    setSending(true);
    setError(null);
    try {
      const res = await api<{ payout: { status: string; amount: string } }>("/api/payouts", { invoice });
      setOpen(false);
      setInvoice("");
      toast(
        res.payout.status === "sent"
          ? `${formatRusd(res.payout.amount, decimals)} sent to your wallet`
          : `${formatRusd(res.payout.amount, decimals)} is on its way to your wallet`,
      );
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Button variant="secondary" size="lg" className={triggerClass} onClick={() => setOpen(true)} disabled={units <= BigInt(0)} icon={<ArrowUpRight size={18} aria-hidden />}>
        Cash out
      </Button>
      <Dialog open={open} onClose={() => !sending && setOpen(false)} title="Cash out to your Fiber wallet" description={`Available: ${amount} (about ${formatNaira(balance)})`}>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <ol className="flex list-decimal flex-col gap-1 pl-5 text-small text-text-2">
            <li>In your Fiber wallet, create a payment request (an invoice) for up to {amount}.</li>
            <li>Copy it and paste it below. We send the money straight to your wallet.</li>
          </ol>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={fieldId} className="text-small font-medium">
              Payment request
            </label>
            <textarea
              id={fieldId}
              rows={4}
              value={invoice}
              onChange={(e) => {
                setInvoice(e.target.value);
                setError(null);
              }}
              placeholder="fibt1…"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${fieldId}-error` : undefined}
              className={`mono w-full resize-none break-all rounded-control border bg-surface-2 px-3.5 py-2.5 text-small text-text outline-none placeholder:text-text-3 focus:border-accent-ink focus:ring-2 focus:ring-accent/40 ${error ? "border-danger" : "border-border"}`}
            />
            {error && (
              <p id={`${fieldId}-error`} className="text-small text-danger" role="alert">
                {error}
              </p>
            )}
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" variant="secondary" disabled={sending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={sending}>
              Send to my wallet
            </Button>
          </div>
        </form>
      </Dialog>
    </>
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
