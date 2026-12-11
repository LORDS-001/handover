"use client";

import { ArrowUpRight, Landmark } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PreviewBadge } from "@/components/ui/preview-badge";
import { useToast } from "@/components/ui/toast";
import { formatNaira } from "@/lib/money";

const BANKS = ["Access Bank", "GTBank", "Kuda", "Moniepoint", "OPay", "Zenith Bank"];

/** PRD S7 [MOCK]: cash-out to a bank account. No payout partner yet. */
export function CashOut({ balance }: { balance: number }) {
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
      <Button variant="secondary" size="lg" className="border-transparent bg-surface hover:bg-surface-2 dark:bg-accent dark:text-on-accent dark:hover:bg-accent-hover" onClick={() => setOpen(true)} disabled={balance < 1000} icon={<ArrowUpRight size={18} aria-hidden />}>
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
