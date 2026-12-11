"use client";

import { UserCheck, UserPlus } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { useToast } from "@/components/ui/toast";

const KEY = "handover.following";
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

function write(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

/**
 * PRD S8 Follow. [PREVIEW] Stored in this browser until accounts exist;
 * the backend will persist it in the follows table.
 */
export function FollowButton({
  sellerId,
  sellerName,
  initiallyFollowing = false,
  size = "md",
}: {
  sellerId: string;
  sellerName: string;
  initiallyFollowing?: boolean;
  size?: "sm" | "md";
}) {
  const toast = useToast();
  const following = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      const ids = read();
      return ids.includes(sellerId) || (initiallyFollowing && !ids.includes(`!${sellerId}`));
    },
    () => initiallyFollowing,
  );

  const toggle = () => {
    const ids = read().filter((x) => x !== sellerId && x !== `!${sellerId}`);
    if (following) {
      write([...ids, `!${sellerId}`]);
      toast(`Unfollowed ${sellerName}`, "info");
    } else {
      write([...ids, sellerId]);
      toast(`Following ${sellerName}. New listings show up in your Following feed.`);
    }
  };

  const Icon = following ? UserCheck : UserPlus;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={following}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-full font-medium transition-colors duration-150",
        size === "sm" ? "h-8 px-3 text-caption" : "h-11 px-4 text-body",
        following
          ? "border border-border bg-surface text-text hover:bg-surface-2"
          : "bg-ink text-on-ink hover:opacity-90",
      )}
    >
      <Icon size={size === "sm" ? 14 : 18} strokeWidth={1.75} aria-hidden />
      {following ? "Following" : "Follow"}
    </button>
  );
}
