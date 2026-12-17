import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { FlowTabs } from "@/components/landing/flow-tabs";
import { HeroStage } from "@/components/landing/hero-stage";
import { HonestyTabs } from "@/components/landing/honesty-tabs";
import { LandingNav } from "@/components/landing/landing-nav";
import { DemoCta } from "@/components/landing/demo-cta";
import { FeatureGrid } from "@/components/landing/feature-grid";
import { LiveActivity } from "@/components/landing/live-activity";
import { LiveStats } from "@/components/landing/live-stats";
import { PersonaSwitch } from "@/components/landing/persona-switch";
import { PLATFORM_FEE_RATE } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { getConfig } from "@/lib/config";
import { ASSET, formatNaira, formatRusd, nairaToRusdUnits } from "@/lib/money";

/* ── Small building blocks ─────────────────────────────────────────────── */

function Eyebrow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "text-[12px] font-medium uppercase tracking-[0.22em] text-text-2",
        className,
      )}
    >
      {children}
    </p>
  );
}

/** Two-tone display heading: a muted lead-in line, then the point in ink. */
function Display({
  lead,
  point,
  as: Tag = "h2",
  id,
  className,
}: {
  lead: string;
  point: string;
  as?: "h1" | "h2";
  id?: string;
  className?: string;
}) {
  return (
    <Tag
      id={id}
      className={cn(
        "font-display font-normal tracking-[-0.045em] text-balance",
        className,
      )}
    >
      <span className="block bg-gradient-to-b from-[#8b919c] to-[#3d424c] bg-clip-text pb-[0.04em] text-transparent md:whitespace-nowrap dark:from-[#6b7280] dark:to-[#c3c8d1]">
        {lead}
      </span>
      <span className="block text-text md:whitespace-nowrap">{point}</span>
    </Tag>
  );
}

/** Soft cloud haze: blurred blobs over a cool base. Decorative only. */
function Clouds() {
  const blobs = [
    "left-[-10%] top-[-20%] h-[360px] w-[620px]",
    "right-[-12%] bottom-[-30%] h-[420px] w-[700px]",
  ];
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      {blobs.map((b) => (
        <div
          key={b}
          className={cn(
            "absolute rounded-full bg-cloud opacity-95 blur-[56px]",
            b,
          )}
        />
      ))}
    </div>
  );
}

const pill =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-[15px] font-medium transition-transform hover:-translate-y-px";
/** Primary action: Nervos green with black text (9.6:1). */
const brandPill = cn(
  pill,
  "bg-accent font-semibold text-on-accent shadow-[0_1px_2px_rgb(16_19_26/0.08),0_14px_30px_-14px_rgb(28_140_92/0.55)] hover:bg-accent-hover",
);

/* ── Content ───────────────────────────────────────────────────────────── */

const COMPARE = {
  columns: ["Bank transfer", "Escrow company", "Handover"],
  rows: [
    [
      "Who holds the money",
      [
        "The seller, from the second you send it",
        "A company's or bank's account in the middle",
        "A lock on Fiber Network. Nobody can take it without the buyer's code",
      ],
    ],
    [
      "When the seller is paid",
      [
        "Before you've seen the item",
        "When the company confirms delivery",
        "The moment the seller scans the buyer's code",
      ],
    ],
    [
      "If the deal falls through",
      [
        "You chase the seller. They may be gone",
        "A dispute process that can take days",
        "The money goes back on its own when the hold ends",
      ],
    ],
    [
      "Best for",
      [
        "People who already trust each other",
        "Large deals with paperwork",
        "Meetups and rider drop-offs with social sellers",
      ],
    ],
  ] as [string, string[]][],
};

const UNDER_THE_HOOD = [
  {
    title: "A secret made on the buyer's phone",
    code: "R = random 32 bytes",
    body: "Generated in the browser at checkout and kept as a QR code and a 13-group short code. It isn't sent anywhere.",
  },
  {
    title: "Only its fingerprint is sent",
    code: "H = sha256(R)",
    body: "The server asks the platform's Fiber node for a hold invoice on H. The node can accept a payment for H, but can't claim it without R.",
  },
  {
    title: "Paid, then held",
    code: "invoice → Received",
    body: "The payment crosses a Fiber channel and waits at the node. The order turns Locked and the item stays reserved.",
  },
  {
    title: "A scan settles, silence refunds",
    code: "settle(H, R) · cancel(H)",
    body: "At handover the server checks that sha256 of the scanned code equals H, then settles. If the hold ends first, a watcher cancels and the held payment returns to the buyer.",
  },
];

