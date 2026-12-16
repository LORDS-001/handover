import { CheckCircle2, Lock, Package, RotateCcw, ScanLine, Search, Store, Trophy } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { ParcelArt, ShareArt } from "@/components/dashboard/art";
import { NextHandoverCard } from "@/components/dashboard/order-cards";
import { OrdersTable } from "@/components/dashboard/orders-table";
import { TopBar } from "@/components/dashboard/page-header";
import { SalesChart } from "@/components/dashboard/sales-chart";
import { TopProducts } from "@/components/dashboard/top-products";
import { StatCard, StatCardSkeleton } from "@/components/ui/cards";
import { formatNaira } from "@/lib/money";
import {
  attentionCounts,
  moneySummary,
  recentOrders,
  salesSeries,
  stats,
  topProducts,
} from "@/server/dashboard";
import { sellerOrders } from "@/server/queries";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Overview" };

const LAGOS_HOUR = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", hour12: false });

const load = sellerContext;

function greetingFor(now: number) {
  const h = Number(LAGOS_HOUR.format(now));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/* ── Top bar ─────────────────────────────────────────────────────────── */

async function Greeting() {
  const { db, seller, now } = await load();
  if (!seller) {
    return (
      <div>
        <h1 className="text-h1 font-bold">Welcome to Handover</h1>
        <p className="text-body text-text-2">No shop yet. Sign up, or run npm run seed:demo for demo data.</p>
      </div>
    );
  }
  const { awaitingHandover, awaitingPayment } = attentionCounts(db, seller.id);
  // The owner's own name from sign-up; the shop name ("Ade's Gadgets") reads wrong as a greeting.
  const owner = db.prepare("SELECT owner_name FROM sellers WHERE id = ?").get(seller.id) as { owner_name: string | null } | undefined;
  const first = owner?.owner_name?.trim().split(/\s+/)[0];
  const summary =
    awaitingHandover > 0
      ? `${awaitingHandover} ${awaitingHandover === 1 ? "order is" : "orders are"} locked and ready for handover.`
      : awaitingPayment > 0
        ? `${awaitingPayment} ${awaitingPayment === 1 ? "buyer is" : "buyers are"} paying right now.`
        : "Here's what's happening with your shop today.";
  const hello = `${greetingFor(now)}${first ? `, ${first}` : ""}`;
  return (
    <>
      {/* Phones: shop badge, a small greeting over the shop name (only one h1 is ever displayed). */}
      <div className="flex min-w-0 items-center gap-3 md:hidden">
        <Link
          href="/dashboard/shop"
          aria-label="Your shop page"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-text shadow-1 dark:border dark:border-border"
        >
          <Store size={19} strokeWidth={1.9} aria-hidden />
        </Link>
        <div className="min-w-0">
          <p className="truncate text-caption text-text-2">{hello}</p>
          <h1 className="app-title-sm truncate font-semibold">{seller.display_name}</h1>
        </div>
      </div>
      <div className="hidden min-w-0 md:block">
        <h1 className="truncate text-h1 font-bold">{hello}</h1>
        <p className="text-body text-text-2">{summary}</p>
      </div>
    </>
  );
}

/* ── Phones: money card and quick actions ──────────────────────────────── */

/**
 * The first thing a seller sees on their phone: the money waiting at handovers, and what has
 * already reached them. Wider screens show the same figures in the chart and stat cards.
 */
async function MoneyCard() {
  const { db, seller, now } = await load();
  if (!seller) return null;
  const m = moneySummary(db, seller.id, now);
  return (
    <section aria-label="Your money" className="overflow-hidden rounded-[26px] bg-night text-white shadow-3 dark:ring-1 dark:ring-white/10">
      <Link href="/dashboard/orders?status=locked" className="block px-5 pb-4 pt-5 active:opacity-90">
        <p className="flex items-center gap-2 text-small opacity-75">
          <Lock size={15} strokeWidth={2} aria-hidden />
          Locked at handovers
        </p>
        <p className="num mt-1.5 text-[38px] font-bold leading-[44px] tracking-[-0.03em]">{formatNaira(m.locked)}</p>
        <p className="mt-1 flex items-center gap-2 text-small">
          <span className={m.waiting ? "size-2 rounded-full bg-accent" : "size-2 rounded-full bg-current opacity-40"} aria-hidden />
          <span className="opacity-80">
            {m.waiting
              ? `${m.waiting} ${m.waiting === 1 ? "buyer is" : "buyers are"} waiting for you to scan`
              : "Nothing waiting. Share a link to make a sale."}
          </span>
        </p>
      </Link>
      <Link href="/dashboard/wallet" className="grid grid-cols-2 border-t border-night-line active:opacity-90">
        <span className="flex flex-col gap-0.5 px-5 py-3.5">
          <span className="text-caption opacity-65">Released, last 30 days</span>
          <span className="num text-[17px] font-semibold">{formatNaira(m.released30)}</span>
        </span>
        <span className="flex flex-col gap-0.5 border-l border-night-line px-5 py-3.5">
          <span className="text-caption opacity-65">Released, all time</span>
          <span className="num text-[17px] font-semibold">{formatNaira(m.releasedAll)}</span>
        </span>
      </Link>
    </section>
  );
}

/** Search orders, with the scanner one tap away (the thing a seller does at every handover). */
function SearchRow() {
  return (
    <div className="flex items-center gap-2.5">
      <Form action="/dashboard/orders" role="search" className="relative min-w-0 flex-1">
        <label htmlFor="home-search" className="sr-only">
          Search orders
        </label>
        <Search size={18} strokeWidth={1.9} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-3" />
        <input
          id="home-search"
          name="q"
          type="search"
          enterKeyHint="search"
          placeholder="Search orders"
          className="h-[52px] w-full rounded-full bg-surface pl-11 pr-4 text-[15px] text-text shadow-1 outline-none placeholder:text-text-3 focus:ring-2 focus:ring-accent/50 dark:border dark:border-border"
        />
      </Form>
      <Link
        href="/dashboard/scan"
        aria-label="Scan a buyer's code"
        className="grid size-[52px] shrink-0 place-items-center rounded-full bg-night text-white shadow-2 transition-transform active:scale-95 dark:ring-1 dark:ring-white/10"
      >
        <ScanLine size={21} strokeWidth={2} aria-hidden />
      </Link>
    </div>
  );
}

function ActionTiles() {
  const tile =
    "relative block h-[124px] overflow-hidden rounded-[22px] bg-surface p-4 shadow-1 transition-transform active:scale-[0.98] dark:border dark:border-border";
  return (
    <nav aria-label="Quick actions" className="grid grid-cols-2 gap-3">
      <Link href="/dashboard/quick" className={tile}>
        <span className="relative z-10 block text-[15px] font-semibold leading-5">
          Quick
          <br />
          sale
        </span>
        <span className="relative z-10 mt-1 block text-caption text-text-2">Any price</span>
        <ParcelArt tag uid="tile-quick" className="absolute -bottom-4 -right-3 w-[108px]" />
      </Link>
      <Link href="/dashboard/share" className={tile}>
        <span className="relative z-10 block text-[15px] font-semibold leading-5">
          Share
          <br />a link
        </span>
        <span className="relative z-10 mt-1 block text-caption text-text-2">To your chats</span>
        <ShareArt uid="tile-share" className="absolute -bottom-3 -right-4 w-[112px]" />
      </Link>
    </nav>
  );
}

function SectionHead({ title, href, link = "See all" }: { title: string; href: string; link?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="text-[17px] font-semibold md:text-h2 md:font-bold">{title}</h2>
      <Link href={href} className="text-small font-medium text-text-2 hover:text-text">
        {link}
      </Link>
    </div>
  );
}

/** The locked order closest to its deadline; with none locked, the latest order. */
async function NextHandover() {
  const { db, seller, now } = await load();
  if (!seller) return null;
  const orders = sellerOrders(db, seller.id);
  const locked = orders.filter((o) => o.state === "locked" && o.expiresAt && o.expiresAt > now).sort((a, b) => a.expiresAt! - b.expiresAt!);
  const order = locked[0] ?? orders[0];
  if (!order) return null;
  const next = Boolean(locked[0]);
  return (
    <section aria-label={next ? "Next handover" : "Latest order"} className="flex flex-col gap-3">
      <SectionHead title={next ? "Next handover" : "Latest order"} href={next ? "/dashboard/orders?status=locked" : "/dashboard/orders"} />
      <NextHandoverCard order={order} now={now} />
    </section>
  );
}

/* ── Sections ────────────────────────────────────────────────────────── */

const fmtCount = (n: number) => n.toLocaleString("en-NG");

async function Stats() {
  const { db, seller, now } = await load();
  if (!seller) return null;
  const s = stats(db, seller.id, now);
  return (
    <>
      <StatCard icon={Package} label="Active listings" value={fmtCount(s.activeListings)} />
      <StatCard icon={CheckCircle2} label="Completed orders" value={fmtCount(s.completed.value)} delta={s.completed.delta} hint="Last 30 days" />
      {/* Fewer refunds is good: a rise shows red. */}
      <StatCard
        icon={RotateCcw}
        label="Refunded orders"
        value={fmtCount(s.refunded.value)}
        delta={s.refunded.delta}
        goodWhen="down"
        hint="Last 30 days"
      />
      <StatCard icon={Trophy} label="Top product sales" value={fmtCount(s.topProductSales.value)} delta={s.topProductSales.delta} hint="Units, last 30 days" />
    </>
  );
}

async function Sales() {
  const { db, seller, now } = await load();
  if (!seller) return null;
  return <SalesChart series={salesSeries(db, seller.id, now)} />;
}

async function LastOrders() {
  const { db, seller } = await load();
  if (!seller) return null;
  return <OrdersTable compact title="Recent orders" orders={recentOrders(db, seller.id)} />;
}

async function Highlights() {
  const { db, seller, now } = await load();
  if (!seller) return null;
  return <TopProducts products={topProducts(db, seller.id, now)} />;
}

/* ── Skeletons (design.md §9: shimmer, not spinners) ─────────────────── */

const PanelSkeleton = ({ className }: { className: string }) => (
  <div className={`rounded-card bg-surface p-6 shadow-1 dark:border dark:border-border ${className}`} aria-hidden>
    <span className="skeleton block h-5 w-40 rounded-full" />
    <span className="skeleton mt-6 block h-[calc(100%-3rem)] rounded-stat" />
  </div>
);

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <TopBar>
        <Suspense
          fallback={
            <div className="flex flex-col gap-2" aria-hidden>
              <span className="skeleton h-7 w-64 rounded-full" />
              <span className="skeleton h-4 w-80 max-w-full rounded-full" />
            </div>
          }
        >
          <Greeting />
        </Suspense>
      </TopBar>

      {/* Phones only: search and scan, the money, two big actions and the next handover lead. */}
      <div className="flex flex-col gap-5 md:hidden">
        <SearchRow />
        <Suspense fallback={<span className="skeleton block h-[178px] rounded-[26px]" aria-hidden />}>
          <MoneyCard />
        </Suspense>
        <ActionTiles />
        <Suspense fallback={<span className="skeleton block h-[196px] rounded-[24px]" aria-hidden />}>
          <NextHandover />
        </Suspense>
      </div>

      {/* Phones: a 2-up grid of tiles, after the recent orders; wider screens: a row. */}
      <section aria-label="Shop stats" className="grid grid-cols-2 gap-3 max-md:order-2 md:gap-4 xl:grid-cols-4">
        <Suspense
          fallback={
            <>
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
            </>
          }
        >
          <Stats />
        </Suspense>
      </section>

      <div className="max-md:order-2">
        <Suspense fallback={<PanelSkeleton className="h-[380px]" />}>
          <Sales />
        </Suspense>
      </div>

      {/* Phones: the columns dissolve so recent orders come before the stats. */}
      <div className="flex flex-col gap-6 max-md:contents xl:grid xl:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 max-md:order-1">
          <Suspense fallback={<PanelSkeleton className="h-[420px]" />}>
            <LastOrders />
          </Suspense>
        </div>
        <div className="flex min-w-0 flex-col gap-6 max-md:order-3">
          <div className="hidden md:block">
            <Suspense fallback={<PanelSkeleton className="h-[230px]" />}>
              <NextHandover />
            </Suspense>
          </div>
          <Suspense fallback={<PanelSkeleton className="h-[420px]" />}>
            <Highlights />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
