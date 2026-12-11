import {
  ArrowRight,
  BadgeCheck,
  Check,
  Link2,
  Lock,
  QrCode,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Store,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { StatusChip } from "@/components/ui/chips";
import { ASSET } from "@/lib/money";

const STEPS = [
  {
    Icon: Lock,
    image: "/images/landing/step-pay.webp",
    alt: "A buyer smiling at his phone after paying",
    title: "Your money is locked",
    body: "Pay with protection from the seller's link. The seller can see your payment is there, but can't take it.",
  },
  {
    Icon: ScanLine,
    image: "/images/landing/step-scan.webp",
    alt: "A phone showing a code ready to be scanned",
    title: "Released when you show your code",
    body: "Meet the seller or the rider, check the item, then show your code. The seller scans it and gets paid on the spot.",
  },
  {
    Icon: RotateCcw,
    image: "/images/landing/step-meet.webp",
    alt: "A rider on a scooter carrying an order",
    title: "Returned if the handover doesn't happen",
    body: "No meetup, no money moves. When the hold ends, your payment comes back to you automatically.",
  },
];

const SELLER_POINTS = [
  { Icon: Zap, title: "Buyers who are ready to pay", body: "Money is locked before you leave the house. No more no-shows after you've packed the order." },
  { Icon: QrCode, title: "Paid the moment you scan", body: "Scan the buyer's code at handover and the payment is yours. No waiting for transfers to clear." },
  { Icon: Link2, title: "One link for your bio", body: "A shop page you can share on WhatsApp, Instagram or X, with your track record built in." },
  { Icon: BadgeCheck, title: "A reputation that follows you", body: "Every completed order adds to the record buyers see before they pay." },
];

const FAQ = [
  {
    q: "Who holds my money while it's locked?",
    a: "No one. The payment is locked with a code that only your phone holds. The seller can't take it without your code, and Handover can't either.",
  },
  {
    q: "What if the seller never shows up?",
    a: "Do nothing. When the hold ends, the payment returns to you automatically. You'll see it marked Refunded.",
  },
  {
    q: "When should I show my code?",
    a: "Only after you've checked the item and you're happy with it. Showing the code is what releases the money.",
  },
  {
    q: "What if I lose my phone?",
    a: "Save a recovery copy of your code when you pay. If you can't find it, the payment still comes back to you when the hold ends.",
  },
  {
    q: "What do I pay with?",
    a:
      ASSET === "RUSD"
        ? "A dollar stablecoin (RUSD) on Fiber Network. Prices are shown in naira so you always know what you're paying."
        : "CKB, sent over Fiber Network, a fast payment network. Prices are shown in naira so you always know what you're paying.",
  },
];

/** A static illustration of the locked state, built from real components. */
function LockedPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[340px]">
      <div className="absolute -inset-6 -z-10 rounded-[40px] bg-gradient-to-br from-accent-soft via-transparent to-transparent blur-2xl" aria-hidden />
      <div className="flex flex-col items-center gap-4 rounded-window border border-border bg-surface p-6 text-center shadow-3">
        <div className="flex w-full items-center justify-between">
          <span className="text-caption text-text-3">Order HO-7K2P9QXM</span>
          <StatusChip state="locked" />
        </div>
        <div className="relative grid size-36 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="50" cy="50" r="45" fill="none" stroke="var(--border)" strokeWidth="5" />
            <circle cx="50" cy="50" r="45" fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" strokeDasharray="283" strokeDashoffset="70" />
          </svg>
          <div className="flex flex-col items-center">
            <span className="num text-h1 font-bold">08:42:17</span>
            <span className="text-caption text-text-2">left to meet</span>
          </div>
        </div>
        <div>
          <p className="num text-h1 font-bold">₦25,000</p>
          <p className="text-small text-text-2">Vintage Levi&apos;s denim jacket</p>
        </div>
        <div className="flex w-full items-center gap-2 rounded-stat bg-surface-2 p-3 text-left text-small text-text-2">
          <ShieldCheck size={18} className="shrink-0 text-accent" aria-hidden />
          Show your code only after you&apos;ve checked the item.
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 md:grid-cols-[1.1fr_1fr] md:pt-20">
        <div className="flex flex-col gap-6">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-caption font-medium text-text-2">
            <ShieldCheck size={14} className="text-accent" aria-hidden />
            Protected payments for social sellers
          </span>
          <h1 className="text-[40px] font-bold leading-[44px] tracking-[-0.03em] sm:text-[56px] sm:leading-[60px]">
            The social marketplace where no one else holds your money.
          </h1>
          <p className="max-w-xl text-[17px] leading-[28px] text-text-2">
            Buy from sellers you found on WhatsApp, Instagram or X. Your payment stays locked until the item is in your
            hands, and comes back to you if the handover doesn&apos;t happen.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/discover"
              className="inline-flex h-12 items-center gap-2 rounded-control bg-accent px-5 text-[15px] font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              Browse sellers
              <ArrowRight size={18} aria-hidden />
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-12 items-center gap-2 rounded-control border border-border bg-surface px-5 text-[15px] font-medium transition-colors hover:bg-surface-2"
            >
              <Store size={18} aria-hidden />
              Start selling
            </Link>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-small text-text-2">
            {["No company holds the funds", "Refunds are automatic", "No bank transfer needed"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check size={16} className="text-success" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- static demo photo */}
          <img
            src="/images/landing/handover.webp"
            alt="A seller handing a phone to a buyer across a shop counter"
            // Lazy so prefetching "/" from other pages doesn't preload it there; it is in view here, so it loads at once.
            loading="lazy"
            className="aspect-[4/3] w-full rounded-window object-cover shadow-2 md:ml-auto md:aspect-[4/5] md:w-[88%]"
          />
          <div className="-mt-24 px-4 sm:-mt-32 md:absolute md:-bottom-10 md:left-0 md:mt-0 md:w-[300px] md:px-0">
            <LockedPreview />
          </div>
        </div>
      </section>

      <section id="how" className="scroll-mt-20 border-y border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-[28px] font-bold leading-9 tracking-[-0.02em]">How protection works</h2>
          <p className="mt-2 max-w-2xl text-body text-text-2">
            The code is the key. Only your phone has it, and the money only moves when you choose to show it.
          </p>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ Icon, image, alt, title, body }, i) => (
              <li key={title} className="flex flex-col gap-3 overflow-hidden rounded-card bg-surface-2 p-6 pt-0">
                {/* eslint-disable-next-line @next/next/no-img-element -- static demo photo */}
                <img src={image} alt={alt} loading="lazy" className="-mx-6 mb-2 aspect-[16/10] w-[calc(100%+3rem)] max-w-none object-cover" />
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-full bg-accent-soft text-accent">
                    <Icon size={20} strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="num text-display font-bold text-border">{i + 1}</span>
                </div>
                <h3 className="text-h2 font-bold">{title}</h3>
                <p className="text-body text-text-2">{body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex items-start gap-3 rounded-card border border-border p-5 text-body">
            <ScanLine size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden />
            <p className="text-text-2">
              <span className="font-medium text-text">Scan, then hand over.</span> At the meetup the seller scans your code
              and sees &ldquo;Payment received&rdquo; before giving you the item. Both sides are covered.
            </p>
          </div>
        </div>
      </section>

      <section id="sellers" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1fr_1.3fr]">
          <div className="flex flex-col gap-4">
            <h2 className="text-[28px] font-bold leading-9 tracking-[-0.02em]">For sellers who sell in the DMs</h2>
            <p className="text-body text-text-2">
              Put your products on a shop page, share the link where your buyers already are, and get paid at the door.
            </p>
            <Link
              href="/signup"
              className="inline-flex h-11 w-fit items-center gap-2 rounded-control bg-ink px-4 text-body font-medium text-on-ink hover:opacity-90"
            >
              Open your shop
              <ArrowRight size={16} aria-hidden />
            </Link>
            <p className="text-caption text-text-3">1% fee on completed orders. Nothing to pay before you sell.</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- static demo photo */}
            <img
              src="/images/landing/seller.webp"
              alt="A seller checking an order on her phone next to packed parcels"
              loading="lazy"
              className="mt-4 aspect-[4/3] w-full rounded-card object-cover"
            />
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {SELLER_POINTS.map(({ Icon, title, body }) => (
              <li key={title} className="flex flex-col gap-2 rounded-card bg-surface p-5 shadow-1 dark:border dark:border-border">
                <Icon size={20} strokeWidth={1.75} className="text-accent" aria-hidden />
                <h3 className="text-body font-bold">{title}</h3>
                <p className="text-small text-text-2">{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="meetups" className="relative mx-auto mb-16 max-w-6xl overflow-hidden px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-window">
          {/* eslint-disable-next-line @next/next/no-img-element -- static demo photo */}
          <img src="/images/landing/lagos.webp" alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a0c11]/90 via-[#0a0c11]/70 to-[#0a0c11]/20" aria-hidden />
          <div className="relative flex max-w-lg flex-col gap-3 p-8 sm:p-12">
            <h2 id="meetups" className="text-[28px] font-bold leading-9 tracking-[-0.02em] text-white">
              Made for how Lagos buys
            </h2>
            <p className="text-body text-white/85">
              At the shop, the office gate or the bus stop. Wherever you meet, the seller scans your code and both of you
              walk away covered.
            </p>
            <Link
              href="/discover"
              className="mt-2 inline-flex h-11 w-fit items-center gap-2 rounded-control bg-white px-4 text-body font-medium text-[#0a0c11] hover:bg-white/90"
            >
              See who&apos;s selling
              <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 sm:px-6">
        <h2 className="text-[28px] font-bold leading-9 tracking-[-0.02em]">Questions</h2>
        <div className="mt-6 divide-y divide-border rounded-card border border-border bg-surface">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-body font-medium">
                {q}
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-text-2 transition-transform group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="mt-3 text-body text-text-2">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
