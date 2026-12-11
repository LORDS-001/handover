import { BadgeCheck } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { formatNaira, formatRusd } from "@/lib/money";
import { ProductImage } from "./product-image";

export interface ProductCardData {
  id: string;
  title: string;
  priceNaira: number;
  priceRusd?: string;
  stock: number;
  category: string;
  imageUrl: string | null;
  seller: { name: string; slug: string; verified: boolean; completedOrders: number };
}

/** design.md §6 Product card: 4:3 image, naira price, stablecoin line, seller chip. Lifts 2px on hover. */
export function ProductCard({
  product: p,
  rusdDecimals,
  showSeller = true,
}: {
  product: ProductCardData;
  rusdDecimals?: number;
  showSeller?: boolean;
}) {
  const soldOut = p.stock < 1;
  return (
    <Link
      href={`/p/${p.id}`}
      className="group flex flex-col gap-3 rounded-card bg-surface p-3 shadow-1 transition-[transform,box-shadow] duration-200 ease-calm hover:-translate-y-0.5 hover:shadow-3 dark:border dark:border-border"
    >
      <div className="photo-frame relative aspect-[4/3] overflow-hidden rounded-image bg-surface-2">
        <ProductImage src={p.imageUrl} category={p.category} />
        {soldOut && (
          <span className="absolute left-2 top-2 rounded-full bg-surface/90 px-2.5 py-1 text-caption font-medium text-text-2 backdrop-blur">
            Sold out
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1.5 px-1 pb-1">
        <h3 className="line-clamp-2 text-body font-medium">{p.title}</h3>
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className={cn("num text-body font-bold", soldOut && "text-text-2")}>{formatNaira(p.priceNaira)}</span>
          {p.priceRusd && rusdDecimals !== undefined && (
            <span className="num whitespace-nowrap text-caption text-text-2">≈ {formatRusd(p.priceRusd, rusdDecimals)}</span>
          )}
        </div>
        {showSeller && (
          <span className="flex min-w-0 items-center gap-1.5 text-caption text-text-2">
            <span className="truncate font-medium text-text">{p.seller.name}</span>
            {p.seller.verified && <BadgeCheck size={14} className="shrink-0 text-accent-ink" aria-label="Verified seller" />}
            <span aria-hidden>·</span>
            <span className="num shrink-0">{p.seller.completedOrders} completed</span>
          </span>
        )}
      </div>
    </Link>
  );
}
