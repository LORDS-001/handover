"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The dashboard header. On phones it sticks to the top like a native app bar: frosted, and the
 * large page title shrinks into the bar once the page scrolls (globals.css, .app-bar). Desktop
 * keeps the plain header.
 */
export function AppBar({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      if (window.scrollY > 12) el.setAttribute("data-scrolled", "");
      else el.removeAttribute("data-scrolled");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <header
      ref={ref}
      className="app-bar sticky top-0 z-20 -mx-4 flex items-center justify-between gap-3 px-4 pb-3 pt-3 md:static md:mx-0 md:items-start md:gap-4 md:p-0"
    >
      {children}
    </header>
  );
}
