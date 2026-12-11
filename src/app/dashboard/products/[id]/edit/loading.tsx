import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function Loading() {
  return <PageSkeleton title="Edit product" back={{ href: "/dashboard/products", label: "Products" }} shape="form" />;
}
