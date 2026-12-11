import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function Loading() {
  return <PageSkeleton title="Add product" back={{ href: "/dashboard/products", label: "Products" }} shape="form" />;
}
