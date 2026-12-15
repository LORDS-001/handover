"use client";

import {
  Ban,
  Check,
  Globe,
  Handshake,
  Lock,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import QRCode from "react-qr-code";
import { cn } from "@/lib/cn";
import { formatSpan } from "@/lib/time";

export interface StageProduct {
  title: string;
  image: string;
  naira: string;
  asset: string;
  shop: string;
  seller: string;
  sellerAvatar: string;
}

const STAGES = [
  {
    id: "locked",
    tab: "Fiber Lock",
    Icon: Lock,
    chip: "Payment locked",
    pass: "Locked on Fiber",
    announce: "The payment is locked on Fiber Network until the handover.",
  },
  {
    id: "released",
    tab: "Handover",
    Icon: Handshake,
    chip: "Paid to seller",
    pass: "Code scanned",
    announce: "The seller scanned the buyer's code and was paid on the spot.",
  },
  {
    id: "refunded",
    tab: "Auto-refund",
    Icon: RotateCcw,
    chip: "Back to buyer",
    pass: "Hold ended",
    announce: "No handover happened, so the payment went back to the buyer.",
  },
] as const;

type StageId = (typeof STAGES)[number]["id"];

/* Positions in the hero image's own pixels (1536 × 864), so the overlay stays glued to it. */
const W = 1536;
const H = 864;
const TRAIL =
  "M548 512 C 600 470, 660 438, 722 432 S 820 424, 880 392 S 940 352, 905 318";
const QR_BOX = { x: 722, y: 378, w: 106, h: 106 };

/** Light trails, rings and the scan line drawn over the photo. Decorative. */
function SceneOverlay({ stage }: { stage: StageId }) {
  const reverse = stage === "refunded";
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="absolute inset-0 size-full"
      aria-hidden
      focusable="false"
    >
      <defs>
        <radialGradient id="hs-halo">
          <stop offset="0%" stopColor="#3CC68A" stopOpacity="0.55" />
          <stop offset="60%" stopColor="#3CC68A" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#3CC68A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hs-scan" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#7FF0BE" stopOpacity="0" />
          <stop offset="100%" stopColor="#7FF0BE" stopOpacity="0.95" />
        </linearGradient>
        <filter id="hs-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <clipPath id="hs-qr">
          <rect {...QR_BOX} rx="10" />
        </clipPath>
      </defs>

      {/* Halo breathing behind the code */}
      <circle
        cx={QR_BOX.x + QR_BOX.w / 2}
        cy={QR_BOX.y + QR_BOX.h / 2}
        r="120"
        fill="url(#hs-halo)"
        className="origin-center animate-glow [transform-box:fill-box]"
      />

      {/* Wrist rings sending out ripples */}
      {[
        { cx: 228, cy: 596, rx: 46, ry: 96, delay: "0s" },
        { cx: 1332, cy: 406, rx: 50, ry: 100, delay: "-1.4s" },
      ].map((r) => (
        <g key={r.cx}>
          <ellipse
            {...r}
            fill="none"
            stroke="#3CC68A"
            strokeWidth="3"
            filter="url(#hs-blur)"
            className="origin-center animate-glow [transform-box:fill-box]"
            style={{ animationDelay: r.delay }}
          />
          <ellipse
            {...r}
            fill="none"
            stroke="#5BE0A6"
            strokeWidth="2"
            className="origin-center animate-ripple [transform-box:fill-box]"
            style={{ animationDelay: r.delay }}
          />
        </g>
      ))}

      {/* Lock bubble pulse */}
      <circle
        cx="526"
        cy="410"
        r="44"
        fill="none"
        stroke="#5BE0A6"
        strokeWidth="2"
        className="origin-center animate-ripple [transform-box:fill-box]"
        style={{ animationDelay: "-0.7s" }}
      />

      {/* The money's path: buyer's phone → code → seller's phone */}
      <path
        d={TRAIL}
        fill="none"
        stroke="#3CC68A"
        strokeOpacity="0.35"
        strokeWidth="2"
      />
      <path
        key={stage}
        d={TRAIL}
        pathLength={100}
        fill="none"
        stroke="#9CF5CF"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="14 86"
        filter="url(#hs-blur)"
        className={reverse ? "animate-flow-back" : "animate-flow"}
      />
      <path
        key={`${stage}-core`}
        d={TRAIL}
        pathLength={100}
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="6 94"
        className={reverse ? "animate-flow-back" : "animate-flow"}
      />

      {/* Scan line sweeping the floating code */}
      <g clipPath="url(#hs-qr)">
        <rect
          x={QR_BOX.x}
          y={QR_BOX.y - 14}
          width={QR_BOX.w}
          height="14"
          fill="url(#hs-scan)"
          className="animate-scan"
        />
      </g>

      {/* Sparkles */}
      {[
        [640, 360, "0s"],
        [860, 470, "-0.9s"],
        [470, 470, "-1.6s"],
        [1000, 300, "-2.1s"],
        [700, 520, "-1.2s"],
      ].map(([x, y, d]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r="3.5"
          fill="#E9FFF5"
          className="origin-center animate-twinkle [transform-box:fill-box]"
          style={{ animationDelay: d as string }}
        />
      ))}

      {/* Outcome badges */}
      {stage === "released" && (
        <g
          key="ok"
          className="origin-center animate-swap [transform-box:fill-box]"
        >
          <circle
            cx={QR_BOX.x + QR_BOX.w / 2}
            cy={QR_BOX.y + QR_BOX.h / 2}
            r="34"
            fill="#3CC68A"
          />
          <path
            d={`M${QR_BOX.x + 38} ${QR_BOX.y + 54} l11 11 l20 -22`}
            fill="none"
            stroke="#04130B"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
}

/** Glassy chip used around the scene. */
function Chip({
  children,
  className,
  delay,
}: {
  children: ReactNode;
  className?: string;
  delay?: string;
}) {
  return (
    <div
      className={cn(
        "absolute hidden animate-float items-center gap-2 whitespace-nowrap rounded-full border border-white/80 bg-white/65 px-3.5 py-2 text-small font-medium text-[#1c2029] shadow-[0_10px_28px_-16px_rgb(16_19_26/0.45)] backdrop-blur-xl md:inline-flex dark:border-white/10 dark:bg-[#141821]/75 dark:text-[#e9ecf2]",
        className,
      )}
      style={{ animationDelay: delay }}
    >
      {children}
    </div>
  );
}

/**
 * The hero scene: the hands photo with live light over it, the listing and the buyer's
 * pass floating either side, and a switch that plays what can happen to the money.
 */
export function HeroStage({
  product,
  holdHours,
  people,
}: {
  product: StageProduct;
  holdHours: number;
  people: string[];
}) {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  const [announce, setAnnounce] = useState("");
  const stage = STAGES[i];

  // Plays the three outcomes on a loop until someone picks one, unless motion is reduced.
  useEffect(() => {
    if (!auto) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(
      () => setI((n) => (n + 1) % STAGES.length),
      4200,
    );
    return () => window.clearInterval(t);
  }, [auto]);

  const pick = (n: number) => {
    setAuto(false);
    setI(n);
    setAnnounce(STAGES[n].announce);
  };

  return (
    <>
      {/* The photo and its light, pinned to the bottom of the hero */}
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-[96px] left-1/2 -z-10 aspect-[16/9] w-[200%] -translate-x-1/2 sm:bottom-[40px] sm:w-[150%] md:bottom-0 md:w-[92%] xl:w-[86%]"
      >
        <div className="absolute inset-0 animate-drift">
          <Image
            src="/images/landing/hero-hands.webp"
            alt=""
            fill
            priority
            sizes="(min-width: 768px) 100vw, 200vw"
            className="object-cover [mask-composite:intersect] [mask-image:linear-gradient(to_bottom,transparent,black_30%),linear-gradient(to_right,transparent,black_14%,black_86%,transparent)] dark:brightness-[0.42] dark:contrast-[1.15] dark:saturate-[0.85]"
          />
          <SceneOverlay stage={stage.id} />
        </div>
      </div>

      {/* Floating cards */}
      <div className="relative mx-auto h-[400px] w-full max-w-[1240px] sm:h-[380px] md:h-[clamp(360px,33vw,500px)]">
        {/* Listing card */}
        <article
          aria-label={`Example listing: ${product.title}, ${product.naira}`}
          className="absolute left-3 top-0 flex w-[196px] animate-float gap-2.5 rounded-[16px] border border-white/80 bg-white/75 p-2 sm:w-[250px] sm:gap-3 sm:rounded-[18px] sm:p-2.5 text-[#1c2029] shadow-[0_24px_50px_-24px_rgb(16_19_26/0.45)] backdrop-blur-xl md:left-[5%] md:top-[2%] lg:left-[7%] dark:border-white/10 dark:bg-[#141821]/80 dark:text-[#e9ecf2]"
        >
          <div className="relative size-[48px] shrink-0 overflow-hidden rounded-[10px] bg-[#e9ecf1] sm:size-[64px] sm:rounded-[12px]">
            <Image
              src={product.image}
              alt=""
              fill
              sizes="64px"
              className="object-cover"
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate text-small font-semibold leading-4">
              {product.title}
            </span>
            <span className="num text-caption text-[#4a4f5a] sm:truncate dark:text-[#b9bfca]">
              {product.naira} · ≈ {product.asset}
            </span>
            <span
              key={stage.id}
              className={cn(
                "inline-flex w-fit animate-swap items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                stage.id === "released"
                  ? "bg-[#3CC68A] text-[#04130B]"
                  : stage.id === "refunded"
                    ? "bg-[#fdf0dc] text-[#7a4a06] dark:bg-[#3a2a10] dark:text-[#f5c77a]"
                    : "bg-[#eef0f3] text-[#2b2f38] dark:bg-white/10 dark:text-[#e9ecf2]",
              )}
            >
              {stage.chip}
              <stage.Icon size={11} aria-hidden />
            </span>
            <span className="mt-0.5 hidden items-center gap-1.5 text-[11px] sm:flex text-[#4a4f5a] dark:text-[#b9bfca]">
              <span className="relative size-4 overflow-hidden rounded-full">
                <Image
                  src={product.sellerAvatar}
                  alt=""
                  fill
                  sizes="16px"
                  className="object-cover"
                />
              </span>
              {product.seller} (@{product.shop})
            </span>
          </div>
        </article>

        <Chip className="left-[4%] top-[40%] lg:left-[5%]" delay="-2.5s">
          <Globe size={15} aria-hidden />
          Fiber Network
          <span className="rounded-full bg-[#1c2029]/[0.07] px-2 py-0.5 text-[11px] font-semibold dark:bg-white/10">
            CKB
          </span>
        </Chip>

        {/* The buyer's pass */}
        <div
          aria-label={`Buyer's handover pass: ${stage.pass}`}
          className="absolute right-3 top-[44px] w-[120px] animate-float rounded-[22px] border border-white/80 bg-white/60 p-2 shadow-[0_28px_56px_-24px_rgb(16_19_26/0.5)] backdrop-blur-xl [animation-delay:-4s] sm:w-[150px] md:right-[3%] md:top-[-6%] lg:right-[4%] dark:border-white/10 dark:bg-[#141821]/75"
        >
          <div className="mx-auto mb-2 mt-0.5 h-1 w-10 rounded-full bg-[#1c2029]/15 dark:bg-white/20" />
          <div className="rounded-[16px] bg-white p-2.5 text-[#1c2029] shadow-sm">
            <p
              key={stage.id}
              className="flex animate-swap items-center gap-1 whitespace-nowrap text-[10px] font-medium text-[#4a4f5a]"
            >
              <stage.Icon size={10} aria-hidden />
              {stage.pass}
            </p>
            <p className="num mt-0.5 whitespace-nowrap text-[12px] font-semibold tracking-[-0.01em] sm:text-[13px]">
              Code: 74R-X92
            </p>
            <div className="relative mt-2 rounded-[10px] border border-[#e6e8ec] p-1.5">
              <QRCode
                value="handover-example-pass-not-a-real-code"
                size={128}
                className="h-auto w-full"
                aria-hidden
                fgColor="#0E1220"
              />
              {stage.id !== "locked" && (
                <div
                  key={stage.id}
                  className="absolute inset-0 grid animate-swap place-items-center rounded-[10px] bg-white/85"
                >
                  <span
                    className={cn(
                      "grid size-9 place-items-center rounded-full",
                      stage.id === "released"
                        ? "bg-[#3CC68A] text-[#04130B]"
                        : "bg-[#b45309] text-white",
                    )}
                  >
                    {stage.id === "released" ? (
                      <Check size={18} strokeWidth={2.6} aria-hidden />
                    ) : (
                      <RotateCcw size={16} strokeWidth={2.4} aria-hidden />
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <Chip className="right-[2%] top-[56%] lg:right-[3%]" delay="-1s">
          <ShieldCheck size={15} aria-hidden />
          Auto-refund in {formatSpan(holdHours * 3_600_000)}
        </Chip>
        <Chip className="right-[6%] top-[72%] lg:right-[7%]" delay="-3.2s">
          <Ban size={15} aria-hidden />
          Zero escrow
        </Chip>
      </div>

      {/* Bottom strip: who it's for, and the outcome switch */}
      <div className="relative z-10 flex flex-col items-center gap-4 px-4 pb-14 pt-3 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:pb-7">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2.5">
            {people.map((src) => (
              <span
                key={src}
                className="relative size-9 overflow-hidden rounded-full border-2 border-white dark:border-[#141821]"
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="36px"
                  className="object-cover"
                />
              </span>
            ))}
          </div>
          <p className="max-w-[230px] text-caption leading-4 text-[#2b2f38] dark:text-[#d5d9e0]">
            Made for social sellers in Lagos &amp; the buyers who pay them
          </p>
        </div>

        <div>
          <span className="sr-only" aria-live="polite">
            {announce}
          </span>
          <div
            role="group"
            aria-label="What happens to the money"
            className="flex items-center gap-1 rounded-full border border-white/80 bg-white/55 p-1 shadow-[0_10px_28px_-18px_rgb(16_19_26/0.5)] backdrop-blur-xl dark:border-white/10 dark:bg-[#141821]/70"
          >
            {STAGES.map((s, n) => {
              const on = n === i;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pick(n)}
                  className={cn(
                    "relative inline-flex h-10 items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full px-3 text-[13px] font-medium transition-colors sm:gap-2 sm:px-4 sm:text-small",
                    on
                      ? "bg-white text-[#1c2029] shadow-[0_2px_10px_-4px_rgb(16_19_26/0.35)] dark:bg-[#e9ecf2] dark:text-[#0a0c11]"
                      : "text-[#3a3f4a] hover:bg-white/60 dark:text-[#c9ced8] dark:hover:bg-white/10",
                  )}
                >
                  <s.Icon size={15} aria-hidden />
                  {s.tab}
                  {on && auto && (
                    <span
                      key={`${s.id}-bar`}
                      aria-hidden
                      className="absolute inset-x-3 bottom-1 h-[2px] origin-left rounded-full bg-[#3CC68A] [animation:hs-progress_4.2s_linear_both]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
