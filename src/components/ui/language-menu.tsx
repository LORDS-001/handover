"use client";

import { Globe } from "lucide-react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";
import { LOCALE_COOKIE, LOCALE_NAMES, LOCALES, isLocale } from "@/lib/i18n/locales";
import { cn } from "@/lib/cn";

/** Picks the buyer pages' language. Remembered for a year in a cookie; the page re-renders on the server. */
export function LanguageMenu({ className }: { className?: string }) {
  const router = useRouter();
  const { locale, m } = useI18n();
  return (
    <label className={cn("inline-flex items-center gap-1.5 text-small text-text-2 print:hidden", className)}>
      <Globe size={15} aria-hidden />
      <span className="sr-only">{m.common.language}</span>
      <select
        value={locale}
        onChange={(e) => {
          const next = e.target.value;
          if (!isLocale(next)) return;
          document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
          router.refresh();
        }}
        className="cursor-pointer rounded-control bg-transparent py-1 pr-1 text-small text-text-2 hover:text-text focus-visible:outline-2"
      >
        {LOCALES.map((l) => (
          <option key={l} value={l}>
            {LOCALE_NAMES[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
