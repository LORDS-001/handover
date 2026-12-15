"use client";

import { ChevronDown, Download, LogOut, Settings, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";
import { NAV, TABS } from "./nav";

/** Pages the phone tab bar has no room for; the sidebar shows them on wider screens. */
const MORE = NAV.flatMap((s) => s.items).filter((i) => !TABS.includes(i) && i.href !== "/dashboard/shop");

/** Chrome and Edge's install prompt (not in the DOM types yet). */
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/** Avatar with a chevron menu (design.md §6 Top bar). */
export function AccountMenu({ name, shopSlug, avatarUrl }: { name: string; shopSlug: string; avatarUrl?: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // Offer "Install app" when the browser says it can install Handover (see src/app/manifest.ts).
  const [install, setInstall] = useState<InstallPrompt | null>(null);
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallPrompt);
    };
    const onInstalled = () => setInstall(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-11 items-center gap-1.5 rounded-full border border-border bg-surface pl-1 pr-2.5 transition-colors hover:bg-surface-2"
      >
        <Avatar name={name} src={avatarUrl} />
        <span className="sr-only">Account menu for {name}</span>
        <ChevronDown size={16} strokeWidth={2} className={cn("text-text-2 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+8px)] z-40 w-52 animate-rise rounded-[14px] border border-border bg-surface p-1.5 shadow-3"
        >
          <p className="px-3 pb-1.5 pt-2 text-caption text-text-3">{name}</p>
          {[
            ...MORE.map((i) => ({ href: i.href, label: i.label, Icon: i.icon, phoneOnly: true })),
            { href: `/dashboard/shop`, label: "View shop page", Icon: Store, hint: `/${shopSlug}`, phoneOnly: false },
            { href: "/dashboard/settings", label: "Settings", Icon: Settings, phoneOnly: false },
          ].map(({ href, label, Icon, phoneOnly }) => (
            <Link
              key={href}
              href={href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className={cn(
                "flex h-10 items-center gap-2.5 rounded-[10px] px-3 text-body text-text hover:bg-surface-2",
                phoneOnly && "md:hidden",
              )}
            >
              <Icon size={18} strokeWidth={1.75} className="text-text-2" aria-hidden />
              {label}
            </Link>
          ))}
          {install && (
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                setOpen(false);
                setInstall(null); // A prompt can be shown only once; the browser offers it again later.
                await install.prompt();
              }}
              className="flex h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-body text-text hover:bg-surface-2"
            >
              <Download size={18} strokeWidth={1.75} className="text-text-2" aria-hidden />
              Install app
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={async () => {
              setOpen(false);
              await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
              router.replace("/login");
              router.refresh();
            }}
            className="flex h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-body text-text-2 hover:bg-surface-2 hover:text-text"
          >
            <LogOut size={18} strokeWidth={1.75} aria-hidden />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
