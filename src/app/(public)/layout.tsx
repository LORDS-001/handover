import type { ReactNode } from "react";
import { PublicFooter, PublicHeader } from "@/components/storefront/public-header";
import { RefCapture } from "@/components/storefront/ref-capture";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <PublicFooter />
      <RefCapture />
    </div>
  );
}
