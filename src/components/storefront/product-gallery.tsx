"use client";

import { useState } from "react";
import { ProductImage } from "@/components/ui/product-image";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n/locales";

/** Large image with up to 4 thumbnails (PRD S2). Shows the category placeholder when there are no photos. */
export function ProductGallery({ images, category, title }: { images: string[]; category: string; title: string }) {
  const { m } = useI18n();
  const [active, setActive] = useState(0);
  const main = images[active] ?? null;
  return (
    <div className="flex flex-col gap-3">
      <div className="photo-frame aspect-[4/3] overflow-hidden rounded-card bg-surface-2 sm:aspect-square">
        <ProductImage src={main} category={category} alt={title} iconSize={72} />
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2" role="tablist" aria-label={m.product.photos}>
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={fmt(m.product.photoN, { n: i + 1 })}
              onClick={() => setActive(i)}
              className={cn(
                "photo-frame aspect-square overflow-hidden rounded-image border-2 transition-colors",
                i === active ? "border-accent-ink" : "border-transparent opacity-80 hover:opacity-100",
              )}
            >
              <ProductImage src={src} category={category} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
