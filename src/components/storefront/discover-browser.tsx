"use client";

import { PackageSearch, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ProductCard, type ProductCardData } from "@/components/ui/product-card";
import { CATEGORIES } from "@/lib/catalog";
import { cn } from "@/lib/cn";

type Sort = "new" | "price-asc" | "price-desc" | "trusted";

/** Discover feed filters (design.md §7: search pill, category chips). Filtering runs in the browser. */
export function DiscoverBrowser({ products, rusdDecimals }: { products: (ProductCardData & { createdAt: number })[]; rusdDecimals: number }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [sort, setSort] = useState<Sort>("new");
  const [inStock, setInStock] = useState(true);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter(
      (p) =>
        (category === "all" || p.category === category) &&
        (!inStock || p.stock > 0) &&
        (!q || p.title.toLowerCase().includes(q) || p.seller.name.toLowerCase().includes(q)),
    );
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.priceNaira - b.priceNaira);
    else if (sort === "price-desc") sorted.sort((a, b) => b.priceNaira - a.priceNaira);
    else if (sort === "trusted") sorted.sort((a, b) => b.seller.completedOrders - a.seller.completedOrders);
    else sorted.sort((a, b) => b.createdAt - a.createdAt);
    return sorted;
  }, [products, query, category, sort, inStock]);

  const chip = (active: boolean) =>
    cn(
      "h-9 shrink-0 rounded-full px-4 text-small font-medium transition-colors duration-[120ms]",
      active ? "bg-ink text-on-ink" : "border border-border bg-surface text-text-2 hover:text-text",
    );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search products or sellers</span>
          <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-3" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products or sellers"
            className="h-12 w-full rounded-full border border-border bg-surface pl-11 pr-4 text-body text-text shadow-1 outline-none placeholder:text-text-3 focus:border-accent-ink focus:ring-2 focus:ring-accent/40"
          />
        </label>
        <div className="flex items-center gap-2">
          <label className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border border-border bg-surface px-4 text-small text-text-2">
            <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} className="size-4 accent-[var(--accent)]" />
            In stock
          </label>
          <label>
            <span className="sr-only">Sort</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-12 rounded-full border border-border bg-surface px-4 text-small font-medium text-text"
            >
              <option value="new">Newest</option>
              <option value="trusted">Most trusted sellers</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </label>
        </div>
      </div>

      <div role="radiogroup" aria-label="Category" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <button type="button" role="radio" aria-checked={category === "all"} onClick={() => setCategory("all")} className={chip(category === "all")}>
          All
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={category === c.id}
            onClick={() => setCategory(c.id)}
            className={chip(category === c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <p className="text-small text-text-2" aria-live="polite">
        {visible.length} {visible.length === 1 ? "listing" : "listings"}
      </p>

      {visible.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} rusdDecimals={rusdDecimals} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border py-16 text-center">
          <PackageSearch size={32} strokeWidth={1.5} className="text-text-3" aria-hidden />
          <p className="text-body font-medium">Nothing matches that yet</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setInStock(false);
            }}
            className="inline-flex items-center gap-1.5 text-small font-medium text-accent-ink hover:underline"
          >
            <X size={14} aria-hidden />
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
