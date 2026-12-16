"use client";

import { Download, Flag, KeyRound, Lock, PackageCheck, ShieldAlert, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import { AddressLine } from "@/components/ui/address-line";
import { Button } from "@/components/ui/button";
import { PhoneButtons } from "@/components/ui/contact-buttons";
import { StatusChip } from "@/components/ui/chips";
import { CopyButton } from "@/components/ui/copy-button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { downloadText, loadCode, loadShortCode, qrPayload, recoveryText, saveCode, saveShortCode } from "@/lib/buyer-codes";
import { api, errorMessage } from "@/lib/client/api";
import { useI18n } from "@/lib/i18n/client";
import { fmt, INTL_TAG, type Locale } from "@/lib/i18n/locales";
import { formatNaira } from "@/lib/money";
import type { BuyerOrderView } from "@/lib/orders/buyer-view";
import { buyerKeyFor, MAX_REPORT_NOTE, REPORT_REASONS, type ReportReason } from "@/lib/orders/feedback";
import { parseCode, paymentHashFor, preimageToCode } from "@/lib/secret";
import { generateShortCode, sealSecret } from "@/lib/short-code";
import { CountdownRing } from "./countdown";
import { BuyerPushOptIn } from "./push-opt-in";

/** Lagos time on server and client alike, so the first render matches. English keeps its 12-hour clock; other languages use their own. */
const deadlines = new Map<Locale, Intl.DateTimeFormat>();
function deadlineFormat(locale: Locale) {
  let f = deadlines.get(locale);
  if (!f) {
    f = new Intl.DateTimeFormat(INTL_TAG[locale], {
      timeZone: "Africa/Lagos",
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: locale === "en" || locale === "pcm" ? true : undefined,
    });
    deadlines.set(locale, f);
  }
  return f;
}

export interface LockedOrder {
  id: string;
  amountNaira: number;
  item: string;
  sellerName: string;
  lockedAt: number;
  expiresAt: number;
  paymentHash: string | null;
  /** The seller's WhatsApp / phone, if they shared one. */
  sellerPhone?: string | null;
  /** Where the seller hands the item over. */
  address?: string | null;
  /** The buyer can report a problem from this phone (orders placed after reports existed). */
  reportable?: boolean;
  report?: BuyerOrderView["report"];
}

/**
 * design.md §7 Buyer: locked state (the hero moment). Countdown ring, white QR
 * tile in both themes, the code in tabular monospace, copy + recovery copy.
 */
export function LockedPanel({
  order,
  fallbackCode,
  onRelease,
  onReported,
}: {
  order: LockedOrder;
  fallbackCode?: `0x${string}` | null;
  /** Called with the updated order after the buyer reports a problem. Without it, the report option is hidden. */
  onReported?: (order: BuyerOrderView) => void;
  /** For deliveries: the buyer releases the money with their own code. Throws a user-facing message on failure. */
  onRelease?: (code: `0x${string}`) => Promise<void>;
}) {
  const { m, locale } = useI18n();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [code, setCode] = useState<`0x${string}` | null>(null);
  const [checked, setChecked] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState("");
  const [recoveryError, setRecoveryError] = useState<string>();
  const [shortCode, setShortCode] = useState<string | null>(null);
  const [makingShort, setMakingShort] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState("");
  const [sendingReport, setSendingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const sendReport = async () => {
    if (!code || !reason || !onReported) return;
    setSendingReport(true);
    setReportError(null);
    try {
      const key = await buyerKeyFor(code);
      const { order: next } = await api<{ order: BuyerOrderView }>(`/api/orders/${order.id}/report`, { key, reason, note: note.trim() || undefined });
      setReporting(false);
      onReported(next);
      toast(fmt(m.locked.sellerTold, { seller: order.sellerName }));
    } catch (e) {
      setReportError(errorMessage(e));
    } finally {
      setSendingReport(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the code lives in this browser's storage, read after mount
    setCode(loadCode(order.id) ?? fallbackCode ?? null);
    setShortCode(loadShortCode(order.id));
    setChecked(true);
  }, [order.id, fallbackCode]);

  const restore = async () => {
    const parsed = parseCode(recoveryInput);
    if (!parsed) return setRecoveryError(m.locked.notACode);
    if (order.paymentHash && (await paymentHashFor(parsed)) !== order.paymentHash) {
      return setRecoveryError(m.locked.wrongOrder);
    }
    saveCode(order.id, parsed);
    setCode(parsed);
    toast(m.locked.codeRestored);
  };

  const pretty = code ? preimageToCode(code) : null;

  /** Optional: a 10-character code. The phone seals the secret under it; only the sealed copy is uploaded. */
  const makeShortCode = async () => {
    if (!code) return;
    setMakingShort(true);
    try {
      const next = generateShortCode();
      const box = await sealSecret(code, next, order.id);
      await api(`/api/orders/${order.id}/short-code`, { box }, { method: "PUT" });
      saveShortCode(order.id, next);
      setShortCode(next);
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setMakingShort(false);
    }
  };
  const saveRecovery = () => {
    if (!code) return;
    downloadText(
      `handover-${order.id}.txt`,
      recoveryText({
        orderId: order.id,
        code,
        shortCode,
        item: order.item,
        seller: order.sellerName,
        amount: formatNaira(order.amountNaira),
        link: `${window.location.origin}/o/${order.id}`,
      }),
    );
    toast(m.locked.recoverySaved);
  };

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <span className="grid size-14 animate-padlock place-items-center rounded-full bg-accent-soft text-accent-ink">
          <Lock size={26} strokeWidth={1.75} aria-hidden />
        </span>
        <StatusChip state="locked" label={m.common.states.locked} />
        <h1 className="text-h1 font-bold">{m.locked.title}</h1>
        <p className="max-w-sm text-body text-text-2">
          <span className="num font-medium text-text">{formatNaira(order.amountNaira)}</span>
          {fmt(m.locked.summaryAfter, { item: order.item, seller: order.sellerName })}
        </p>
      </div>

      <CountdownRing start={order.lockedAt} end={order.expiresAt} />
      <p className="-mt-2 max-w-sm text-small text-text-2">
        {m.locked.meetByBefore}
        <span className="font-medium text-text">{deadlineFormat(locale).format(order.expiresAt)}</span>
        {m.locked.meetByAfter}
      </p>
      {(order.sellerPhone || order.address) && (
        <div className="flex w-full max-w-sm flex-col items-center gap-3 rounded-card border border-border p-4">
          <p className="text-small font-medium">{fmt(m.locked.arrangeWith, { seller: order.sellerName })}</p>
          {order.address && <AddressLine address={order.address} className="self-stretch text-left" m={m} />}
          {order.sellerPhone && (
            <PhoneButtons m={m} phone={order.sellerPhone} message={fmt(m.locked.whatsappMessage, { seller: order.sellerName, id: order.id, item: order.item })} />
          )}
        </div>
      )}
      {order.report && (
        <div className="flex w-full max-w-sm flex-col gap-1 rounded-stat border border-warning/40 bg-warning-soft px-4 py-3 text-left text-small">
          <p className="flex items-center gap-2 font-medium">
            <Flag size={16} className="text-warning" aria-hidden />
            {m.locked.reportedTitle}
          </p>
          <p className="text-text-2">
            {fmt(m.locked.reportedBody, {
              reason: order.report.note
                ? fmt(m.locked.reportedReasonWithNote, { reason: m.locked.reasons[order.report.reason], note: order.report.note })
                : m.locked.reasons[order.report.reason],
              seller: order.sellerName,
            })}
          </p>
        </div>
      )}

      {!checked ? (
        <div className="skeleton size-64 rounded-card" aria-hidden />
      ) : code && pretty ? (
        <div className="flex w-full flex-col items-center gap-4">
          <div className="rounded-card bg-white p-4 shadow-3" role="img" aria-label={m.locked.qrLabel}>
            <QRCode value={qrPayload(order.id, code)} size={208} level="M" bgColor="#FFFFFF" fgColor="#0E1220" />
          </div>
          <div className="w-full max-w-sm rounded-stat bg-surface-2 px-4 py-3">
            <p className="mb-1 text-caption text-text-2">{m.locked.yourCode}</p>
            {/* Each group stays whole, so a line never breaks mid-group. */}
            <p className="mono num text-[15px] font-medium leading-7 tracking-[0.06em] [word-spacing:0.35em]" aria-label={fmt(m.locked.codeAria, { code: pretty.split("-").join(" ") })}>
              {pretty.split("-").map((g, i) => (
                <span key={i}>
                  <span className="whitespace-nowrap">{g}</span>{" "}
                </span>
              ))}
            </p>
          </div>
          <div className="grid w-full max-w-sm grid-cols-2 gap-2">
            <CopyButton value={pretty} label={m.locked.copyCode} copiedMessage={m.locked.codeCopied} block />
            <Button variant="secondary" block onClick={saveRecovery} icon={<Download size={18} strokeWidth={1.75} aria-hidden />}>
              {m.locked.saveCopy}
            </Button>
          </div>
          <p className="flex max-w-sm items-start gap-2 rounded-stat border border-warning/40 bg-warning-soft px-3 py-2.5 text-left text-small text-text">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-warning" aria-hidden />
            {m.locked.showAfterCheck}
          </p>
          {shortCode ? (
            <div className="w-full max-w-sm rounded-stat border border-border px-4 py-3">
              <p className="mb-1 text-caption text-text-2">{m.locked.shortCodeLabel}</p>
              <p className="mono num text-[22px] font-bold tracking-[0.12em]">{shortCode}</p>
              <CopyButton value={shortCode} label={m.locked.copyShortCode} copiedMessage={m.locked.shortCodeCopied} variant="secondary" block className="mt-2" />
              <p className="mt-2 text-left text-caption text-text-2">
                {m.locked.shortCodeNote}
              </p>
            </div>
          ) : (
            <div className="flex w-full max-w-sm flex-col gap-1.5">
              <Button variant="ghost" block loading={makingShort} onClick={makeShortCode} icon={<Sparkles size={17} strokeWidth={1.75} aria-hidden />}>
                {m.locked.getShortCode}
              </Button>
              <p className="text-caption text-text-2">{m.locked.getShortCodeHint}</p>
            </div>
          )}
          {onRelease && (
            <div className="flex w-full max-w-sm flex-col gap-2 border-t border-border pt-5">
              <p className="text-body font-medium">{m.locked.riderTitle}</p>
              <p className="text-small text-text-2">
                {fmt(m.locked.riderBody, { seller: order.sellerName })}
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
                {m.locked.received}
              </Button>
            </div>
          )}
          {onReported && order.reportable && !order.report && (
            <button
              type="button"
              onClick={() => {
                setReportError(null);
                setReporting(true);
              }}
              className="inline-flex items-center gap-1.5 text-small text-text-2 underline-offset-2 hover:text-text hover:underline"
            >
              <Flag size={14} aria-hidden />
              {m.locked.reportLink}
            </button>
          )}
          <BuyerPushOptIn orderId={order.id} code={code} />
        </div>
      ) : (
        <div className="flex w-full max-w-sm flex-col gap-3 rounded-card border border-border p-5 text-left">
          <p className="flex items-center gap-2 text-body font-medium">
            <KeyRound size={18} className="text-accent-ink" aria-hidden />
            {m.locked.noCodeTitle}
          </p>
          <p className="text-small text-text-2">
            {m.locked.noCodeBody}
          </p>
          <Input
            aria-label={m.locked.recoveryLabel}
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
            {m.locked.restoreCode}
          </Button>
        </div>
      )}

      {onReported && code && (
        <Dialog
          open={reporting}
          onClose={() => !sendingReport && setReporting(false)}
          title={m.locked.reportTitle}
          description={fmt(m.locked.reportDescription, { seller: order.sellerName })}
        >
          <div className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-small font-medium">{m.locked.whatWentWrong}</legend>
              {REPORT_REASONS.map((r) => (
                <label
                  key={r}
                  className="flex cursor-pointer items-center gap-3 rounded-control border border-border px-3 py-2.5 text-small has-[:checked]:border-ink has-[:checked]:bg-surface-2"
                >
                  <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="size-4" />
                  {m.locked.reasons[r]}
                </label>
              ))}
            </fieldset>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="report-note" className="text-small font-medium">
                {m.locked.details} <span className="font-normal text-text-2">{m.locked.optional}</span>
              </label>
              <textarea
                id="report-note"
                rows={3}
                value={note}
                maxLength={MAX_REPORT_NOTE}
                onChange={(e) => setNote(e.target.value)}
                placeholder={m.locked.notePlaceholder}
                className="rounded-control border border-border bg-surface-2 px-3.5 py-2.5 text-body outline-none placeholder:text-text-3 focus:border-accent-ink focus:ring-2 focus:ring-accent/40"
              />
            </div>
            {reportError && (
              <p className="text-small text-danger" role="alert">
                {reportError}
              </p>
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" disabled={sendingReport} onClick={() => setReporting(false)}>
                {m.locked.cancel}
              </Button>
              <Button variant="ink" loading={sendingReport} disabled={!reason} onClick={sendReport} icon={<Flag size={16} aria-hidden />}>
                {m.locked.sendReport}
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      {onRelease && code && (
        <Dialog
          open={confirming}
          onClose={() => !releasing && setConfirming(false)}
          title={fmt(m.locked.releaseTitle, { amount: formatNaira(order.amountNaira), seller: order.sellerName })}
          description={m.locked.releaseDescription}
        >
          <div className="flex flex-col gap-3">
            {releaseError && (
              <p className="text-small text-danger" role="alert">
                {releaseError}
              </p>
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" disabled={releasing} onClick={() => setConfirming(false)}>
                {m.locked.notYet}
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
                    setReleaseError(e instanceof Error ? e.message : m.locked.releaseFailed);
                  } finally {
                    setReleasing(false);
                  }
                }}
              >
                {m.locked.yesRelease}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
