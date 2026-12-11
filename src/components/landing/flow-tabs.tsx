"use client";

import { Link2, Lock, RotateCcw, ScanLine } from "lucide-react";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { PillTabs } from "./pill-tabs";

/** "How it works": four steps, one panel at a time. */
export function FlowTabs({
  holdHours,
  children,
}: {
  holdHours: number;
  children: ReactNode;
}) {
  const steps = [
    {
      id: "list",
      label: "List & share",
      Icon: Link2,
      image: "/images/landing/seller.webp",
      alt: "A seller photographing clothes for her shop",
      title: "A shop link you can drop anywhere",
      body: "Sign up with your email, add an item with up to four photos, a naira price and how many you have. Share your shop or product link on WhatsApp, Instagram or X.",
      points: [
        "No password: sign in with an emailed link",
        "Buyers check out as guests, no account",
        "Every link gets a preview card with photo and price",
      ],
    },
    {
      id: "lock",
      label: "Lock on Fiber",
      Icon: Lock,
      image: "/images/landing/step-pay.webp",
      alt: "A buyer smiling at his phone after paying",
      title: "The money is locked, not sent",
      body: "At checkout the buyer's phone makes a secret code. The payment is locked on Fiber Network against that code. The seller can see it's there, but can't take it.",
      points: [
        "The code never leaves the buyer's phone until handover",
        "The item is reserved, so it can't sell twice",
        "The buyer keeps a recovery copy of the code",
      ],
    },
    {
      id: "scan",
      label: "Meet & scan",
      Icon: ScanLine,
      image: "/images/landing/step-scan.webp",
      alt: "A phone showing a code ready to be scanned",
      title: "Check the item, then show the code",
      body: "Meet in person or wait for the rider. The buyer inspects the item first, then shows the QR or reads out the short code. The seller scans it and is paid on the spot.",
      points: [
        "A wrong code releases nothing",
        "Guessing is blocked after a few tries",
        "Scan first, then hand over: nobody leaves empty-handed",
      ],
    },
    {
      id: "settle",
      label: "Settle or refund",
      Icon: RotateCcw,
      image: "/images/landing/step-meet.webp",
      alt: "A rider on a scooter carrying an order",
      title: "No handover, no money moves",
      body: `If nobody scans the code within ${holdHours} hours, the payment goes back to the buyer and the item goes back in stock. Nobody has to press a button or open a dispute.`,
      points: [
        "Refunds happen on their own",
        "The seller's track record counts completed handovers",
        "Every step is logged on the order",
      ],
    },
  ];
  const [value, setValue] = useState(steps[1].id);
  const s = steps.find((x) => x.id === value)!;
  const n = steps.indexOf(s) + 1;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        {children}
        <PillTabs
          label="How it works"
          panelId="how-panel"
          value={value}
          onChange={setValue}
          tabs={steps.map((x) => ({
            id: x.id,
            label: x.label,
            icon: <x.Icon size={16} aria-hidden />,
          }))}
          className="lg:shrink-0 lg:justify-end lg:pb-2"
        />
      </div>
      <div
        id="how-panel"
        role="tabpanel"
        aria-label={s.label}
        key={s.id}
        className="grid animate-swap gap-6 rounded-[28px] bg-surface/70 p-3 shadow-[0_30px_60px_-40px_rgb(16_19_26/0.35)] backdrop-blur md:grid-cols-[1.05fr_1fr] md:gap-10 md:p-4 dark:border dark:border-border"
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-surface-2 md:aspect-auto md:min-h-[380px]">
          <Image
            src={s.image}
            alt={s.alt}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col justify-center gap-5 px-3 pb-5 md:px-2 md:py-8 md:pr-10">
          <span className="num text-caption font-medium uppercase tracking-[0.18em] text-text-3">
            Step {String(n).padStart(2, "0")} / 04
          </span>
          <h3 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-text sm:text-[34px]">
            {s.title}
          </h3>
          <p className="text-[16px] leading-[26px] text-text-2">{s.body}</p>
          <ul className="flex flex-col gap-2.5 border-t border-border pt-5">
            {s.points.map((p) => (
              <li
                key={p}
                className="flex items-start gap-3 text-body text-text"
              >
                <span
                  className="mt-[9px] size-1.5 shrink-0 rounded-full bg-ink"
                  aria-hidden
                />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
