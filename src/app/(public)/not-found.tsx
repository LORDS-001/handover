import { NotFoundContent } from "@/components/storefront/not-found-content";

/** Missing shop, product or order: renders inside the public layout (header and footer already there). */
export default function NotFound() {
  return <NotFoundContent />;
}
