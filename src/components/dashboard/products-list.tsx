"use client";

import { Eye, Link2, Lock, PackageOpen, Pencil, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Chip } from "@/components/ui/chips";
import { ProductImage } from "@/components/ui/product-image";
import { useToast } from "@/components/ui/toast";
import { categoryLabel } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { formatNaira } from "@/lib/money";

export interface ProductListRow {
  id: string;
  title: string;
  priceNaira: number;
  stock: number;
  status: "draft" | "active" | "archived";
  category: string;
  imageUrl: string | null;
  unitsSold: number;
  lockedNow: number;
  /** Listed before handover addresses were required. */
  needsAddress?: number | boolean;
  /** A quick sale link, kept off the shop page. */
  unlisted?: number | boolean;
}

const FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Live" },
  { id: "draft", label: "Drafts" },
  { id: "soldout", label: "Sold out" },
] as const;

function StatusTag({ p }: { p: ProductListRow }) {
  if (p.status === "draft") return <Chip className="bg-surface-2 text-text-2">Draft</Chip>;
  if (p.stock === 0) return <Chip className="bg-warning-soft text-warning">Sold out</Chip>;
  if (p.unlisted) return <Chip className="bg-accent-soft text-accent-ink">Quick link</Chip>;
  return <Chip className="bg-success-soft text-success">Live</Chip>;
}

/** The same status as a short coloured word, for the phone list. */
function StatusText({ p }: { p: ProductListRow }) {
  const [text, tone] =
    p.status === "draft"
      ? ["Draft", "text-text-3"]
      : p.stock === 0
        ? ["Sold out", "text-warning"]
        : p.unlisted
          ? ["Quick link", "text-accent-ink"]
          : ["Live", "text-success"];
  return <span className={cn("text-caption font-medium", tone)}>{text}</span>;
}

