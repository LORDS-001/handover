"use client";

import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { loadCode } from "@/lib/buyer-codes";
import { api, errorMessage } from "@/lib/client/api";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n/locales";
import type { BuyerOrderView } from "@/lib/orders/buyer-view";
import { MAX_RATING_COMMENT } from "@/lib/orders/feedback";

/**
 * One tap after the handover: the buyer rates the seller. Their code proves it's them
 * (the seller already has it by now), so only real buyers of real orders can rate.
 */
export function RateSeller({
  order,
  fallbackCode,
  onRated,
}: {
  order: BuyerOrderView;
  fallbackCode?: `0x${string}` | null;
  onRated: (order: BuyerOrderView) => void;
}) {
  const { m } = useI18n();
  const toast = useToast();
  const [code, setCode] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [hover, setHover] = useState(0);
  const [saving, setSaving] = useState(false);
  const [comment, setComment] = useState(order.rating?.comment ?? "");
  const [commentSaved, setCommentSaved] = useState(Boolean(order.rating?.comment));
  const stars = order.rating?.stars ?? 0;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the code lives in this browser's storage, read after mount
    setCode(loadCode(order.id) ?? fallbackCode ?? null);
    setChecked(true);
  }, [order.id, fallbackCode]);

  if (!checked) return null;
  if (!code) {
    return stars ? <p className="text-small text-text-2">{fmt(m.rating.youRatedStars, { seller: order.seller.name, stars })}</p> : null;
  }

  const save = async (next: number, text?: string) => {
    setSaving(true);
    try {
      const { order: updated } = await api<{ order: BuyerOrderView }>(`/api/orders/${order.id}/rating`, {
        code,
        stars: next,
        comment: text?.trim() || undefined,
      });
      onRated(updated);
      if (text !== undefined) {
        setCommentSaved(true);
        toast(m.rating.thanks);
      }
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  };

  const shown = hover || stars;
  return (
    <div className="flex w-full flex-col items-center gap-2 rounded-card border border-border p-4">
      <p className="text-small font-medium">{fmt(stars ? m.rating.youRated : m.rating.howWas, { seller: order.seller.name })}</p>
      <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label={fmt(m.rating.rateSeller, { seller: order.seller.name })}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={stars === n}
            aria-label={n === 1 ? m.rating.oneStar : fmt(m.rating.stars, { n })}
            disabled={saving}
            onMouseEnter={() => setHover(n)}
            onClick={() => save(n, commentSaved ? comment : undefined)}
            className="grid size-11 place-items-center rounded-full transition-transform hover:scale-110 disabled:opacity-60"
          >
            <Star size={28} strokeWidth={1.5} className={cn(n <= shown ? "fill-[#E6B35A] text-[#E6B35A]" : "text-text-3")} aria-hidden />
          </button>
        ))}
      </div>
      {stars > 0 && (
        <div className="flex w-full flex-col gap-2">
          <p className="text-caption text-text-2">
            {m.rating.shownOnShop}
          </p>
          <textarea
            rows={2}
            value={comment}
            maxLength={MAX_RATING_COMMENT}
            onChange={(e) => {
              setComment(e.target.value);
              setCommentSaved(false);
            }}
            aria-label={m.rating.addComment}
            placeholder={m.rating.addComment}
            className="rounded-control border border-border bg-surface-2 px-3.5 py-2.5 text-small outline-none placeholder:text-text-3 focus:border-accent-ink focus:ring-2 focus:ring-accent/40"
          />
          {!commentSaved && comment.trim() && (
            <Button variant="secondary" loading={saving} onClick={() => save(stars, comment)}>
              {m.rating.saveComment}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
