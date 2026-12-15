"use client";

import { Camera, CameraOff, CheckCircle2, Keyboard, Lock, ScanLine, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatDuration, useNow } from "@/components/buyer/countdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PreviewBadge } from "@/components/ui/preview-badge";
import { ProductImage } from "@/components/ui/product-image";
import { parseQrPayload } from "@/lib/buyer-codes";
import { api, ApiCallError, errorMessage } from "@/lib/client/api";
import { cn } from "@/lib/cn";
import { formatNaira } from "@/lib/money";
import { parseCode, paymentHashFor } from "@/lib/secret";
import { parseShortCode } from "@/lib/short-code";

export interface QueueOrder {
  id: string;
  item: string;
  category: string;
  imageUrl: string | null;
  amountNaira: number;
  paymentHash: string | null;
  expiresAt: number | null;
  buyerContact: string | null;
  testMoney?: boolean;
}

type Result =
  | { kind: "ok"; order: QueueOrder }
  | { kind: "error"; message: string };

/* BarcodeDetector isn't in the TS DOM lib yet. */
type Detector = { detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]> };
declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => Detector;
  }
}

function useCamera(onText: (text: string) => void, active: boolean) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<"idle" | "starting" | "on" | "denied" | "unavailable">("idle");
  const streamRef = useRef<MediaStream | null>(null);
  const onTextRef = useRef(onText);
  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStatus((s) => (s === "on" || s === "starting" ? "idle" : s));
  }, []);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return setStatus("unavailable");
    setStatus("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStatus("on");
    } catch (e) {
      setStatus((e as Error).name === "NotAllowedError" ? "denied" : "unavailable");
    }
  }, []);

  useEffect(() => {
    if (status !== "on" || !active) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const native = window.BarcodeDetector ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;
    let jsQR: typeof import("jsqr").default | null = null;
    if (!native) import("jsqr").then((m) => (jsQR = m.default));

    const tick = async () => {
      const v = videoRef.current;
      if (cancelled || !v || v.readyState < 2) return void (timer = setTimeout(tick, 200));
      try {
        let text: string | null = null;
        if (native) {
          text = (await native.detect(v))[0]?.rawValue ?? null;
        } else if (jsQR && ctx) {
          const w = Math.min(640, v.videoWidth);
          const h = Math.round((v.videoHeight / v.videoWidth) * w);
          canvas.width = w;
          canvas.height = h;
          ctx.drawImage(v, 0, 0, w, h);
          text = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" })?.data ?? null;
        }
        if (text) onTextRef.current(text);
      } catch {
        /* keep scanning */
      }
      if (!cancelled) timer = setTimeout(tick, 200);
    };
    tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [status, active]);

  useEffect(() => stop, [stop]);
  return { videoRef, status, start, stop };
}

/**
 * PRD S5: the handover. The seller scans the buyer's QR (or types the code).
 * The browser only works out which order the code belongs to. The server checks
 * it against the payment hash, rate-limits wrong codes (Y7) and releases the money.
 */
