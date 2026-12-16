"use client";

import { Ban, CheckCircle2, Clock, Download, Inbox, ListFilter, Lock, RotateCcw, Search, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SourceChip, StatusChip, type Source } from "@/components/ui/chips";
import { downloadText } from "@/lib/buyer-codes";
import { cn } from "@/lib/cn";
import { formatNaira } from "@/lib/money";
import { STATE_LABEL, type OrderState } from "@/lib/orders/state";

export interface OrderListItem {
  id: string;
  item: string;
  createdAt: number;
  amountNaira: number;
  source: Source;
  state: OrderState;
}

const DATE = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" });
const SHORT_DATE = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short" });
/** Phone list: one glanceable icon per state, so a row reads before its words do. */
const STATE_ICON: Record<OrderState, { icon: LucideIcon; tone: string }> = {
  created: { icon: Clock, tone: "bg-surface-2 text-text-2" },
  awaiting_payment: { icon: Clock, tone: "bg-warning-soft text-warning" },
  locked: { icon: Lock, tone: "bg-accent-soft text-accent-ink" },
  completed: { icon: CheckCircle2, tone: "bg-success-soft text-success" },
  expired_refunded: { icon: RotateCcw, tone: "bg-surface-2 text-text-2" },
  cancelled: { icon: Ban, tone: "bg-surface-2 text-text-3" },
};
const STATE_TEXT_TONE: Partial<Record<OrderState, string>> = { locked: "text-accent-ink", completed: "text-success", awaiting_payment: "text-warning" };

const FILTERS: (OrderState | "all")[] = ["all", "locked", "awaiting_payment", "completed", "expired_refunded", "cancelled"];

function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={label}
      className="size-[18px] cursor-pointer appearance-none rounded-[6px] border border-border bg-surface transition-colors checked:border-accent-ink checked:bg-accent checked:bg-[url('data:image/svg+xml;utf8,<svg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2016%2016%22%20fill=%22none%22%20stroke=%22black%22%20stroke-width=%222.5%22%20stroke-linecap=%22round%22%20stroke-linejoin=%22round%22><path%20d=%22M3.5%208.5l3%203%206-7%22/></svg>')] bg-center bg-no-repeat"
    />
  );
}

