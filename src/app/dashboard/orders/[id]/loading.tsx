import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function Loading() {
  return <PageSkeleton title="Order" back={{ href: "/dashboard/orders", label: "Orders" }} shape="detail" />;
}
