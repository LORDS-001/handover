"use client";

import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";

const LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#why", label: "Why not just transfer?" },
  { href: "#who", label: "Who it's for" },
  { href: "#pricing", label: "Pricing" },
  { href: "#under-the-hood", label: "Under the hood" },
  { href: "#honest", label: "Real vs. simulated" },
  { href: "/discover", label: "Browse shops" },
  { href: "/signup", label: "Start selling" },
];

/** Floating glass bar over the hero: brand, a quiet Features menu, and one white pill. */
export function LandingNav() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) =>
      !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="relative z-30 px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="flex h-[60px] items-center justify-between gap-3 rounded-[18px] border border-white/80 bg-white/45 pl-4 pr-2 shadow-[0_1px_2px_rgb(16_19_26/0.04),0_12px_32px_-20px_rgb(16_19_26/0.35)] backdrop-blur-xl sm:pl-5 dark:border-white/10 dark:bg-white/[0.05]">
        <Logo />
        <div ref={ref} className="relative flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="landing-menu"
            className="inline-flex h-11 items-center gap-2 rounded-full px-3 text-small font-medium text-text transition-colors hover:bg-white/60 dark:hover:bg-white/10"
          >
            {open ? (
              <X size={17} aria-hidden />
            ) : (
              <Menu size={17} aria-hidden />
            )}
            <span className="sr-only sm:not-sr-only">Features</span>
          </button>
          <Link
            href="/discover"
            className="inline-flex h-11 items-center whitespace-nowrap rounded-full bg-white px-4 text-small font-medium text-[#1c2029] shadow-[0_1px_2px_rgb(16_19_26/0.06),0_8px_24px_-12px_rgb(16_19_26/0.3)] transition-transform hover:-translate-y-px sm:px-5 dark:bg-[#e9ecf2] dark:text-[#0a0c11]"
          >
            Get Protected
          </Link>
          {open && (
            <nav
              id="landing-menu"
              aria-label="Main"
              className="absolute right-0 top-[calc(100%+10px)] w-[min(320px,calc(100vw-40px))] animate-rise rounded-[22px] border border-border bg-surface/95 p-2 shadow-3 backdrop-blur-xl"
            >
              <ul className="flex flex-col">
                {LINKS.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className="flex h-11 items-center justify-between rounded-[14px] px-4 text-body text-text hover:bg-surface-2"
                    >
                      {l.label}
                      {l.href.startsWith("/") && (
                        <ArrowUpRight
                          size={16}
                          className="text-text-3"
                          aria-hidden
                        />
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-1 flex items-center justify-between border-t border-border px-2 pt-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-[12px] px-2 py-2 text-body font-medium text-text-2 hover:text-text"
                >
                  Log in
                </Link>
                <ThemeToggle />
              </div>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
