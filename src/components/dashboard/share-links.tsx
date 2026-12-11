"use client";

import { MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { SourceChip } from "@/components/ui/chips";
import { CopyButton } from "@/components/ui/copy-button";
import { ProductImage } from "@/components/ui/product-image";
import { SHARE_SOURCES } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { formatNaira } from "@/lib/money";

type SourceId = (typeof SHARE_SOURCES)[number]["id"];

export interface ShareTarget {
  id: string;
  title: string;
  priceNaira: number;
  category: string;
  imageUrl: string | null;
}

/**
 * PRD S4: links to paste into DMs, status and bios. ?ref= tags the source so
 * orders show where they came from.
 */
export function ShareLinks({ shop, products }: { shop: { name: string; slug: string }; products: ShareTarget[] }) {
  const [origin, setOrigin] = useState("https://handover.ng");
  const [source, setSource] = useState<SourceId>("whatsapp");
  const [selected, setSelected] = useState<string>("shop");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the real origin is only known in the browser
    setOrigin(window.location.origin);
  }, []);

  const ref = source === "direct" ? "" : `?ref=${source}`;
  const product = products.find((p) => p.id === selected);
  const url = product ? `${origin}/p/${product.id}${ref}` : `${origin}/s/${shop.slug}${ref}`;
  const message = product
    ? `${product.title}, ${formatNaira(product.priceNaira)}. Pay with protection: your money is only released when you get it. ${url}`
    : `Shop ${shop.name} on Handover. Pay with protection: your money is only released when you get your item. ${url}`;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex flex-col gap-3 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
        <h2 className="text-h2 font-bold">What do you want to share?</h2>
        <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Link to">
          {[{ id: "shop", title: `Your whole shop`, priceNaira: 0, category: "fashion", imageUrl: null }, ...products].map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={selected === p.id}
                onClick={() => setSelected(p.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-stat border p-2.5 text-left transition-colors",
                  selected === p.id ? "border-accent-ink bg-accent-soft" : "border-transparent hover:bg-surface-2",
                )}
              >
                <div className="photo-frame size-11 shrink-0 overflow-hidden rounded-[10px] bg-surface-2">
                  {p.id === "shop" ? (
                    <span className="grid size-full place-items-center bg-ink text-small font-bold text-on-ink">{shop.name[0]}</span>
                  ) : (
                    <ProductImage src={p.imageUrl} category={p.category} iconSize={16} />
                  )}
                </div>
                <span className="min-w-0 flex-1 truncate text-body font-medium">{p.title}</span>
                {p.id !== "shop" && <span className="num text-small text-text-2">{formatNaira(p.priceNaira)}</span>}
              </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-1 sm:p-6 lg:sticky lg:top-6 lg:self-start dark:border dark:border-border">
        <div>
          <h2 className="text-h2 font-bold">Where are you posting it?</h2>
          <p className="text-small text-text-2">So you can see which channel brings orders.</p>
        </div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Channel">
          {SHARE_SOURCES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={source === s.id}
              onClick={() => setSource(s.id)}
              className={cn("rounded-full transition-shadow", source === s.id && "ring-2 ring-accent ring-offset-2 ring-offset-surface")}
            >
              <SourceChip source={s.id} />
            </button>
          ))}
        </div>
        <div className="rounded-stat bg-surface-2 p-3">
          <p className="mb-1 text-caption text-text-2">Link</p>
          <p className="mono break-all text-small">{url}</p>
        </div>
        <div className="rounded-stat border border-border p-3">
          <p className="mb-1 text-caption text-text-2">Suggested message</p>
          <p className="text-small">{message}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <CopyButton value={url} label="Copy link" copiedMessage="Link copied" block />
          {source === "whatsapp" ? (
            <a
              href={`https://wa.me/?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-control bg-accent px-4 font-medium text-on-accent hover:bg-accent-hover"
            >
              <MessageCircle size={18} aria-hidden />
              WhatsApp
            </a>
          ) : (
            <CopyButton value={message} label="Copy message" copiedMessage="Message copied" variant="primary" block />
          )}
        </div>
      </section>
    </div>
  );
}
