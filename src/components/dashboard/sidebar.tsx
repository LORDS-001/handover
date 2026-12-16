"use client";

import { ChevronLeft, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/cn";
import { isActive, NAV, TABS } from "./nav";

const STORAGE_KEY = "handover.sidebar.collapsed";

/**
 * design.md §6 Sidebar. Expanded at ≥1280px unless the seller collapses it;
 * always icons-only at 768-1279px; replaced by the bottom tab bar below 768px.
 */
type NavProps = { ordersBadge: ReactNode };

/*
 * The current path is request data. Each nav renders once without it (no
 * active item) in the static shell, then streams in with it (cacheComponents).
 */
export function Sidebar(props: NavProps) {
  return (
    <Suspense fallback={<SidebarView {...props} pathname={null} />}>
      <SidebarWithPath {...props} />
    </Suspense>
  );
}

function SidebarWithPath(props: NavProps) {
  return <SidebarView {...props} pathname={usePathname()} />;
}

function SidebarView({ ordersBadge, pathname }: NavProps & { pathname: string | null }) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read the stored preference once after hydration
      setCollapsed(localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      /* storage blocked: keep the default */
    }
  }, []);

  const toggle = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(STORAGE_KEY, c ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !c;
    });
  };

  // `wide` = labels visible. Only possible at xl and when not collapsed.
  const wide = collapsed ? "hidden" : "hidden xl:inline";

  return (
    <aside
      aria-label="Seller navigation"
      className={cn(
        "relative hidden shrink-0 flex-col border-r border-border bg-sidebar md:flex",
        "w-[76px] transition-[width] duration-200 ease-calm",
        !collapsed && "xl:w-60",
      )}
    >
      <div className="flex h-[76px] items-center gap-2.5 px-5">
        <span className="grid size-9 shrink-0 place-items-center text-ink">
          <LogoMark className="h-8" />
        </span>
        <span className={cn("text-[20px] font-medium leading-none tracking-[-0.025em]", wide)}>Handover</span>
      </div>

      <button
        type="button"
        onClick={toggle}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-expanded={!collapsed}
        className="absolute -right-3.5 top-[26px] z-10 hidden size-7 place-items-center rounded-full border border-border bg-surface text-text-2 shadow-2 transition-colors hover:text-text xl:grid"
      >
        <ChevronLeft size={16} strokeWidth={2} className={cn("transition-transform duration-200", collapsed && "rotate-180")} />
      </button>

      <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 pb-4 pt-2">
        {NAV.map((section) => (
          <div key={section.title} className="flex flex-col gap-1">
            <span className={cn("px-3 pb-1 text-caption font-medium text-text-3", wide)}>{section.title}</span>
            {section.items.map(({ href, label, icon: Icon, badge }) => {
              const active = pathname !== null && isActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  title={label}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-11 items-center gap-3 rounded-control px-3 text-body transition-colors duration-[120ms] ease-calm",
                    "justify-center",
                    !collapsed && "xl:justify-start",
                    active
                      ? "bg-surface-2 font-medium text-text dark:bg-accent-soft"
                      : "text-text-2 hover:bg-surface-2/60 hover:text-text",
                  )}
                >
                  <Icon size={20} strokeWidth={1.75} aria-hidden className="shrink-0" />
                  <span className={cn("flex-1 truncate", wide)}>{label}</span>
                  {badge && (
                    <span className={cn(!collapsed ? "xl:static xl:block" : "", "absolute right-1.5 top-1.5")}>
                      {ordersBadge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <Link
          href="/dashboard/products/new"
          title="Add product"
          className={cn(
            "flex h-11 items-center gap-2 rounded-control px-3 text-body font-medium text-accent-ink transition-colors hover:bg-accent-soft",
            "justify-center",
            !collapsed && "xl:justify-start",
          )}
        >
          <Plus size={20} strokeWidth={2} aria-hidden />
          <span className={wide}>Add product</span>
        </Link>
      </div>
    </aside>
  );
}

/** Phones: bottom tab bar (design.md §12). */
export function BottomTabs(props: NavProps) {
  return (
    <Suspense fallback={<BottomTabsView {...props} pathname={null} />}>
      <BottomTabsWithPath {...props} />
    </Suspense>
  );
}

function BottomTabsWithPath(props: NavProps) {
  return <BottomTabsView {...props} pathname={usePathname()} />;
}

function BottomTabsView({ ordersBadge, pathname }: NavProps & { pathname: string | null }) {
  return (
    <nav
      aria-label="Seller navigation"
      className="fixed inset-x-[calc(var(--app-gutter)+14px)] bottom-[calc(env(safe-area-inset-bottom)+12px)] z-30 rounded-full bg-night/95 px-1.5 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)] backdrop-blur-xl md:hidden dark:ring-1 dark:ring-white/10"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {TABS.map(({ href, label, icon: Icon, badge }) => {
          const active = pathname !== null && isActive(pathname, href);
          const scan = href === "/dashboard/scan";
          return (
            <li key={href} className="flex justify-center">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-[66px] w-full flex-col items-center justify-center gap-1 text-[10.5px] font-medium tracking-[0.01em] transition-[color,transform] active:scale-[0.94]",
                  active ? "text-white" : "text-white/50",
                )}
              >
                {scan ? (
                  // The thing sellers do at every handover: the big button in the middle.
                  <span className="grid size-[52px] place-items-center rounded-full bg-white text-night ring-[3px] ring-accent ring-offset-2 ring-offset-night">
                    <Icon size={22} strokeWidth={2.2} aria-hidden />
                  </span>
                ) : (
                  <>
                    <Icon size={21} strokeWidth={active ? 2.1 : 1.7} aria-hidden />
                    <span className="flex items-center gap-1">
                      {label}
                    </span>
                    {/* A green dot under the current tab. */}
                    <span className={cn("absolute bottom-1.5 size-1 rounded-full bg-accent transition-opacity", active ? "opacity-100" : "opacity-0")} aria-hidden />
                  </>
                )}
                {scan && <span className="sr-only">{label}</span>}
                {badge && <span className="absolute right-[14%] top-2">{ordersBadge}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
