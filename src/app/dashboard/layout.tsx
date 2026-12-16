import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { BottomTabs, Sidebar } from "@/components/dashboard/sidebar";
import { CountBadge } from "@/components/ui/chips";
import { attentionCounts, currentSeller } from "@/server/dashboard";
import { database } from "@/server/services";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · Handover" } };

/** Orders waiting for handover. Streams in; the shell renders without it. */
async function OrdersBadge() {
  const db = await database();
  const seller = await currentSeller();
  if (!seller) return null;
  const { awaitingHandover } = attentionCounts(db, seller.id);
  return (
    <>
      <CountBadge count={awaitingHandover} />
      {awaitingHandover > 0 && <span className="sr-only">{awaitingHandover} {awaitingHandover === 1 ? "order" : "orders"} waiting for handover</span>}
    </>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const badge = (
    <Suspense fallback={null}>
      <OrdersBadge />
    </Suspense>
  );
  return (
    <div className="min-h-dvh bg-bg md:p-4 xl:p-6">
      {/* The "app window" (design.md §4: 24 radius). */}
      <div className="flex min-h-dvh bg-bg md:min-h-[calc(100dvh-2rem)] md:overflow-hidden md:bg-surface md:rounded-window md:shadow-2 xl:min-h-[calc(100dvh-3rem)] dark:md:border dark:md:border-border">
        <Sidebar ordersBadge={badge} />
        <main id="main" className="min-w-0 flex-1 px-4 pb-32 pt-2 md:px-8 md:pb-8 md:pt-7">
          <Suspense fallback={null}>
            <DemoBanner />
          </Suspense>
          {children}
        </main>
      </div>
      <BottomTabs ordersBadge={badge} />
    </div>
  );
}
