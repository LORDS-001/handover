export default function Loading() {
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-10" aria-busy="true" aria-label="Loading your order">
      <div className="skeleton h-5 w-40 rounded-full" />
      <div className="skeleton h-[560px] rounded-window" />
      <div className="skeleton h-20 rounded-card" />
    </div>
  );
}
