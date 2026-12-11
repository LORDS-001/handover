"use client";

import { ChevronLeft, ChevronRight, PackageOpen } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatNaira } from "@/lib/money";

export interface TopProductItem {
  id: string;
  title: string;
  priceNaira: number;
  unitsSold: number;
  imageUrl: string | null;
}

/** Tinted tile with initials when a product has no photo yet. */
function ProductArt({ p, className, decorative }: { p: TopProductItem; className?: string; decorative?: boolean }) {
  if (p.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- seller uploads; swap for next/image once storage is set up
    return <img src={p.imageUrl} alt="" className={cn("size-full object-cover", className)} />;
  }
  const initials = p.title
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
  return (
    <div className={cn("grid size-full place-items-center bg-gradient-to-br from-accent-soft to-surface-2", className)}>
      {/* Side cards are mostly hidden behind the centre card; initials there would just be clipped. */}
      {!decorative && <span className="text-h1 font-bold text-accent-ink">{initials}</span>}
    </div>
  );
}

/**
 * design.md §6 Highlight card: soft accent gradient, celebratory headline,
 * three-card carousel with the centre card enlarged.
 */
export function TopProducts({ products }: { products: TopProductItem[] }) {
  const [index, setIndex] = useState(0);
  const n = products.length;

  if (n === 0) {
    return (
      <section className="flex flex-col items-center justify-center gap-2 rounded-card bg-gradient-to-br from-accent-soft to-surface p-6 text-center shadow-1 dark:border dark:border-border">
        <PackageOpen size={28} strokeWidth={1.5} className="text-accent-ink" aria-hidden />
        <h2 className="text-h2 font-bold">Your top products</h2>
        <p className="text-small text-text-2">Your best sellers will appear here after your first completed orders.</p>
      </section>
    );
  }

  const at = (offset: number) => products[(((index + offset) % n) + n) % n];
  const current = at(0);
  const go = (d: number) => setIndex((i) => (((i + d) % n) + n) % n);

  return (
    <section
      aria-roledescription="carousel"
      aria-labelledby="top-products"
      className="flex flex-col gap-4 overflow-hidden rounded-card bg-gradient-to-br from-accent-soft via-surface to-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border"
    >
      <header>
        <h2 id="top-products" className="text-h1 font-bold">
          Buyers love these!
        </h2>
        <p className="text-small text-text-2">Your best sellers by completed orders.</p>
      </header>

      <div className="relative flex h-52 items-center justify-center">
        {n > 1 && (
          <div aria-hidden className="absolute left-0 h-36 w-[38%] overflow-hidden rounded-image opacity-80">
            <ProductArt p={at(-1)} decorative />
          </div>
        )}
        {n > 2 && (
          <div aria-hidden className="absolute right-0 h-36 w-[38%] overflow-hidden rounded-image opacity-80">
            <ProductArt p={at(1)} decorative />
          </div>
        )}
        <div
          key={current.id}
          aria-live="polite"
          className="photo-frame relative z-10 h-48 w-[52%] animate-rise overflow-hidden rounded-[16px] bg-surface p-2 shadow-3"
        >
          <div className="size-full overflow-hidden rounded-[12px]">
            <ProductArt p={current} />
          </div>
        </div>

        {n > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous product"
              className="absolute left-1 z-20 grid size-9 place-items-center rounded-full bg-surface text-text shadow-2 transition-transform hover:scale-105 dark:border dark:border-border"
            >
              <ChevronLeft size={18} strokeWidth={2} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next product"
              className="absolute right-1 z-20 grid size-9 place-items-center rounded-full bg-surface text-text shadow-2 transition-transform hover:scale-105 dark:border dark:border-border"
            >
              <ChevronRight size={18} strokeWidth={2} aria-hidden />
            </button>
          </>
        )}
      </div>

      <div className="text-center">
        <p className="truncate text-body font-bold">{current.title}</p>
        <p className="num text-small text-text-2">
          {current.unitsSold} sold · {formatNaira(current.priceNaira)}
        </p>
        {n > 1 && (
          <p className="sr-only">
            Product {index + 1} of {n}
          </p>
        )}
      </div>
    </section>
  );
}
