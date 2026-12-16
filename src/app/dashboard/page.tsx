import { CheckCircle2, Lock, Package, Plus, RotateCcw, Share2, Trophy, Wallet, Zap, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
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
  return (
    <div className="min-w-0">
      <h1 className="truncate text-h1 font-bold">
        {greetingFor(now)}
        {first ? `, ${first}` : ""}
      </h1>
      {/* Phones show this in the money card instead. */}
      <p className="hidden text-body text-text-2 md:block">{summary}</p>
    </div>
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
    <section aria-label="Your money" className="overflow-hidden rounded-[26px] bg-ink text-on-ink shadow-3 dark:border dark:border-border dark:bg-surface-2 dark:text-text">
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
      <Link href="/dashboard/wallet" className="grid grid-cols-2 border-t border-white/10 active:opacity-90 dark:border-border">
        <span className="flex flex-col gap-0.5 px-5 py-3.5">
          <span className="text-caption opacity-65">Released, last 30 days</span>
          <span className="num text-[17px] font-semibold">{formatNaira(m.released30)}</span>
        </span>
        <span className="flex flex-col gap-0.5 border-l border-white/10 px-5 py-3.5 dark:border-border">
          <span className="text-caption opacity-65">Released, all time</span>
          <span className="num text-[17px] font-semibold">{formatNaira(m.releasedAll)}</span>
        </span>
      </Link>
    </section>
  );
}

const ACTIONS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard/quick", label: "Quick sale", icon: Zap },
  { href: "/dashboard/share", label: "Share", icon: Share2 },
  { href: "/dashboard/products/new", label: "Add product", icon: Plus },
  { href: "/dashboard/wallet", label: "Wallet", icon: Wallet },
];

function QuickActions() {
  return (
    <nav aria-label="Quick actions" className="grid grid-cols-4 gap-2">
      {ACTIONS.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className="flex flex-col items-center gap-1.5 text-center text-caption font-medium text-text transition-transform active:scale-95">
          <span className="grid size-14 place-items-center rounded-[20px] bg-surface text-accent-ink shadow-1 dark:border dark:border-border">
            <Icon size={22} strokeWidth={1.9} aria-hidden />
          </span>
          {label}
        </Link>
      ))}
    </nav>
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
  return <OrdersTable compact orders={recentOrders(db, seller.id)} />;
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

      {/* Phones only: the money card and quick actions lead, like a banking app. */}
      <div className="flex flex-col gap-5 md:hidden">
        <Suspense fallback={<span className="skeleton block h-[178px] rounded-[26px]" aria-hidden />}>
          <MoneyCard />
        </Suspense>
        <QuickActions />
      </div>

      {/* Phones: a 2-up grid of tiles; wider screens: a row. */}
      <section aria-label="Shop stats" className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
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

      <Suspense fallback={<PanelSkeleton className="h-[380px]" />}>
        <Sales />
      </Suspense>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <Suspense fallback={<PanelSkeleton className="h-[420px]" />}>
          <LastOrders />
        </Suspense>
        <Suspense fallback={<PanelSkeleton className="h-[420px]" />}>
          <Highlights />
        </Suspense>
      </div>
    </div>
  );
}
