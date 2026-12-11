import Link from "next/link";
import { cn } from "@/lib/cn";

/*
 * Handover mark: an H whose crossbar is a gold coin with a check.
 * Drawn on the source artwork's 96-unit grid, cropped to the mark (x 29–67, y 26–70).
 *
 * The artwork separates the coin from the bars with a ring painted in the page
 * colour. Here the ring is cut out of the bars instead (radius 15 around the coin),
 * so the gap stays transparent on any surface: blurred header, sidebar, cards.
 * Bars follow `currentColor`; the coin and check keep their brand colours in both themes.
 */
export const BRAND_GOLD = "#E6B35A";
export const BRAND_INK = "#0B1020";

export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="29 26 38 44"
      className={cn("h-7 w-auto shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <path d="M29 31a5 5 0 0 1 10 0v5a15 15 0 0 0 0 24v5a5 5 0 0 1-10 0Z" fill="currentColor" />
      <path d="M57 31a5 5 0 0 1 10 0v34a5 5 0 0 1-10 0v-5a15 15 0 0 0 0-24Z" fill="currentColor" />
      <circle cx="48" cy="48" r="11" fill={BRAND_GOLD} />
      <path
        d="M41.5 48.5 46 53l8.5-9.5"
        fill="none"
        stroke={BRAND_INK}
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Mark + wordmark, linking home. Weight and tracking follow the lockup artwork. */
export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 text-ink", className)}>
      <LogoMark />
      <span className="text-[20px] font-medium leading-none tracking-[-0.025em] text-text">Handover</span>
    </Link>
  );
}
