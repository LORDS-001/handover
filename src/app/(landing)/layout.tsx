import type { ReactNode } from "react";
import { RefCapture } from "@/components/storefront/ref-capture";

/** The landing page sits in a rounded "window" on a soft frame, like an editorial print layout. */
export default function LandingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-frame md:p-3 xl:p-4">
      <div className="overflow-hidden bg-bg md:rounded-[24px]">{children}</div>
      <RefCapture />
    </div>
  );
}
