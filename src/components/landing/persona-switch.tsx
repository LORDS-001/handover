"use client";

import { Globe2, ShoppingBag, Store } from "lucide-react";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { PillTabs } from "./pill-tabs";

const PERSONAS = [
  {
    id: "sellers",
    label: "Social sellers",
    Icon: Store,
    image: "/images/landing/seller.webp",
    alt: "A seller arranging her stock",
    kicker: "Thrift, fashion, gadgets, food",
    title: "Buyers who've already paid before you leave the house.",
    points: [
      [
        "Committed buyers",
        "The money is locked before you pack the order. No more ghosting after you've travelled across Lagos.",
      ],
      [
        "Paid when you scan",
        "The payment is yours the moment the buyer's code checks out. No 'please confirm my transfer'.",
      ],
      [
        "A record that follows you",
        "Every completed handover adds to the track record buyers see on your shop.",
      ],
    ],
  },
  {
    id: "buyers",
    label: "Buyers in Lagos",
    Icon: ShoppingBag,
    image: "/images/landing/handover.webp",
    alt: "Two people exchanging a parcel",
    kicker: "Meetups and rider drop-offs",
    title: "Your money waits for the item, not the other way round.",
    points: [
      [
        "Never released early",
        "The seller can see your payment but can't touch it until you show your code.",
      ],
      [
        "Inspect first",
        "Open the parcel, check the size, test the phone. Then show the code.",
      ],
      [
        "Nothing to chase",
        "If the seller doesn't show, the money comes back to you on its own.",
      ],
    ],
  },
  {
    id: "diaspora",
    label: "Buying from abroad",
    Icon: Globe2,
    image: "/images/landing/lagos.webp",
    alt: "A busy Lagos street",
    kicker: "Paying for family back home",
    title:
      "Pay a Lagos seller from anywhere. Someone you trust holds the code.",
    points: [
      [
        "Send the code, not the money",
        "Forward the handover code to the person collecting. The seller is paid only when they scan it.",
      ],
      [
        "No middleman to trust",
        "The lock is enforced by the payment network itself, not by an agent or a company account.",
      ],
      [
        "Today, on testnet",
        "Pay from the hosted test wallet in one tap, or scan the invoice with your own Fiber wallet.",
      ],
    ],
  },
];

/** "Who it's for": one persona at a time. */
export function PersonaSwitch({ children }: { children: ReactNode }) {
  const [value, setValue] = useState(PERSONAS[0].id);
  const p = PERSONAS.find((x) => x.id === value)!;
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        {children}
        <PillTabs
          label="Who it's for"
          panelId="who-panel"
          value={value}
          onChange={setValue}
          tabs={PERSONAS.map((x) => ({
            id: x.id,
            label: x.label,
            icon: <x.Icon size={16} aria-hidden />,
          }))}
          className="lg:shrink-0 lg:pb-2"
        />
      </div>
      <div
        id="who-panel"
        role="tabpanel"
        aria-label={p.label}
        key={p.id}
        className="grid animate-swap gap-8 md:grid-cols-[1fr_1.15fr] md:gap-14"
      >
        <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-surface-2 md:aspect-auto md:min-h-[520px]">
          <Image
            src={p.image}
            alt={p.alt}
            fill
            sizes="(min-width: 768px) 45vw, 100vw"
            className="object-cover"
          />
          <span className="absolute bottom-4 left-4 rounded-full bg-surface/90 px-3.5 py-1.5 text-caption font-medium text-text backdrop-blur">
            {p.kicker}
          </span>
        </div>
        <div className="flex flex-col justify-center gap-8">
          <h3 className="text-[30px] font-semibold leading-[1.08] tracking-[-0.035em] text-text sm:text-[40px]">
            {p.title}
          </h3>
          <ol className="flex flex-col">
            {p.points.map(([t, d], i) => (
              <li
                key={t}
                className="grid grid-cols-[48px_1fr] gap-x-2 border-t border-text-3/20 py-5"
              >
                <span
                  aria-hidden
                  className="num pt-0.5 text-caption text-text-2"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <p className="text-[17px] font-semibold tracking-[-0.01em] text-text">
                    {t}
                  </p>
                  <p className="mt-1 text-body text-text-2">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