/** PRD S3: the seller's listings, with quick edit, share and view. */
export function ProductsList({ products }: { products: ProductListRow[] }) {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (q && !p.title.toLowerCase().includes(q)) return false;
      if (filter === "active") return p.status === "active" && p.stock > 0;
      if (filter === "draft") return p.status === "draft";
      if (filter === "soldout") return p.status === "active" && p.stock === 0;
      return true;
    });
  }, [products, query, filter]);

  const copyLink = async (id: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/p/${id}`);
      toast("Link copied. Paste it in your DMs or status.");
    } catch {
      toast("Couldn't copy. Long-press the link to copy it.", "error");
    }
  };

  return (
    // Phones: no panel around it; the list itself is the white surface. Wider screens: a card.
    <section className="flex flex-col gap-3 md:gap-4 md:rounded-card md:bg-surface md:p-6 md:shadow-1 md:dark:border md:dark:border-border">
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <div
          role="radiogroup"
          aria-label="Show"
          className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
        >
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "h-8 shrink-0 rounded-full border px-3 text-caption font-medium transition-colors",
                filter === f.id ? "border-transparent bg-ink text-on-ink" : "border-border bg-surface text-text-2 hover:text-text md:bg-transparent",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <label className="relative block">
          <span className="sr-only">Search products</span>
          <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-3" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="h-11 w-full rounded-[14px] border border-border bg-surface pl-9 pr-3 text-small outline-none md:h-10 md:w-48 md:rounded-control md:bg-surface-2 placeholder:text-text-3 focus:border-accent-ink focus:ring-2 focus:ring-accent/40"
          />
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-14 text-center">
          <PackageOpen size={28} strokeWidth={1.5} className="text-text-3" aria-hidden />
          <p className="font-medium">{products.length ? "Nothing matches" : "No products yet"}</p>
          <p className="text-small text-text-2">{products.length ? "Try another filter." : "Add your first item. It takes about a minute."}</p>
        </div>
      ) : (
        <>
        {/* Phones: a grouped list. Tap a row to edit; the round button copies its link. */}
        <ul className="overflow-hidden rounded-[20px] bg-surface shadow-1 md:hidden dark:border dark:border-border">
          {visible.map((p) => (
            <li key={p.id} className="flex items-center gap-3 border-t border-border px-3 py-3 first:border-t-0">
              <Link href={`/dashboard/products/${p.id}/edit`} className="flex min-w-0 flex-1 items-center gap-3 transition-opacity active:opacity-70">
                <span className="photo-frame size-14 shrink-0 overflow-hidden rounded-[14px] bg-surface-2">
                  <ProductImage src={p.imageUrl} category={p.category} iconSize={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium leading-5">{p.title}</span>
                  <span className="mt-0.5 flex items-center gap-2">
                    <span className="num text-small font-semibold">{formatNaira(p.priceNaira)}</span>
                    <StatusText p={p} />
                  </span>
                  <span className="mt-0.5 block truncate text-caption text-text-2">
                    {Boolean(p.needsAddress) ? (
                      <span className="font-medium text-warning">Add a handover address</span>
                    ) : (
                      <>
                        <span className="num">{p.stock}</span> in stock, <span className="num">{p.unitsSold}</span> sold
                        {p.lockedNow > 0 && (
                          <span className="text-accent-ink">
                            , <span className="num">{p.lockedNow}</span> locked
                          </span>
                        )}
                      </>
                    )}
                  </span>
                </span>
              </Link>
              {p.status === "active" && (
                <button
                  type="button"
                  onClick={() => copyLink(p.id)}
                  aria-label={`Copy link to ${p.title}`}
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-text-2 transition-transform active:scale-90"
                >
                  <Link2 size={17} aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
        <ul className="hidden gap-3 sm:grid-cols-2 md:grid 2xl:grid-cols-3">
          {visible.map((p) => (
            <li key={p.id} className="flex min-w-0 gap-4 rounded-stat border border-border p-3">
              <div className="photo-frame size-24 shrink-0 overflow-hidden rounded-image bg-surface-2">
                <ProductImage src={p.imageUrl} category={p.category} iconSize={24} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <p className="line-clamp-2 text-body font-medium">{p.title}</p>
                  <StatusTag p={p} />
                </div>
                <p className="num mt-0.5 text-body font-bold">{formatNaira(p.priceNaira)}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-caption text-text-2">
                  <span>{categoryLabel(p.category)}</span>
                  <span aria-hidden>·</span>
                  <span className="num">{p.stock} in stock</span>
                  <span aria-hidden>·</span>
                  <span className="num">{p.unitsSold} sold</span>
                  {p.lockedNow > 0 && (
                    <span className="inline-flex items-center gap-1 text-accent-ink">
                      <Lock size={11} aria-hidden />
                      <span className="num">{p.lockedNow}</span> locked
                    </span>
                  )}
                </p>
                {Boolean(p.needsAddress) && (
                  <Link href={`/dashboard/products/${p.id}/edit`} className="mt-1 text-caption font-medium text-warning hover:underline">
                    Add a handover address
                  </Link>
                )}
                <div className="mt-auto flex flex-wrap gap-1 pt-2">
                  <Link
                    href={`/dashboard/products/${p.id}/edit`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-caption font-medium hover:bg-border"
                  >
                    <Pencil size={13} aria-hidden />
                    Edit
                  </Link>
                  {p.status === "active" && (
                    <>
                      <button
                        type="button"
                        onClick={() => copyLink(p.id)}
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-surface-2 px-3 text-caption font-medium hover:bg-border"
                      >
                        <Link2 size={13} aria-hidden />
                        Copy link
                      </button>
                      <Link
                        href={`/p/${p.id}`}
                        aria-label={`View ${p.title} as a buyer`}
                        className="grid size-8 place-items-center rounded-full text-text-2 hover:bg-surface-2 hover:text-text"
                      >
                        <Eye size={15} aria-hidden />
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
        </>
      )}
    </section>
  );
}
