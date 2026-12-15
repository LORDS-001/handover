import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { sessionEmail } from "@/server/auth";

function SignedOutLinks() {
  return (
    <>
      <Link href="/login" className="hidden h-10 items-center rounded-control px-3 text-body font-medium text-text-2 hover:text-text sm:inline-flex">
        Log in
      </Link>
      <Link
        href="/signup"
        className="inline-flex h-10 items-center rounded-control bg-ink px-4 text-body font-medium text-on-ink transition-opacity hover:opacity-90"
      >
        Start selling
      </Link>
    </>
  );
}

/** A signed-in seller looking at their own shop page needs a way back, not "Log in". */
async function AccountLinks() {
  if (!(await sessionEmail())) return <SignedOutLinks />;
  return (
    <Link
      href="/dashboard"
      className="inline-flex h-10 items-center rounded-control bg-ink px-4 text-body font-medium text-on-ink transition-opacity hover:opacity-90"
    >
      Dashboard
    </Link>
  );
}

const PhoneLogin = () => (
  <Link href="/login" className="rounded-full px-3 py-1.5 text-text-2 hover:bg-surface-2">Log in</Link>
);

async function PhoneAccountLink() {
  return (await sessionEmail()) ? null : <PhoneLogin />;
}

/** Storefront header: buyer pages are mobile-first (design.md §12). */
export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/85 backdrop-blur print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Logo />
          <nav aria-label="Main" className="hidden items-center gap-6 text-body text-text-2 md:flex">
            <Link href="/discover" className="hover:text-text">Discover</Link>
            <Link href="/#how" className="hover:text-text">How it works</Link>
            <Link href="/#sellers" className="hover:text-text">For sellers</Link>
            <Link href="/proof" className="hover:text-text">Live payments</Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />
          <Suspense fallback={<SignedOutLinks />}>
            <AccountLinks />
          </Suspense>
        </div>
      </div>
      <nav aria-label="Main" className="flex gap-1 overflow-x-auto whitespace-nowrap border-t border-border px-4 py-2 text-small md:hidden">
        <Link href="/discover" className="rounded-full px-3 py-1.5 text-text-2 hover:bg-surface-2">Discover</Link>
        <Link href="/#how" className="rounded-full px-3 py-1.5 text-text-2 hover:bg-surface-2">How it works</Link>
        <Suspense fallback={<PhoneLogin />}>
          <PhoneAccountLink />
        </Suspense>
      </nav>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-20 border-t border-border print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="flex max-w-sm flex-col gap-2">
          <Logo />
          <p className="text-small text-text-2">
            The social marketplace where no one else holds your money. Payments run on Fiber Network.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-small">
          <Link href="/discover" className="text-text-2 hover:text-text">Discover</Link>
          <Link href="/signup" className="text-text-2 hover:text-text">Start selling</Link>
          <Link href="/#how" className="text-text-2 hover:text-text">How it works</Link>
          <Link href="/#faq" className="text-text-2 hover:text-text">Questions</Link>
          <Link href="/proof" className="text-text-2 hover:text-text">Live payments</Link>
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pb-8 sm:px-6">
        <p className="text-caption text-text-3">Testnet preview. Payments use test funds; naira values use a fixed demo rate.</p>
        {/* Phones have no room for the toggle in the header. */}
        <ThemeToggle className="inline-flex sm:hidden" />
      </div>
    </footer>
  );
}
