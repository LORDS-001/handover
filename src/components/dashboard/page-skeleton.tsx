import { PageHeader } from "./page-header";

const SHAPES = {
  table: ["h-[520px]"],
  detail: ["h-28", "h-72"],
  grid: ["h-[420px]"],
  form: ["h-56", "h-80"],
  split: ["h-[460px]"],
} as const;

/**
 * Loading state for a dashboard page. Each page segment has its own so a
 * client navigation between pages shows this at once (instant navigation):
 * the real title, the top bar, and shimmer blocks where data will land.
 */
export function PageSkeleton({
  title,
  back,
  shape = "table",
}: {
  title: string;
  back?: { href: string; label: string };
  shape?: keyof typeof SHAPES;
}) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <PageHeader title={title} back={back} description={<span className="skeleton mt-1 block h-4 w-64 max-w-full rounded-full" />} />
      {SHAPES[shape].map((h, i) => (
        <div key={i} className={`skeleton rounded-card ${h}`} />
      ))}
    </div>
  );
}
