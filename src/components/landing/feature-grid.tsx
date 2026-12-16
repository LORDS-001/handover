import {
  ArrowUpRight,
  BadgeCheck,
  BellRing,
  Bike,
  Languages,
  Lock,
  ScanLine,
  Share2,
  ShieldCheck,
  Smartphone,
  Undo2,
  Zap,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LOCALE_NAMES, LOCALES } from "@/lib/i18n/locales";
import { cn } from "@/lib/cn";
import { formatHoldLength } from "@/lib/time";

interface Feature {
  icon: LucideIcon;
  title: string;
  body: string;
  /** Wide card on large screens, with room for a small picture of the feature. */
  wide?: boolean;
  dark?: boolean;
  extra?: ReactNode;
  link?: { href: string; label: string };
}

/** A pretend phone alert, to show what a seller sees when a buyer pays. */
function AlertMock({ icon: Icon, title, body, when, tone }: { icon: LucideIcon; title: string; body: string; when: string; tone: string }) {
  return (
    <div className="flex items-start gap-3 rounded-[18px] border border-white/10 bg-white/[0.07] p-3.5 backdrop-blur">
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-[11px]", tone)}>
        <Icon size={17} strokeWidth={2} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate text-small font-semibold text-white">{title}</span>
          <span className="shrink-0 text-caption text-white/50">{when}</span>
        </span>
        <span className="block text-caption text-white/65">{body}</span>
      </span>
    </div>
  );
}

/** The landing page's feature tour: what sellers and buyers get, in plain words. */
export function FeatureGrid({ holdHours }: { holdHours: number }) {
  const hold = formatHoldLength(holdHours);
  const features: Feature[] = [
    {
      icon: BellRing,
      title: "Know the moment they pay",
      body: "Turn on alerts and your phone buzzes the moment a buyer's money is locked, and again when it's released. Every sale, refund, rating and cash-out is kept in your notification centre.",
      wide: true,
      dark: true,
      extra: (
        <div className="flex min-w-0 flex-col gap-2.5" aria-hidden>
          <AlertMock icon={Lock} tone="bg-[#3CC68A] text-[#04130b]" title="₦25,000 locked for Vintage Levi's jacket" body="Meet the buyer and scan their code." when="now" />
          <AlertMock icon={BadgeCheck} tone="bg-white text-[#0B0E15]" title="₦25,000 released" body="You scanned the buyer's code. The money is yours." when="2h" />
        </div>
      ),
    },
    {
      icon: Zap,
      title: "Quick sale links",
      body: "Agreed a price in the DMs? Type what, how much and where to meet, and paste a protected payment link back into the chat. It takes seconds.",
    },
    {
      icon: ScanLine,
      title: "Scan to get paid",
      body: "At the meetup, scan the buyer's QR code and the money is yours on the spot. No \"please confirm my transfer\", no screenshots.",
    },
    {
      icon: Undo2,
      title: "Refunds that happen by themselves",
      body: `If the handover doesn't happen within ${hold}, the buyer gets their money back automatically. No disputes, no chasing anyone.`,
    },
    {
      icon: Bike,
      title: "Works with riders too",
      body: "Not meeting in person? The buyer opens the parcel, checks it, and taps \"I've received it\" to release the money.",
    },
    {
      icon: Languages,
      title: "Buyers read it in their language",
      body: "Product, checkout and order pages switch to the buyer's language on their own, so you can sell beyond your city.",
      wide: true,
      extra: (
        <ul className="flex flex-wrap gap-2" aria-label="Languages">
          {LOCALES.map((l) => (
            <li key={l} className="rounded-full border border-border bg-surface-2 px-3.5 py-1.5 text-small text-text">
              {LOCALE_NAMES[l]}
            </li>
          ))}
        </ul>
      ),
    },
    {
      icon: Smartphone,
      title: "An app on your home screen",
      body: "Install Handover in one tap. It opens straight to your dashboard, with shortcuts to Scan and Quick sale. No app store needed.",
    },
    {
      icon: Share2,
      title: "Links that sell",
      body: "Your product and shop links show the photo, the price and the protection promise in WhatsApp, Instagram and X.",
    },
    {
      icon: BadgeCheck,
      title: "A track record buyers trust",
      body: "Every completed handover, repeat buyer and star rating builds your public record, with a card sized for your Status and Stories.",
    },
    {
      icon: ShieldCheck,
      title: "Proof anyone can check",
      body: "Every receipt can be checked against the payment in your own browser. You don't have to take our word for it.",
      link: { href: "/proof", label: "See the proof" },
    },
  ];

  return (
    <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {features.map(({ icon: Icon, title, body, wide, dark, extra, link }) => (
        <li
          key={title}
          className={cn(
            "flex min-w-0 flex-col gap-4 rounded-[24px] border p-6 sm:p-7",
            wide && "sm:col-span-2",
            dark ? "border-transparent bg-[#0B0E15] text-white dark:bg-[#05070b] dark:ring-1 dark:ring-white/10" : "border-border bg-surface",
            extra != null && "lg:grid lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-8",
          )}
        >
          <div className="flex min-w-0 flex-col gap-4">
            <span
              className={cn(
                "grid size-11 place-items-center rounded-[14px]",
                dark ? "bg-[#3CC68A] text-[#04130b]" : "bg-accent-soft text-accent-ink",
              )}
            >
              <Icon size={21} strokeWidth={1.9} aria-hidden />
            </span>
            <h3 className="text-[19px] font-semibold leading-[26px] tracking-[-0.015em]">{title}</h3>
            <p className={cn("text-body", dark ? "text-white/70" : "text-text-2")}>{body}</p>
            {link && (
              <Link href={link.href} className="mt-auto inline-flex w-fit items-center gap-1 text-small font-medium text-accent-ink underline-offset-4 hover:underline">
                {link.label}
                <ArrowUpRight size={14} aria-hidden />
              </Link>
            )}
          </div>
          {extra}
        </li>
      ))}
    </ul>
  );
}
