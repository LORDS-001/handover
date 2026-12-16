import { ArrowLeft, CalendarDays } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { formatDate } from "@/lib/time";
import { sellerContext } from "@/server/seller";
import { coreServices } from "@/server/services";
import { AccountMenu } from "./account-menu";
import { AppBar } from "./app-bar";
import { NotificationBell } from "./notification-bell";

/** Date pill, notifications bell and account menu (shared by every dashboard page). */
export async function TopBarActions() {
  const { seller, now } = await sellerContext();
  return (
    <>
      <span className="hidden h-11 items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-small font-medium lg:inline-flex">
        <CalendarDays size={18} strokeWidth={1.75} className="text-text-2" aria-hidden />
        <span className="num">{formatDate(now)}</span>
      </span>
      {seller && <NotificationBell initialUnread={coreServices().inbox.unread(seller.id)} />}
      {seller && <AccountMenu name={seller.display_name} shopSlug={seller.shop_slug} avatarUrl={seller.avatar_url} />}
    </>
  );
}

export function TopBar({ children }: { children: ReactNode }) {
  return (
    <AppBar>
      <div className="min-w-0 flex-1 self-center">{children}</div>
      <div className="flex shrink-0 items-center gap-2">
        <Suspense fallback={<span className="skeleton size-11 rounded-full" aria-hidden />}>
          <TopBarActions />
        </Suspense>
        <ThemeToggle className="hidden sm:inline-flex" />
      </div>
    </AppBar>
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
    // No box on phones (contents), so the sticky app bar spans the whole page, not just this header.
    <div className="contents md:flex md:flex-col md:gap-4">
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
