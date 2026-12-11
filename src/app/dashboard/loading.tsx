/** Shared skeleton for every dashboard page while its data streams in (design.md §9). */
export default function Loading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <span className="skeleton h-7 w-56 rounded-full" />
          <span className="skeleton h-4 w-72 max-w-full rounded-full" />
        </div>
        <span className="skeleton size-11 rounded-full" />
      </div>
      <div className="skeleton h-28 rounded-card" />
      <div className="skeleton h-[420px] rounded-card" />
    </div>
  );
}
