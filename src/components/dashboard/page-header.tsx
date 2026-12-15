import { ArrowLeft, Bell, CalendarDays } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { CountBadge } from "@/components/ui/chips";
import { formatDate } from "@/lib/time";
import { attentionCounts } from "@/server/dashboard";
import { sellerContext } from "@/server/seller";
import { AccountMenu } from "./account-menu";

/** Date pill, notifications bell and account menu (shared by every dashboard page). */
export async function TopBarActions() {
  const { db, seller, now } = await sellerContext();
  const awaiting = seller ? attentionCounts(db, seller.id).awaitingHandover : 0;
  return (
    <>
      <span className="hidden h-11 items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-small font-medium lg:inline-flex">
        <CalendarDays size={18} strokeWidth={1.75} className="text-text-2" aria-hidden />
        <span className="num">{formatDate(now)}</span>
      </span>
      <Link
        href="/dashboard/orders?status=locked"
        aria-label={awaiting ? `Notifications: ${awaiting} ${awaiting === 1 ? "order" : "orders"} waiting for handover` : "Notifications"}
        className="relative grid size-11 place-items-center rounded-full border border-border bg-surface text-text-2 transition-colors hover:text-text"
      >
        <Bell size={20} strokeWidth={1.75} aria-hidden />
        <span className="absolute -right-1 -top-1">
          <CountBadge count={awaiting} />
        </span>
      </Link>
      {seller && <AccountMenu name={seller.display_name} shopSlug={seller.shop_slug} avatarUrl={seller.avatar_url} />}
    </>
  );
}

export function TopBar({ children }: { children: ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-4">
      <div className="min-w-0 flex-1 self-center">{children}</div>
      <div className="flex shrink-0 items-center gap-2">
        <Suspense fallback={<span className="skeleton size-11 rounded-full" aria-hidden />}>
          <TopBarActions />
        </Suspense>
        <ThemeToggle className="hidden sm:inline-flex" />
      </div>
    </header>
  );
}

/** Title block for dashboard subpages, with an optional back link and actions row. */
export function PageHeader({
  title,
  description,
  back,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      <TopBar>
        <div className="min-w-0">
          {back && (
            <Link href={back.href} className="mb-1 inline-flex items-center gap-1 text-small text-text-2 hover:text-text">
              <ArrowLeft size={15} aria-hidden />
              {back.label}
            </Link>
          )}
          <h1 className="truncate text-h1 font-bold">{title}</h1>
          {description && <p className="text-body text-text-2">{description}</p>}
        </div>
      </TopBar>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
