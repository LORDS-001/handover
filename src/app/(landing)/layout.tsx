import type { ReactNode } from "react";
import { Inter_Tight } from "next/font/google";
import { RefCapture } from "@/components/storefront/ref-capture";

/** The landing's display face: a tight neutral grotesk for the big headlines. */
const display = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-display-face",
  display: "swap",
});

/** The landing page sits in a rounded "window" on a soft frame, like an editorial print layout. */
export default function LandingLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${display.variable} min-h-dvh bg-frame md:p-3 xl:p-4`}>
      <div className="overflow-hidden bg-bg md:rounded-[24px]">{children}</div>
      <RefCapture />
    </div>
  );
}