/** design.md §6 Data table: search + filter toolbar, 56px rows, stacked cards below 768px. */
export function OrdersTable({
  orders,
  title = "Last orders",
  viewAll = true,
  counts,
  initialFilter = "all",
  initialQuery = "",
  compact = false,
}: {
  orders: OrderListItem[];
  title?: string;
  viewAll?: boolean;
  /** When given, the status filter is always shown with a count per state. */
  counts?: Partial<Record<OrderState | "all", number>>;
  initialFilter?: OrderState | "all";
  /** From the overview's search box (?q=). */
  initialQuery?: string;
  /** Overview card: no selection or source columns, so item names have room. */
  compact?: boolean;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<OrderState | "all">(initialFilter);
  const [showFilters, setShowFilters] = useState(Boolean(counts));
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter(
      (o) =>
        (filter === "all" || o.state === filter) &&
        (!q || o.id.toLowerCase().includes(q) || o.item.toLowerCase().includes(q)),
    );
  }, [orders, query, filter]);

  const allSelected = visible.length > 0 && visible.every((o) => selected.has(o.id));
  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const exportCsv = () => {
    const rows = orders.filter((o) => selected.has(o.id));
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [
      ["Order ID", "Item", "Date", "Amount (NGN)", "Source", "Status"].join(","),
      ...rows.map((o) => [o.id, o.item, new Date(o.createdAt).toISOString(), o.amountNaira, o.source, STATE_LABEL[o.state]].map(esc).join(",")),
    ].join("\n");
    downloadText(`handover-orders-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(visible.map((o) => o.id)));

  return (
    <section
      aria-labelledby="last-orders"
      // Phones: no panel around it; the list itself is the white surface. Wider screens: a card.
      className="flex min-w-0 flex-col md:rounded-card md:bg-surface md:p-6 md:shadow-1 md:dark:border md:dark:border-border"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 items-baseline justify-between gap-3 md:flex-none md:justify-start">
          <h2 id="last-orders" className="text-[17px] font-semibold md:text-h2 md:font-bold">
            {title}
          </h2>
          {viewAll && (
            <Link
              href="/dashboard/orders"
              className="text-small font-medium text-text-2 hover:text-text md:text-accent-ink md:hover:text-accent-ink md:hover:underline md:underline-offset-4"
            >
              <span className="md:hidden">See all</span>
              <span className="hidden md:inline">View all</span>
            </Link>
          )}
        </div>
        <div className={cn("items-center gap-2", compact ? "hidden md:flex" : "flex")}>
          <label className="relative">
            <span className="sr-only">Search orders</span>
            <Search size={16} strokeWidth={1.75} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-3" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="h-10 w-40 rounded-control border border-border bg-surface-2 pl-9 pr-3 text-small text-text outline-none placeholder:text-text-3 focus:border-accent-ink focus:ring-2 focus:ring-accent/40 sm:w-48"
            />
          </label>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            aria-expanded={showFilters}
            aria-controls="order-filters"
            aria-label="Filter by status"
            className={cn(
              "grid size-10 place-items-center rounded-full border border-border transition-colors",
              showFilters || filter !== "all" ? "bg-ink text-on-ink" : "bg-surface text-text-2 hover:text-text",
            )}
          >
            <ListFilter size={18} strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      </header>

      {showFilters && (
        <div
          id="order-filters"
          role="radiogroup"
          aria-label="Status"
          className="-mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0"
        >
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "h-8 shrink-0 rounded-full border px-3 text-caption font-medium transition-colors",
                filter === f ? "border-transparent bg-ink text-on-ink" : "border-border bg-surface text-text-2 hover:text-text md:bg-transparent",
              )}
            >
              {f === "all" ? "All" : STATE_LABEL[f]}
              {counts && <span className="num ml-1.5">{counts[f] ?? 0}</span>}
            </button>
          ))}
        </div>
      )}

      {!compact && selected.size > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-stat bg-accent-soft px-4 py-2.5 text-small" role="status">
          <span className="font-medium text-text">
            <span className="num">{selected.size}</span> selected
          </span>
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 font-medium text-accent-ink hover:underline">
            <Download size={15} aria-hidden />
            Export CSV
          </button>
          <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-text-2 hover:text-text">
            Clear
          </button>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
          <Inbox size={28} strokeWidth={1.5} className="text-text-3" aria-hidden />
          <p className="text-body font-medium">{orders.length ? "No orders match" : "No orders yet"}</p>
          <p className="text-small text-text-2">
            {orders.length ? "Try a different search or filter." : "Share a product link and orders will show up here."}
          </p>
          {!orders.length && (
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Link
                href="/dashboard/products/new"
                className="inline-flex h-10 items-center rounded-control bg-accent px-4 text-small font-medium text-on-accent hover:bg-accent-hover"
              >
                Add a product
              </Link>
              <Link
                href="/dashboard/quick"
                className="inline-flex h-10 items-center rounded-control border border-border px-4 text-small font-medium text-text-2 hover:bg-surface-2 hover:text-text"
              >
                Quick sale link
              </Link>
              <Link
                href="/dashboard/share"
                className="inline-flex h-10 items-center rounded-control border border-border px-4 text-small font-medium text-text-2 hover:bg-surface-2 hover:text-text"
              >
                Get share links
              </Link>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* ≥768px: table */}
          <div className="relative mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[600px] table-fixed text-small [&_td]:px-2.5 [&_th]:px-2.5">
              <colgroup>
                {!compact && <col className="w-10" />}
                <col className="w-[106px]" />
                <col />
                <col className="w-[68px]" />
                <col className="w-[88px]" />
                {!compact && <col className="w-[60px] 2xl:w-[132px]" />}
                <col className="w-[172px]" />
              </colgroup>
              <thead>
                <tr className="text-left text-caption text-text-3">
                  {!compact && (
                  <th scope="col" className="pb-3 font-medium">
                    <Checkbox checked={allSelected} onChange={toggleAll} label="Select all orders" />
                  </th>
                  )}
                  <th scope="col" className="pb-3 font-medium">Order ID</th>
                  <th scope="col" className="pb-3 font-medium">Item</th>
                  <th scope="col" className="pb-3 font-medium">Date</th>
                  <th scope="col" className="pb-3 text-right font-medium">Price</th>
                  {!compact && <th scope="col" className="pb-3 font-medium">Source</th>}
                  <th scope="col" className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((o) => (
                  <tr
                    key={o.id}
                    className={cn(
                      "h-14 border-t border-border transition-colors duration-[120ms] hover:bg-surface-2",
                      selected.has(o.id) && "bg-surface-2",
                    )}
                  >
                    {!compact && (
                    <td>
                      <Checkbox checked={selected.has(o.id)} onChange={() => toggle(o.id)} label={`Select ${o.id}`} />
                    </td>
                    )}
                    <td className="mono num whitespace-nowrap text-caption text-text-2">{o.id}</td>
                    <td className="truncate font-medium" title={o.item}>
                      <Link href={`/dashboard/orders/${o.id}`} className="hover:text-accent-ink hover:underline underline-offset-4">
                        {o.item}
                      </Link>
                    </td>
                    <td className="num whitespace-nowrap text-text-2">
                      <time dateTime={new Date(o.createdAt).toISOString()} title={DATE.format(o.createdAt)}>
                        {SHORT_DATE.format(o.createdAt)}
                      </time>
                    </td>
                    <td className="num whitespace-nowrap text-right font-medium">{formatNaira(o.amountNaira)}</td>
                    {!compact && <td><SourceChip source={o.source} compact /></td>}
                    <td><StatusChip state={o.state} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* <768px: one card per order: status icon, item, ID and date, amount and status. */}
          <ul className="mt-3 flex flex-col gap-2.5 md:hidden">
            {visible.map((o) => {
              const { icon: Icon, tone } = STATE_ICON[o.state];
              return (
                <li key={o.id}>
                  <Link
                    href={`/dashboard/orders/${o.id}`}
                    className="flex items-center gap-3 rounded-[20px] bg-surface p-3.5 shadow-1 transition-transform active:scale-[0.99] dark:border dark:border-border"
                  >
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", tone)}>
                      <Icon size={19} strokeWidth={2} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold leading-5">{o.item}</span>
                      <span className="mt-1 flex items-center gap-1.5 text-caption text-text-2">
                        <span className="mono">{o.id}</span>
                        <span aria-hidden className="text-text-3">•</span>
                        <time className="num" dateTime={new Date(o.createdAt).toISOString()}>
                          {SHORT_DATE.format(o.createdAt)}
                        </time>
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <span className="num text-[15px] font-semibold leading-5">{formatNaira(o.amountNaira)}</span>
                      <span className={cn("rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold", STATE_TEXT_TONE[o.state] ?? "text-text-2")}>
                        {STATE_LABEL[o.state]}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
