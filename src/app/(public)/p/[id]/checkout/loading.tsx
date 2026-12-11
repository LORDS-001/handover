export default function Loading() {
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-10" aria-busy="true" aria-label="Loading checkout">
      <div className="skeleton h-2 rounded-full" />
      <div className="skeleton h-24 rounded-card" />
      <div className="skeleton h-96 rounded-card" />
    </div>
  );
}
