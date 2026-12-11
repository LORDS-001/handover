import Link from "next/link";

export function NotFoundContent() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-3 px-4 py-24 text-center">
      <p className="mono text-small text-text-2">404</p>
      <h1 className="text-h1 font-bold">We can&apos;t find that page</h1>
      <p className="text-body text-text-2">The link may be old, or the seller may have taken the item down.</p>
      <div className="mt-3 flex gap-2">
        <Link href="/discover" className="inline-flex h-11 items-center rounded-control bg-accent px-4 font-medium text-on-accent hover:bg-accent-hover">
          Browse shops
        </Link>
        <Link href="/" className="inline-flex h-11 items-center rounded-control border border-border bg-surface-2 px-4 font-medium hover:bg-border/60">
          Home
        </Link>
      </div>
    </div>
  );
}
