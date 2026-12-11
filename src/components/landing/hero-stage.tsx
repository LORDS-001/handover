"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  RotateCcw,
  ScanLine,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import QRCode from "react-qr-code";
import { cn } from "@/lib/cn";

export interface StageProduct {
  title: string;
  image: string;
  naira: string;
  asset: string;
  shop: string;
  stock: number;
}

const THUMBS = [
  {
    src: "/images/products/air-force-1.webp",
    className: "left-[3%] top-[44%] size-[76px] [animation-delay:-1s]",
  },
  {
    src: "/images/products/kaftan-shirt.webp",
    className: "left-[15%] top-[4%] size-[68px] [animation-delay:-3s]",
  },
  {
    src: "/images/products/airpods-pro.webp",
    className: "right-[15%] top-[1%] size-[72px] [animation-delay:-5s]",
  },
  {
    src: "/images/products/raffia-basket.webp",
    className: "right-[3%] top-[38%] size-[78px] [animation-delay:-2s]",
  },
];

/**
 * The hero's centrepiece: a real-looking listing, the buyer's handover pass, and the
 * lock status around them. The 01/03 control steps through what can happen to the money.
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
  const stages = [
    {
      id: "locked",
      name: "Locked",
      pills: [
        { tone: "bg-accent", pulse: true, text: "Locked on Fiber Network" },
        {
          tone: "bg-text-3",
          text: `Back to the buyer in ${holdHours}h if no handover`,
        },
      ],
      pass: {
        Icon: ScanLine,
        title: "Show at handover",
        sub: "Only after you've checked the item",
      },
    },
    {
      id: "released",
      name: "Released",
      pills: [
        { tone: "bg-text", text: "Code scanned · paid to the seller" },
        {
          tone: "bg-text-3",
          text: "Paid on the spot, no transfer to wait for",
        },
      ],
      pass: {
        Icon: Check,
        title: "Code accepted",
        sub: "The seller hands over the item",
      },
    },
    {
      id: "refunded",
      name: "Refunded",
      pills: [
        { tone: "bg-warning", text: "Returned to the buyer" },
        { tone: "bg-text-3", text: "No handover before the hold ended" },
      ],
      pass: {
        Icon: RotateCcw,
        title: "Hold ended",
        sub: "Nothing was taken. Stock is back",
      },
    },
  ] as const;
  const [i, setI] = useState(0);
  const stage = stages[i];
  const step = (d: number) =>
    setI((n) => (n + d + stages.length) % stages.length);

  return (
    <>
      <div className="relative mx-auto mt-6 w-full max-w-[1120px] md:mt-2">
        <div className="relative h-[330px] sm:h-[390px] md:h-[440px]">
          {/* The oversized wordmark behind the scene, like a watermark. */}
          <p
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 select-none text-center text-[clamp(96px,19vw,290px)] font-semibold leading-[0.8] tracking-[-0.065em] text-ink/[0.045] dark:text-white/[0.035]"
          >
            handover
          </p>

          {THUMBS.map((t) => (
            <div
              key={t.src}
              aria-hidden
              className={cn(
                "absolute hidden overflow-hidden rounded-[12px] shadow-[0_12px_30px_-12px_rgb(16_19_26/0.35)] animate-float lg:block",
                t.className,
              )}
            >
              <Image
                src={t.src}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </div>
          ))}

          {/* Listing card */}
          <article
            aria-label={`Example listing: ${product.title}, ${product.naira}`}
            className="absolute left-1/2 top-2 w-[214px] -translate-x-[80%] -rotate-[4deg] overflow-hidden rounded-[22px] border border-white/70 bg-surface/85 shadow-[0_30px_60px_-24px_rgb(16_19_26/0.35)] backdrop-blur-xl sm:w-[268px] md:top-4 md:w-[300px] md:-translate-x-[72%] dark:border-white/10"
          >
            <div className="relative aspect-[5/4] bg-surface-2">
              <Image
                src={product.image}
                alt=""
                fill
                sizes="300px"
                className="object-cover"
                priority
              />
              <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-text backdrop-blur">
                {product.stock} in stock
              </span>
            </div>
            <div className="flex flex-col gap-1 p-4">
              <span className="text-caption text-text-3">@{product.shop}</span>
              <span className="truncate text-body font-medium text-text">
                {product.title}
              </span>
              <span className="num text-h1 font-bold text-text">
                {product.naira}
              </span>
              <span className="num text-caption text-text-2">
                ≈ {product.asset}
              </span>
            </div>
          </article>

          {/* The buyer's handover pass: the dark centrepiece */}
          <div
            aria-label={`Buyer's handover pass: ${stage.pass.title}`}
            className="absolute left-1/2 top-16 w-[172px] -translate-x-[6%] rotate-[5deg] rounded-[24px] bg-ink p-3.5 text-on-ink shadow-[0_40px_70px_-24px_rgb(16_19_26/0.6)] sm:w-[206px] md:top-20 md:w-[232px] md:translate-x-[4%] dark:bg-[#e9ecf2] dark:text-[#0a0c11]"
          >
            <div className="flex items-center justify-between px-1 pb-3">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] opacity-70">
                Handover pass
              </span>
              <Lock size={13} aria-hidden className="opacity-70" />
            </div>
            <div className="relative overflow-hidden rounded-[16px] bg-white p-3">
              <QRCode
                value="handover-example-pass-not-a-real-code"
                size={256}
                className="h-auto w-full"
                aria-hidden
                fgColor="#0E1220"
              />
              {stage.id !== "locked" && (
                <div
                  key={stage.id}
                  className="absolute inset-0 grid animate-swap place-items-center bg-white/85 backdrop-blur-[2px]"
                >
                  <span
                    className={cn(
                      "grid size-14 place-items-center rounded-full",
                      stage.id === "released"
                        ? "bg-accent text-on-accent"
                        : "bg-warning text-white",
                    )}
                  >
                    <stage.pass.Icon size={26} strokeWidth={2.4} aria-hidden />
                  </span>
                </div>
              )}
            </div>
            <div key={stage.id} className="animate-swap px-1 pt-3">
              <p className="text-small font-semibold">{stage.pass.title}</p>
              <p className="text-[11px] leading-4 opacity-70">
                {stage.pass.sub}
              </p>
            </div>
          </div>
        </div>

        {/* Lock status: in its own row so it never covers the cards */}
        <ul
          key={stage.id}
          className="relative flex flex-wrap justify-center gap-2 px-4 pt-3"
        >
          {stage.pills.map((p, n) => (
            <li
              key={p.text}
              style={{ animationDelay: `${n * 80}ms` }}
              className="inline-flex h-10 animate-swap items-center gap-2.5 whitespace-nowrap rounded-full border border-white/70 bg-surface/80 px-4 text-small font-medium text-text shadow-[0_8px_24px_-14px_rgb(16_19_26/0.35)] backdrop-blur-xl dark:border-white/10"
            >
              <span className="relative flex size-2">
                {"pulse" in p && p.pulse && (
                  <span
                    className={cn(
                      "absolute inset-0 animate-ping rounded-full opacity-60",
                      p.tone,
                    )}
                  />
                )}
                <span className={cn("relative size-2 rounded-full", p.tone)} />
              </span>
              {p.text}
            </li>
          ))}
        </ul>
      </div>

      {/* Bottom strip: who it's for, and the stage control */}
      <div className="relative z-10 flex flex-col items-center gap-5 px-5 pb-14 pt-4 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-8">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2.5">
            {people.map((src) => (
              <span
                key={src}
                className="relative size-9 overflow-hidden rounded-full border-2 border-surface"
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
          <p className="text-caption leading-4 text-text">
            Made for social sellers in Lagos,
            <br />
            <span className="text-text-2">
              and the buyers who pay them from anywhere.
            </span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="sr-only" aria-live="polite">
            Showing what happens when the payment is {stage.name.toLowerCase()}
          </span>
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous: what happens to the money"
            className="grid size-11 place-items-center rounded-full border border-text/70 text-text transition-colors hover:bg-ink hover:text-on-ink"
          >
            <ChevronLeft size={18} aria-hidden />
          </button>
          <span className="num w-[110px] text-center text-small text-text-2">
            {String(i + 1).padStart(2, "0")} /{" "}
            {String(stages.length).padStart(2, "0")} ·{" "}
            <span className="text-text">{stage.name}</span>
          </span>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next: what happens to the money"
            className="grid size-11 place-items-center rounded-full border border-text-3/40 text-text transition-colors hover:bg-ink hover:text-on-ink"
          >
            <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      </div>
    </>
  );
}