export function Scanner({
  queue: initialQueue,
  preselect,
  simulated,
}: {
  queue: QueueOrder[];
  preselect?: string;
  simulated: boolean;
}) {
  const now = useNow();
  const [queue, setQueue] = useState(initialQueue);
  const [result, setResult] = useState<Result | null>(null);
  const [checking, setChecking] = useState(false);
  const [manual, setManual] = useState("");
  const lastScan = useRef<{ text: string; at: number } | null>(null);

  const router = useRouter();
  const verify = useCallback(
    async (code: `0x${string}`, orderId?: string) => {
      setChecking(true);
      const hash = await paymentHashFor(code);
      const target = orderId ? queue.find((o) => o.id === orderId) : queue.find((o) => o.paymentHash === hash);

      if (!target) {
        setChecking(false);
        return setResult({
          kind: "error",
          message: orderId
            ? "That order isn't waiting for handover. It may already be released or refunded."
            : "This code doesn't match any of your locked orders. Check you're scanning the right buyer's code.",
        });
      }
      try {
        await api(`/api/orders/${target.id}/complete`, { code });
      } catch (e) {
        const message =
          e instanceof ApiCallError && e.code === "wrong_code"
            ? `That code doesn't match order ${target.id}. Don't hand over the item yet.`
            : e instanceof ApiCallError && e.code === "too_many_attempts"
              ? "Too many wrong codes for this order. It's paused for safety. Try again in a few minutes."
              : e instanceof ApiCallError && e.code === "expired"
                ? "The hold on this order has ended, so the buyer is being refunded. Don't hand over the item."
                : `${errorMessage(e)} Don't hand over the item yet.`;
        return setResult({ kind: "error", message });
      } finally {
        setChecking(false);
      }
      setQueue((q) => q.filter((o) => o.id !== target.id));
      setResult({ kind: "ok", order: target });
      router.refresh(); // the Orders badge and bell counts come from the server
      if ("vibrate" in navigator) navigator.vibrate?.(60);
    },
    [queue, router],
  );

  const onScan = useCallback(
    (text: string) => {
      if (checking || result) return;
      const t = Date.now();
      if (lastScan.current && lastScan.current.text === text && t - lastScan.current.at < 3000) return;
      lastScan.current = { text, at: t };
      const qr = parseQrPayload(text);
      if (qr) return void verify(qr.code, qr.orderId);
      const typed = parseCode(text);
      if (typed) return void verify(typed);
      setResult({ kind: "error", message: "That isn't a Handover code. Ask the buyer to open their order page." });
    },
    [checking, result, verify],
  );

  const { videoRef, status, start, stop } = useCamera(onScan, !result && !checking);

  /** The buyer's optional 10-character code: the server opens their sealed secret with it. */
  const verifyShort = async (short: string) => {
    setChecking(true);
    try {
      const target = preselect && queue.some((o) => o.id === preselect) ? preselect : undefined;
      const { order } = await api<{ order: { id: string } }>("/api/scan/short", { code: short, orderId: target });
      const done = queue.find((o) => o.id === order.id);
      setQueue((q) => q.filter((o) => o.id !== order.id));
      // Locked after this page loaded: show it on its own order page instead.
      if (done) setResult({ kind: "ok", order: done });
      else router.push(`/dashboard/orders/${order.id}`);
      router.refresh();
    } catch (e) {
      const message =
        e instanceof ApiCallError && e.code === "wrong_code"
          ? "That short code doesn't match any of your locked orders. Check it with the buyer, or scan their QR."
          : `${errorMessage(e)} Don't hand over the item yet.`;
      setResult({ kind: "error", message });
    } finally {
      setChecking(false);
    }
  };

  const submitManual = () => {
    const code = parseCode(manual);
    const short = code ? null : parseShortCode(manual);
    if (short) return void verifyShort(short);
    if (!code) {
      // Right length but it doesn't decode: almost always one mistyped character.
      const fullLength = manual.replace(/[\s-]/g, "").length === 52;
      return setResult({
        kind: "error",
        message: fullLength
          ? "One of the characters is wrong. Check each group against the buyer's screen."
          : "That doesn't look like a code. Type the buyer's 10-character short code, or the long one (13 groups of 4).",
      });
    }
    void verify(code, preselect && queue.some((o) => o.id === preselect) ? preselect : undefined);
  };

  const reset = () => {
    setResult(null);
    setManual("");
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
        {result?.kind === "ok" ? (
          <div className="flex flex-col items-center gap-4 py-8 text-center" role="status" aria-live="polite">
            <span className="grid size-20 animate-rise place-items-center rounded-full bg-success-soft text-success">
              <CheckCircle2 size={40} strokeWidth={1.75} aria-hidden />
            </span>
            <div>
              <p className="text-caption font-medium uppercase tracking-[0.08em] text-success">Payment received</p>
              <p className="num mt-1 text-display font-bold">{formatNaira(result.order.amountNaira)}</p>
            </div>
            <p className="max-w-sm text-h2 font-bold">The sale is complete.</p>
            <p className="max-w-sm text-small text-text-2">
              {result.order.item} · order <span className="mono">{result.order.id}</span>.{" "}
              {result.order.testMoney
                ? "It was paid with Handover's demo wallet, so it's test money: it counts toward your track record but can't be cashed out."
                : "The money is yours and shows in your wallet."}
            </p>
            {simulated && <PreviewBadge label="Preview: payments are simulated" />}
            <div className="mt-2 flex w-full max-w-sm flex-col gap-2 sm:flex-row">
              <Button block onClick={reset} icon={<ScanLine size={18} aria-hidden />}>
                Scan another
              </Button>
              <Link
                href="/dashboard/wallet"
                className="inline-flex h-11 w-full items-center justify-center rounded-control border border-border bg-surface-2 px-4 font-medium hover:bg-border/60"
              >
                Open wallet
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="relative mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-window bg-ink">
              <video ref={videoRef} playsInline muted className={cn("size-full object-cover", status !== "on" && "invisible")} />
              {/* Viewfinder corners */}
              <div className="pointer-events-none absolute inset-[14%]" aria-hidden>
                {["left-0 top-0 border-l-4 border-t-4 rounded-tl-2xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-2xl", "left-0 bottom-0 border-l-4 border-b-4 rounded-bl-2xl", "right-0 bottom-0 border-r-4 border-b-4 rounded-br-2xl"].map(
                  (c) => (
                    <span key={c} className={cn("absolute size-12 border-white/90", c)} />
                  ),
                )}
              </div>
              {status !== "on" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center text-on-ink">
                  {status === "denied" || status === "unavailable" ? (
                    <>
                      <CameraOff size={32} strokeWidth={1.5} aria-hidden />
                      <p className="text-body font-medium">
                        {status === "denied" ? "Camera access is blocked" : "No camera found"}
                      </p>
                      <p className="max-w-xs text-small opacity-75">
                        {status === "denied" ? "Allow the camera in your browser settings, or type the code below." : "Type the buyer's code below instead."}
                      </p>
                    </>
                  ) : (
                    <>
                      <Camera size={32} strokeWidth={1.5} aria-hidden />
                      <p className="max-w-xs text-body opacity-90">Point your camera at the buyer&apos;s code once they&apos;ve checked the item.</p>
                      <button
                        type="button"
                        onClick={start}
                        disabled={status === "starting"}
                        className="mt-1 inline-flex h-11 items-center gap-2 rounded-control bg-white px-5 font-medium text-[#0E1220] disabled:opacity-60"
                      >
                        <Camera size={18} aria-hidden />
                        {status === "starting" ? "Starting camera…" : "Start camera"}
                      </button>
                    </>
                  )}
                </div>
              )}
              {checking && (
                <div className="absolute inset-0 grid place-items-center bg-ink/70 text-on-ink" role="status">
                  <span className="flex items-center gap-2 text-body font-medium">
                    <Lock size={18} className="animate-padlock" aria-hidden />
                    Checking code…
                  </span>
                </div>
              )}
            </div>
            {status === "on" && (
              <button type="button" onClick={stop} className="self-center text-small text-text-2 hover:text-text">
                Stop camera
              </button>
            )}

            {result?.kind === "error" && (
              <div role="alert" className="flex items-start gap-3 rounded-stat border border-danger/40 bg-danger-soft px-4 py-3">
                <ShieldAlert size={18} className="mt-0.5 shrink-0 text-danger" aria-hidden />
                <div className="flex-1 text-small">
                  <p>{result.message}</p>
                  <button type="button" onClick={reset} className="mt-1 font-medium text-danger underline-offset-4 hover:underline">
                    Try again
                  </button>
                </div>
              </div>
            )}

            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                submitManual();
              }}
            >
              <p className="flex items-center gap-2 text-small font-medium">
                <Keyboard size={16} className="text-text-2" aria-hidden />
                Or type the code
              </p>
              <div className="flex gap-2">
                <div className="min-w-0 flex-1">
                  <Input
                    aria-label="Buyer's code"
                    value={manual}
                    onChange={(e) => {
                      setManual(e.target.value);
                      if (result?.kind === "error") setResult(null);
                    }}
                    placeholder="Short code or long code"
                    className="mono uppercase"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
                <Button type="submit" disabled={!manual.trim() || checking}>
                  Check
                </Button>
              </div>
            </form>
          </>
        )}
      </section>

      <aside className="flex flex-col gap-3 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
        <div className="flex items-baseline justify-between">
          <h2 className="text-h2 font-bold">Waiting for handover</h2>
          <span className="num text-small text-text-2">{queue.length}</span>
        </div>
        {queue.length === 0 ? (
          <p className="py-6 text-center text-small text-text-2">Nothing locked right now. New orders show up here.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {queue.map((o) => {
              const left = o.expiresAt && now !== null ? o.expiresAt - now : null;
              return (
                <li key={o.id}>
                  <Link
                    href={`/dashboard/orders/${o.id}`}
                    className={cn(
                      "flex items-center gap-3 rounded-stat p-2.5 transition-colors hover:bg-surface-2",
                      preselect === o.id && "bg-accent-soft hover:bg-accent-soft",
                    )}
                  >
                    <div className="photo-frame size-11 shrink-0 overflow-hidden rounded-[10px] bg-surface-2">
                      <ProductImage src={o.imageUrl} category={o.category} iconSize={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-small font-medium">{o.item}</p>
                      <p className="mono text-caption text-text-2">{o.id}</p>
                    </div>
                    <div className="text-right">
                      <p className="num text-small font-bold">{formatNaira(o.amountNaira)}</p>
                      <p className={cn("num text-caption", left !== null && left < 3_600_000 ? "text-warning" : "text-text-2")}>
                        {left === null ? "" : left > 0 ? formatDuration(left) : "ended"}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-auto border-t border-border pt-3 text-caption text-text-3">
          The buyer shows the QR on their order page. If the camera can&apos;t read it, type the code under the QR instead.
        </p>
      </aside>
    </div>
  );
}
