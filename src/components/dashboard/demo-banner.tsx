import { Store } from "lucide-react";
import Link from "next/link";
import { isDemoSeller } from "@/lib/demo";
import { currentSeller } from "@/server/dashboard";

/** Shown across the dashboard while someone is trying the shared demo shop. */
export async function DemoBanner() {
  const seller = await currentSeller();
  if (!seller || !isDemoSeller(seller.id)) return null;
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-card bg-accent-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-2.5 text-small text-text">
        <Store size={18} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
        <span>
          <strong className="font-semibold">You&apos;re in the demo shop.</strong> Everyone trying Handover shares it. Add a product, share its link, pay
          for it from the demo wallet and scan the code. Cash-out and shop settings are
          turned off, and buyers&apos; contact details are hidden.
        </span>
      </p>
      <Link
        href="/signup"
        className="shrink-0 self-start rounded-control bg-accent px-3.5 py-2 text-small font-semibold text-on-accent hover:bg-accent-hover sm:self-center"
      >
        Create your own shop
      </Link>
    </div>
  );
}
