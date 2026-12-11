import Link from "next/link";

export function NoShop() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border px-6 py-16 text-center">
      <p className="text-h2 font-bold">No shop yet</p>
      <p className="max-w-sm text-body text-text-2">YouCreate your shop to start selling, or load the demo data with npm run seed:demo.apos;re signed in. Set up your shop to start selling: it takes about a minute.</p>
      <Link href="/onboarding" className="mt-2 font-medium text-accent-ink hover:underline">Set up your shop</Link>
    </div>
  );
}
