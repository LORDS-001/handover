import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AppFit } from "@/components/app-fit";
import { AppWindow } from "@/components/app-window";
import { ThemeProvider } from "@/components/theme-provider";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

/*
 * design.md §3 calls for Satoshi. Until its Fontshare licence is checked and the
 * .woff2 files are in src/app/fonts/, Plus Jakarta Sans stands in (the doc's
 * listed fallback). To switch: replace this with next/font/local and keep
 * `variable: "--font-sans-face"`.
 */
const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-sans-face",
  display: "swap",
});

const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono-face",
  display: "swap",
});

export const metadata: Metadata = {
  // Share links and preview images need absolute URLs. APP_URL is read when the app is built.
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "Handover — pay with protection", template: "%s · Handover" },
  description:
    "Buy from social sellers with protection. Your money is locked until you show your code at handover, and returned if the handover doesn't happen.",
  applicationName: "Handover",
  appleWebApp: { capable: true, title: "Handover", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F3F4F7" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0C11" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // next-themes sets the theme class before first paint, so the server markup differs.
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <AppFit />
        <ThemeProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
        <AppWindow />
      </body>
    </html>
  );
}
