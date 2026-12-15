"use client";

import { Share2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/client";

/** Uses the phone's share sheet when there is one, otherwise copies the link. */
export function ShareButton({ path, title, className, label }: { path: string; title: string; className?: string; label?: string }) {
  const { m } = useI18n();
  const toast = useToast();
  const share = async () => {
    const url = new URL(path, window.location.origin).toString();
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast(m.product.linkCopied);
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast(m.product.shareFailed, "error");
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-4 text-body font-medium text-text transition-colors hover:bg-surface-2",
        className,
      )}
    >
      <Share2 size={18} strokeWidth={1.75} aria-hidden />
      {label ?? m.product.share}
    </button>
  );
}