/* ── Page ──────────────────────────────────────────────────────────────── */

export default function Landing() {
  const config = getConfig();
  const simulated = config.ESCROW_MODE === "simulated";
  const holdHours = config.ORDER_HOLD_HOURS;
  const feePercent = `${+(PLATFORM_FEE_RATE * 100).toFixed(2)}%`;
  const exampleSale = 25_000;
  const pricing = [
    {
      who: "Buyers",
      price: "Free",
      body: "You pay the price on the listing. No sign-up, no card and no checkout fee from us.",
    },
    {
      who: "Sellers",
      price: feePercent,
      body: `Only when the buyer scans and the sale completes. On a ${formatNaira(exampleSale)} sale that's ${formatNaira(Math.round(exampleSale * PLATFORM_FEE_RATE))}.`,
    },
    {
      who: "Refunds",
      price: formatNaira(0),
      body: "If the handover doesn't happen, the buyer gets all of it back and nobody pays a fee.",
    },
  ];
  const priceNaira = 25_000;
  const product = {
    title: "Vintage Levi's denim jacket",
    image: "/images/products/denim-jacket.webp",
    naira: formatNaira(priceNaira),
    asset: formatRusd(
      nairaToRusdUnits(priceNaira, config.NAIRA_PER_RUSD, config.RUSD_DECIMALS),
      config.RUSD_DECIMALS,
    ),
    shop: "tola-thrift",
    seller: "Tola",
    sellerAvatar: "/images/sellers/tola-avatar.webp",
  };

  return (
    <main id="main">
      {/* ── Hero ── */}
      <div className="relative">
        <section className="relative isolate overflow-hidden bg-[#dde4ed] dark:bg-[#0b0e15]">
          {/* Soft light behind the headline */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] bg-[radial-gradient(ellipse_55%_50%_at_50%_28%,rgb(255_255_255/0.7),transparent_72%),linear-gradient(to_bottom,#e7eaef,#dde4ed_80%)] dark:bg-[radial-gradient(ellipse_60%_55%_at_50%_30%,rgb(60_198_138/0.08),transparent_70%),linear-gradient(to_bottom,#0d1017,#0b0e15)]"
          />
          <LandingNav />
          <div className="relative z-10 mx-auto flex max-w-[1040px] flex-col items-center px-5 pt-14 text-center sm:pt-[72px]">
            <Eyebrow className="text-[#3a3f4a] dark:text-[#c3c8d1]">
              The no-escrow social marketplace
            </Eyebrow>
            <Display
              as="h1"
              lead="Locked on Fiber."
              point="Released at Handover."
              className="mt-5 text-[clamp(42px,calc(var(--vw)*5.7),82px)] leading-[1]"
            />
            <p className="mt-5 max-w-[540px] text-[15px] leading-[24px] text-[#4a4f5a] sm:text-[16px] sm:leading-[26px] dark:text-[#b9bfca]">
              A social marketplace where the buyer&apos;s payment locks on Fiber
              Network and is released only at the physical handover. No escrow
              company holding your money.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/signup" className={brandPill}>
                Start Selling Safely
              </Link>
              <Suspense fallback={null}>
                <DemoCta className={cn(pill, "border border-text-3/30 text-text hover:bg-white/40 disabled:opacity-70 dark:hover:bg-white/5")}>
                  Try the demo shop
                </DemoCta>
              </Suspense>
            </div>
          </div>
          <HeroStage
            product={product}
            holdHours={holdHours}
            people={[
              "/images/sellers/tola-avatar.webp",
              "/images/sellers/kemi-avatar.webp",
              "/images/sellers/ada-avatar.webp",
            ]}
          />
        </section>
        <a
          href="#how"
          aria-label="Scroll to how it works"
          className="absolute bottom-0 left-1/2 z-20 grid size-[72px] -translate-x-1/2 translate-y-1/2 place-items-center rounded-full bg-[#111318] text-white shadow-[0_18px_40px_-12px_rgb(16_19_26/0.55)] ring-8 ring-bg transition-transform hover:translate-y-[calc(50%+2px)] sm:size-[84px] dark:bg-[#e9ecf2] dark:text-[#0a0c11]"
        >
          <ArrowDown size={22} aria-hidden />
        </a>
      </div>

      {/* ── How it works ── */}
      <section
        id="how"
        aria-labelledby="how-title"
        className="scroll-mt-4 bg-bg px-5 pb-24 pt-24 sm:px-8 sm:pt-28"
      >
        <div className="mx-auto max-w-[1180px]">
          <FlowTabs holdHours={holdHours}>
            <div>
              <Eyebrow>How it works</Eyebrow>
              <Display
                id="how-title"
                lead="Payment Locks on Fiber."
                point="Releases Only at Handover."
                className="mt-4 text-[clamp(34px,calc(var(--vw)*5),60px)] leading-[1]"
              />
            </div>
          </FlowTabs>
        </div>
      </section>

      {/* ── Features ── */}
      <section
        id="features"
        aria-labelledby="features-title"
        className="scroll-mt-4 bg-bg px-5 pb-24 sm:px-8 sm:pb-28"
      >
        <div className="mx-auto max-w-[1180px]">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <Eyebrow>Features</Eyebrow>
              <Display
                id="features-title"
                lead="Sell in the chat."
                point="Get paid at the door."
                className="mt-4 text-[clamp(34px,calc(var(--vw)*5),60px)] leading-[1]"
              />
            </div>
            <p className="max-w-[460px] text-[16px] leading-[26px] text-text-2 lg:justify-self-end lg:pb-2">
              Everything a seller in the DMs needs, from the first message to
              the money in your wallet. Buyers don&apos;t need an account, and
              you can open a shop in about a minute.
            </p>
          </div>
          <FeatureGrid holdHours={holdHours} />
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link href="/signup" className={brandPill}>
              Open your free shop
            </Link>
            <Suspense fallback={null}>
              <DemoCta className={cn(pill, "border border-text-3/30 text-text hover:bg-surface disabled:opacity-70")}>
                Try the demo shop
              </DemoCta>
            </Suspense>
          </div>
        </div>
      </section>

      {/* ── Why not just transfer ── */}
      <section
        id="why"
        aria-labelledby="why-title"
        className="scroll-mt-4 bg-band px-5 py-24 sm:px-8 sm:py-28"
      >
        <div className="mx-auto max-w-[1180px]">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <Eyebrow>Why not just transfer?</Eyebrow>
              <Display
                id="why-title"
                lead="Three ways to pay"
                point="a stranger on Instagram."
                className="mt-4 text-[clamp(34px,calc(var(--vw)*5),60px)] leading-[1]"
              />
            </div>
            <p className="max-w-[460px] text-[16px] leading-[26px] text-text-2 lg:justify-self-end lg:pb-2">
              Paying first and hoping is how most social-commerce scams work.
              Escrow services fix that by asking you to trust a company instead.
              Handover lets the payment itself wait for the handover.
            </p>
          </div>

          <div
            className="mt-12 overflow-x-auto pb-2"
            role="region"
            aria-label="Comparison table"
            tabIndex={0}
          >
            <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left">
              <caption className="sr-only">
                How a bank transfer, an escrow company and Handover compare
              </caption>
              <thead>
                <tr>
                  <td className="w-[19%]" />
                  {COMPARE.columns.map((c, i) => (
                    <th
                      key={c}
                      scope="col"
                      className={cn(
                        "px-6 pb-4 pt-6 align-bottom text-[17px] font-semibold tracking-[-0.01em]",
                        i === 2
                          ? "rounded-t-[22px] bg-ink text-on-ink"
                          : "text-text",
                      )}
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE.rows.map(([label, cells], r) => (
                  <tr key={label}>
                    <th
                      scope="row"
                      className="border-t border-text-3/20 py-5 pr-4 align-top text-caption font-medium uppercase tracking-[0.14em] text-text-2"
                    >
                      {label}
                    </th>
                    {cells.map((c, i) => (
                      <td
                        key={i}
                        className={cn(
                          "px-6 py-5 align-top text-body",
                          i === 2
                            ? cn(
                                "border-t border-white/10 bg-ink font-medium text-on-ink",
                                r === COMPARE.rows.length - 1 &&
                                  "rounded-b-[22px] pb-7",
                              )
                            : "border-t border-text-3/20 text-text-2",
                        )}
                      >
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-6 max-w-[720px] text-small text-text-2">
            To be precise: while it&apos;s locked, the payment waits at
            Handover&apos;s Fiber node, which can&apos;t release it without the
            buyer&apos;s code. After release, this version keeps sellers&apos;
            earnings in a hosted wallet until they cash out. See{" "}
            <Link
              href="#honest"
              className="font-medium text-text underline-offset-4 hover:underline"
            >
              real vs. simulated
            </Link>
            .
          </p>
        </div>
      </section>

      {/* ── Who it's for ── */}
      <section
        id="who"
        aria-labelledby="who-title"
        className="scroll-mt-4 px-5 py-24 sm:px-8 sm:py-28"
      >
        <div className="mx-auto max-w-[1180px]">
          <PersonaSwitch>
            <div>
              <Eyebrow>Who it&apos;s for</Eyebrow>
              <Display
                id="who-title"
                lead="Built for people who"
                point="sell in the DMs."
                className="mt-4 text-[clamp(34px,calc(var(--vw)*5),60px)] leading-[1]"
              />
            </div>
          </PersonaSwitch>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section
        id="pricing"
        aria-labelledby="pricing-title"
        className="scroll-mt-4 bg-band px-5 py-24 sm:px-8 sm:py-28"
      >
        <div className="mx-auto max-w-[1180px]">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <Eyebrow>Pricing</Eyebrow>
              <Display
                id="pricing-title"
                lead="No monthly fee."
                point={`${feePercent} when you get paid.`}
                className="mt-4 text-[clamp(34px,calc(var(--vw)*5),60px)] leading-[1]"
              />
            </div>
            <p className="max-w-[460px] text-[16px] leading-[26px] text-text-2 lg:justify-self-end lg:pb-2">
              Opening a shop, listing products and sharing links is free. We
              only earn when a sale actually happens, so we only win when you do.
            </p>
          </div>
          <ul className="mt-14 grid gap-4 md:grid-cols-3">
            {pricing.map((p) => (
              <li
                key={p.who}
                className="flex flex-col gap-3 rounded-[24px] border border-border bg-surface p-7"
              >
                <p className="text-small font-medium text-text-2">{p.who}</p>
                <p className="num font-display text-[44px] leading-none tracking-[-0.03em] text-text">
                  {p.price}
                </p>
                <p className="text-body text-text-2">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Under the hood ── */}
      <section
        id="under-the-hood"
        aria-labelledby="hood-title"
        className="scroll-mt-4 bg-[#0B0E15] px-5 py-24 text-white sm:px-8 sm:py-28 dark:bg-[#05070b]"
      >
        <div className="mx-auto max-w-[1180px]">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <Eyebrow className="text-white/60">Under the hood</Eyebrow>
              <h2
                id="hood-title"
                className="mt-4 font-display text-[clamp(34px,calc(var(--vw)*5),60px)] font-normal leading-[1] tracking-[-0.045em] text-balance"
              >
                <span className="block text-white/60">
                  The lock isn&apos;t a promise.
                </span>
                <span className="block">It&apos;s how the payment works.</span>
              </h2>
            </div>
            <p className="max-w-[460px] text-[16px] leading-[26px] text-white/65 lg:justify-self-end lg:pb-2">
              Every payment moves as {ASSET} over Fiber Network, a
              payment-channel network on Nervos CKB, using hold invoices. No
              card processors, no bank rails, no other chains in the money path.
            </p>
          </div>
          <ol className="mt-14 grid gap-px overflow-hidden rounded-[24px] bg-white/10 md:grid-cols-2 lg:grid-cols-4">
            {UNDER_THE_HOOD.map((s, i) => (
              <li
                key={s.title}
                className="flex flex-col gap-4 bg-[#0B0E15] p-7 dark:bg-[#05070b]"
              >
                <span className="num text-caption text-white/60">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <code className="mono w-fit rounded-[10px] border border-white/10 bg-white/[0.06] px-3 py-1.5 text-small text-[#3CC68A]">
                  {s.code}
                </code>
                <h3 className="text-[18px] font-semibold tracking-[-0.015em]">
                  {s.title}
                </h3>
                <p className="text-body text-white/65">{s.body}</p>
              </li>
            ))}
          </ol>
          <Suspense fallback={null}>
            <LiveStats />
            <LiveActivity />
          </Suspense>
        </div>
      </section>

      {/* ── Real vs. simulated ── */}
      <section
        id="honest"
        aria-labelledby="honest-title"
        className="scroll-mt-4 px-5 py-24 sm:px-8 sm:py-28"
      >
        <div className="mx-auto grid max-w-[1180px] gap-12 lg:grid-cols-[0.9fr_1.4fr]">
          <div className="flex flex-col gap-5">
            <Eyebrow>Real vs. simulated</Eyebrow>
            <Display
              id="honest-title"
              lead="What works today,"
              point="and what doesn't yet."
              className="text-[clamp(32px,calc(var(--vw)*4.2),52px)] leading-[1.02]"
            />
            <p className="text-[16px] leading-[26px] text-text-2">
              Handover is a testnet MVP. Here is exactly which parts are real,
              which are stand-ins, and what comes next.
            </p>
            <p className="inline-flex w-fit items-center gap-2.5 rounded-full border border-border bg-surface px-4 py-2 text-small text-text">
              <span
                className={cn(
                  "size-2 rounded-full",
                  simulated ? "bg-warning" : "bg-success",
                )}
                aria-hidden
              />
              This server:{" "}
              {simulated
                ? "preview mode, payments simulated"
                : `Fiber testnet, paid in test ${ASSET}`}
            </p>
          </div>
          <HonestyTabs simulated={simulated} asset={ASSET} />
        </div>
      </section>

      {/* ── Closing call to action ── */}
      <section
        aria-labelledby="cta-title"
        className="px-3 pb-3 sm:px-4 sm:pb-4"
      >
        <div className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-b from-[#dde1e9] to-[#eceff4] px-5 py-24 text-center sm:py-32 dark:from-[#0d1017] dark:to-[#0a0d13]">
          <Clouds />
          <Eyebrow>Start selling</Eyebrow>
          <Display
            id="cta-title"
            lead="Your next sale,"
            point="paid at the handover."
            className="mx-auto mt-5 max-w-[900px] text-[clamp(38px,calc(var(--vw)*6.4),80px)] leading-[0.98]"
          />
          <p className="mx-auto mt-6 max-w-[480px] text-[16px] leading-[26px] text-text-2">
            Set up your shop in about a minute and share the link wherever your
            buyers already are.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup" className={brandPill}>
              Create your shop link
              <ArrowRight size={16} aria-hidden />
            </Link>
            <Link
              href="/discover"
              className={cn(
                pill,
                "border border-text-3/30 text-text hover:bg-surface/50",
              )}
            >
              Browse shops
            </Link>
            <Suspense fallback={null}>
              <DemoCta className={cn(pill, "text-text underline-offset-4 hover:underline disabled:opacity-70")}>
                Try the demo shop
              </DemoCta>
            </Suspense>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="px-5 pb-10 pt-14 sm:px-8">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-10 md:flex-row md:justify-between">
          <div className="flex max-w-[340px] flex-col gap-3">
            <Logo />
            <p className="text-small text-text-2">
              Payments that wait for the handover. Built on Fiber Network.
            </p>
          </div>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-14 gap-y-3 text-small sm:grid-cols-3"
          >
            <div className="flex flex-col gap-3">
              <p className="text-caption font-medium uppercase tracking-[0.16em] text-text-3">
                Product
              </p>
              <Link href="#how" className="text-text-2 hover:text-text">
                How it works
              </Link>
              <Link href="#features" className="text-text-2 hover:text-text">
                Features
              </Link>
              <Link href="#who" className="text-text-2 hover:text-text">
                Who it&apos;s for
              </Link>
              <Link href="#pricing" className="text-text-2 hover:text-text">
                Pricing
              </Link>
              <Link href="/proof" className="text-text-2 hover:text-text">
                Live payments
              </Link>
              <Link href="/discover" className="text-text-2 hover:text-text">
                Browse shops
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              <p className="text-caption font-medium uppercase tracking-[0.16em] text-text-3">
                Technology
              </p>
              <Link
                href="#under-the-hood"
                className="text-text-2 hover:text-text"
              >
                Under the hood
              </Link>
              <Link href="#honest" className="text-text-2 hover:text-text">
                Real vs. simulated
              </Link>
              <a
                href="https://github.com/LORDS-001/handover"
                className="inline-flex items-center gap-1 text-text-2 hover:text-text"
              >
                Source code
                <ArrowUpRight size={13} aria-hidden />
              </a>
            </div>
            <div className="flex flex-col gap-3">
              <p className="text-caption font-medium uppercase tracking-[0.16em] text-text-3">
                Sellers
              </p>
              <Link href="/signup" className="text-text-2 hover:text-text">
                Start selling
              </Link>
              <Link href="/login" className="text-text-2 hover:text-text">
                Log in
              </Link>
            </div>
          </nav>
        </div>
        <div className="mx-auto mt-12 flex max-w-[1180px] flex-col gap-2 border-t border-border pt-6 text-caption text-text-3 sm:flex-row sm:justify-between">
          <p>Testnet MVP. Payments use test {ASSET} with no cash value.</p>
          <p>Photos from Unsplash.</p>
        </div>
      </footer>
    </main>
  );
}
