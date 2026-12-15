import { CheckCircle2, Package, RotateCcw, Trophy } from "lucide-react";
import { Suspense } from "react";
import { OrdersTable } from "@/components/dashboard/orders-table";
import { TopBar } from "@/components/dashboard/page-header";
import { SalesChart } from "@/components/dashboard/sales-chart";
import { TopProducts } from "@/components/dashboard/top-products";
import { StatCard, StatCardSkeleton } from "@/components/ui/cards";
import {
  attentionCounts,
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
      <p className="text-body text-text-2">{summary}</p>
    </div>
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

      {/* Phones: stat cards scroll horizontally (design.md §12). */}
      <section
        aria-label="Shop stats"
        tabIndex={0}
        className="relative -mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-4"
      >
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
