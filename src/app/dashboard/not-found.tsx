import Link from "next/link";

/** A missing order or product inside the seller dashboard. */
export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-3 py-24 text-center">
      <h1 className="text-h1 font-bold">Not found</h1>
      <p className="max-w-sm text-body text-text-2">That order or product doesn&apos;t exist, or it belongs to another shop.</p>
      <div className="mt-2 flex gap-2">
        <Link href="/dashboard/orders" className="inline-flex h-11 items-center rounded-control bg-accent px-4 font-medium text-on-accent hover:bg-accent-hover">
          Orders
        </Link>
        <Link href="/dashboard/products" className="inline-flex h-11 items-center rounded-control border border-border bg-surface-2 px-4 font-medium hover:bg-border/60">
          Products
        </Link>
      </div>
    </div>
  );
}
