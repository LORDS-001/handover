import { PublicFooter, PublicHeader } from "@/components/storefront/public-header";
import { NotFoundContent } from "@/components/storefront/not-found-content";

/** Unknown URLs outside any section. */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main id="main" className="flex-1">
        <NotFoundContent />
      </main>
      <PublicFooter />
    </div>
  );
}
