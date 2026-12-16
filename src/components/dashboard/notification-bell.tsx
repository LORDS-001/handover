"use client";

import { Bell, BellRing, CircleCheck, Flag, Lock, Star, Undo2, Volume2, VolumeX, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CountBadge } from "@/components/ui/chips";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client/api";
import { playChime, setSound, soundOn } from "@/lib/client/chime";
import { disablePush, enablePush, pushState, type PushState } from "@/lib/client/push";
import { cn } from "@/lib/cn";
import type { Notification, NotificationKind } from "@/lib/notifications";
import { formatAgo } from "@/lib/time";

const ICONS: Record<NotificationKind, { Icon: typeof Bell; tone: string }> = {
  locked: { Icon: Lock, tone: "text-accent-ink" },
  released: { Icon: CircleCheck, tone: "text-success" },
  refunded: { Icon: Undo2, tone: "text-text-2" },
  reported: { Icon: Flag, tone: "text-danger" },
  rated: { Icon: Star, tone: "text-warning" },
  cashed_out: { Icon: Wallet, tone: "text-success" },
};

/** How often the open dashboard checks for news. Phone alerts cover the time it's closed. */
const POLL_MS = 20_000;

const PUSH_NOTE: Partial<Record<PushState, string>> = {
  blocked: "Blocked in this browser's site settings.",
  "ios-install": "On iPhone, add Handover to your home screen first.",
  unsupported: "This browser can't show phone alerts.",
};

/** The dashboard bell: notification centre, on-screen alert + chime, and the phone-alerts switch. */
export function NotificationBell({ initialUnread }: { initialUnread: number }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[] | null>(null);
  const [unread, setUnread] = useState(initialUnread);
  const [now, setNow] = useState(0);
  const [sound, setSoundState] = useState(true);
  const [push, setPush] = useState<PushState | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const data = await api<{ items: Notification[]; unread: number }>("/api/notifications").catch(() => null);
    if (!data) return;
    const fresh = seen.current ? data.items.filter((n) => !n.read && !seen.current!.has(n.id)) : [];
    seen.current = new Set(data.items.map((n) => n.id));
    setItems(data.items);
    setUnread(data.unread);
    setNow(Date.now());
    if (fresh.length) {
      // Newest first in the list; announce the newest, and count the rest.
      toast(fresh.length === 1 ? fresh[0].title : `${fresh[0].title} (+${fresh.length - 1} more)`, fresh[0].kind === "reported" ? "error" : "success");
      if (soundOn()) playChime();
      router.refresh();
    }
  }, [router, toast]);

  useEffect(() => {
    void pushState({ kind: "seller" }).then(setPush);
    const first = setTimeout(() => void load(), 0);
    const timer = setInterval(() => document.visibilityState === "visible" && void load(), POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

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

  const markRead = async (ids?: string[]) => {
    const res = await api<{ unread: number }>("/api/notifications/read", ids ? { ids } : {}).catch(() => null);
    if (res) setUnread(res.unread);
  };

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      setNow(Date.now());
      setSoundState(soundOn());
      void load().then(() => markRead());
    } else if (items) {
      // The dots stay while the panel is open so the seller sees what was new.
      setItems(items.map((n) => ({ ...n, read: true })));
    }
  };

  const togglePush = async () => {
    setPushBusy(true);
    try {
      const next = push === "on" ? await disablePush({ kind: "seller" }) : await enablePush({ kind: "seller" });
      setPush(next);
      if (next === "on") toast("Phone alerts are on for this device.");
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setPushBusy(false);
    }
  };

  const pushNote = push ? PUSH_NOTE[push] : undefined;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread ? `Notifications: ${unread} unread` : "Notifications"}
        className="relative grid size-11 place-items-center rounded-full border border-border bg-surface text-text-2 transition-colors hover:text-text"
      >
        {unread ? <BellRing size={20} strokeWidth={1.75} aria-hidden /> : <Bell size={20} strokeWidth={1.75} aria-hidden />}
        <span className="absolute -right-1 -top-1">
          <CountBadge count={unread} />
        </span>
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-[calc(var(--app-gutter)+0.75rem)] top-16 z-40 flex max-h-[min(560px,calc(100dvh/var(--app-zoom)_-_5rem))] animate-rise flex-col rounded-[14px] border border-border bg-surface shadow-3 sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-96"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <p className="text-body font-semibold">Notifications</p>
            {items?.some((n) => !n.read) && (
              <button
                type="button"
                onClick={() => {
                  setItems(items.map((n) => ({ ...n, read: true })));
                  void markRead();
                }}
                className="text-small text-accent-ink hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <ul className="flex-1 overflow-y-auto p-1.5" aria-busy={items === null}>
            {items === null && (
              <li className="flex flex-col gap-2 p-2" aria-hidden>
                <span className="skeleton h-12 rounded-[10px]" />
                <span className="skeleton h-12 rounded-[10px]" />
              </li>
            )}
            {items?.length === 0 && (
              <li className="px-3 py-8 text-center text-small text-text-2">
                Nothing yet. You&apos;ll see payments, handovers, cash-outs and ratings here.
              </li>
            )}
            {items?.map((n) => {
              const { Icon, tone } = ICONS[n.kind];
              return (
                <li key={n.id}>
                  <Link
                    href={n.url}
                    onClick={() => setOpen(false)}
                    className="flex gap-3 rounded-[10px] px-3 py-2.5 hover:bg-surface-2"
                  >
                    <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-surface-2", tone)}>
                      <Icon size={16} strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start gap-2">
                        <span className={cn("flex-1 text-small", n.read ? "text-text" : "font-semibold text-text")}>{n.title}</span>
                        {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" aria-label="New" />}
                      </span>
                      <span className="block text-caption text-text-2">{n.body}</span>
                      <span className="block text-caption text-text-3">{formatAgo(now - n.createdAt)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-col gap-1 border-t border-border p-1.5">
            <button
              type="button"
              onClick={togglePush}
              disabled={pushBusy || (push !== "on" && push !== "off")}
              aria-pressed={push === "on"}
              className="flex min-h-10 items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-small hover:bg-surface-2 disabled:opacity-60 disabled:hover:bg-transparent"
            >
              <BellRing size={18} strokeWidth={1.75} className="shrink-0 text-text-2" aria-hidden />
              <span className="flex-1">
                Phone alerts {push === "on" ? "on" : "off"}
                <span className="block text-caption text-text-2">
                  {pushNote ?? (push === "on" ? "Tap to turn off on this device." : "Get a notification even when Handover is closed.")}
                </span>
              </span>
              <Switch on={push === "on"} />
            </button>
            <button
              type="button"
              onClick={() => {
                setSound(!sound);
                setSoundState(!sound);
                if (!sound) playChime();
              }}
              aria-pressed={sound}
              className="flex min-h-10 items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-small hover:bg-surface-2"
            >
              {sound ? (
                <Volume2 size={18} strokeWidth={1.75} className="shrink-0 text-text-2" aria-hidden />
              ) : (
                <VolumeX size={18} strokeWidth={1.75} className="shrink-0 text-text-2" aria-hidden />
              )}
              <span className="flex-1">Sound {sound ? "on" : "off"}</span>
              <Switch on={sound} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Switch({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", on ? "bg-accent" : "bg-border")}>
      <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow transition-[left]", on ? "left-[18px]" : "left-0.5")} />
    </span>
  );
}
