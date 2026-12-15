"use client";

import { Download, KeyRound, Lock, PackageCheck, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import { Button } from "@/components/ui/button";
import { StatusChip } from "@/components/ui/chips";
import { CopyButton } from "@/components/ui/copy-button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { downloadText, loadCode, qrPayload, recoveryText, saveCode } from "@/lib/buyer-codes";
import { formatNaira } from "@/lib/money";
import { parseCode, paymentHashFor, preimageToCode } from "@/lib/secret";
import { CountdownRing } from "./countdown";

/** Lagos time on server and client alike, so the first render matches. */
const DEADLINE = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export interface LockedOrder {
  id: string;
  amountNaira: number;
  item: string;
  sellerName: string;
  lockedAt: number;
  expiresAt: number;
  paymentHash: string | null;
}

/**
 * design.md §7 Buyer: locked state (the hero moment). Countdown ring, white QR
 * tile in both themes, the code in tabular monospace, copy + recovery copy.
 */
export function LockedPanel({
  order,
  fallbackCode,
  onRelease,
}: {
  order: LockedOrder;
  fallbackCode?: `0x${string}` | null;
  /** For deliveries: the buyer releases the money with their own code. Throws a user-facing message on failure. */
  onRelease?: (code: `0x${string}`) => Promise<void>;
}) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [code, setCode] = useState<`0x${string}` | null>(null);
  const [checked, setChecked] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState("");
  const [recoveryError, setRecoveryError] = useState<string>();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the code lives in this browser's storage, read after mount
    setCode(loadCode(order.id) ?? fallbackCode ?? null);
    setChecked(true);
  }, [order.id, fallbackCode]);

  const restore = async () => {
    const parsed = parseCode(recoveryInput);
    if (!parsed) return setRecoveryError("That doesn't look like a Handover code. It has 13 groups of 4 characters.");
    if (order.paymentHash && (await paymentHashFor(parsed)) !== order.paymentHash) {
      return setRecoveryError("That code is for a different order.");
    }
    saveCode(order.id, parsed);
    setCode(parsed);
    toast("Code restored on this device");
  };

  const pretty = code ? preimageToCode(code) : null;
  const saveRecovery = () => {
    if (!code) return;
    downloadText(
      `handover-${order.id}.txt`,
      recoveryText({
        orderId: order.id,
        code,
        item: order.item,
        seller: order.sellerName,
        amount: formatNaira(order.amountNaira),
        link: `${window.location.origin}/o/${order.id}`,
      }),
    );
    toast("Recovery copy saved. Keep it somewhere private.");
  };

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <span className="grid size-14 animate-padlock place-items-center rounded-full bg-accent-soft text-accent-ink">
          <Lock size={26} strokeWidth={1.75} aria-hidden />
        </span>
        <StatusChip state="locked" />
        <h1 className="text-h1 font-bold">Your money is locked</h1>
        <p className="max-w-sm text-body text-text-2">
          <span className="num font-medium text-text">{formatNaira(order.amountNaira)}</span> for {order.item}.{" "}
          {order.sellerName} can see it, but can&apos;t take it until you show your code.
        </p>
      </div>

      <CountdownRing start={order.lockedAt} end={order.expiresAt} />
      <p className="-mt-2 max-w-sm text-small text-text-2">
        Meet by <span className="font-medium text-text">{DEADLINE.format(order.expiresAt)}</span>. If the handover doesn&apos;t happen by
        then, your money comes back to you on its own.
      </p>

      {!checked ? (
        <div className="skeleton size-64 rounded-card" aria-hidden />
      ) : code && pretty ? (
        <div className="flex w-full flex-col items-center gap-4">
          <div className="rounded-card bg-white p-4 shadow-3" role="img" aria-label="Your handover QR code">
            <QRCode value={qrPayload(order.id, code)} size={208} level="M" bgColor="#FFFFFF" fgColor="#0E1220" />
          </div>
          <div className="w-full max-w-sm rounded-stat bg-surface-2 px-4 py-3">
            <p className="mb-1 text-caption text-text-2">Your code</p>
            {/* Each group stays whole, so a line never breaks mid-group. */}
            <p className="mono num text-[15px] font-medium leading-7 tracking-[0.06em] [word-spacing:0.35em]" aria-label={`Code ${pretty.split("-").join(" ")}`}>
              {pretty.split("-").map((g, i) => (
                <span key={i}>
                  <span className="whitespace-nowrap">{g}</span>{" "}
                </span>
              ))}
            </p>
          </div>
          <div className="grid w-full max-w-sm grid-cols-2 gap-2">
            <CopyButton value={pretty} label="Copy code" copiedMessage="Code copied" block />
            <Button variant="secondary" block onClick={saveRecovery} icon={<Download size={18} strokeWidth={1.75} aria-hidden />}>
              Save a copy
            </Button>
          </div>
          <p className="flex max-w-sm items-start gap-2 rounded-stat border border-warning/40 bg-warning-soft px-3 py-2.5 text-left text-small text-text">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-warning" aria-hidden />
            Show this code only after you have checked the item.
          </p>
          {onRelease && (
            <div className="flex w-full max-w-sm flex-col gap-2 border-t border-border pt-5">
              <p className="text-body font-medium">Sent by rider instead?</p>
              <p className="text-small text-text-2">
                When it arrives and you&apos;ve checked it, release the money to {order.sellerName} yourself.
              </p>
              <Button
                variant="secondary"
                block
                onClick={() => {
                  setReleaseError(null);
                  setConfirming(true);
                }}
                icon={<PackageCheck size={18} strokeWidth={1.75} aria-hidden />}
              >
                I&apos;ve received it
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex w-full max-w-sm flex-col gap-3 rounded-card border border-border p-5 text-left">
          <p className="flex items-center gap-2 text-body font-medium">
            <KeyRound size={18} className="text-accent-ink" aria-hidden />
            Your code isn&apos;t on this device
          </p>
          <p className="text-small text-text-2">
            Open this page on the phone you paid with, or paste the code from your recovery copy. If you can&apos;t find
            it, do nothing: your money comes back when the hold ends.
          </p>
          <Input
            aria-label="Recovery code"
            placeholder="XXXX-XXXX-XXXX-…"
            value={recoveryInput}
            onChange={(e) => {
              setRecoveryInput(e.target.value);
              setRecoveryError(undefined);
            }}
            error={recoveryError}
            className="mono"
          />
          <Button onClick={restore} disabled={!recoveryInput.trim()}>
            Restore code
          </Button>
        </div>
      )}

      {onRelease && code && (
        <Dialog
          open={confirming}
          onClose={() => !releasing && setConfirming(false)}
          title={`Release ${formatNaira(order.amountNaira)} to ${order.sellerName}?`}
          description="Only do this if you have the item and you're happy with it. Once released, it can't be undone."
        >
          <div className="flex flex-col gap-3">
            {releaseError && (
              <p className="text-small text-danger" role="alert">
                {releaseError}
              </p>
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" disabled={releasing} onClick={() => setConfirming(false)}>
                Not yet
              </Button>
              <Button
                loading={releasing}
                onClick={async () => {
                  setReleasing(true);
                  setReleaseError(null);
                  try {
                    await onRelease(code);
                    setConfirming(false);
                  } catch (e) {
                    setReleaseError(e instanceof Error ? e.message : "Something went wrong. Try again.");
                  } finally {
                    setReleasing(false);
                  }
                }}
              >
                Yes, release it
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
