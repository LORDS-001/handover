export default function Loading() {
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 md:grid-cols-2" aria-busy="true" aria-label="Loading product">
      <div className="skeleton aspect-square rounded-card" />
      <div className="flex flex-col gap-4">
        <div className="skeleton h-4 w-24 rounded-full" />
        <div className="skeleton h-9 w-3/4 rounded-full" />
        <div className="skeleton h-12 w-48 rounded-full" />
        <div className="skeleton h-44 rounded-card" />
        <div className="skeleton h-36 rounded-card" />
      </div>
    </div>
  );
}
