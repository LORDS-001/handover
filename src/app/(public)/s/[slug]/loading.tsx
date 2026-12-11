export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6" aria-busy="true" aria-label="Loading shop">
      <div className="skeleton -mx-4 h-36 sm:mx-0 sm:mt-6 sm:h-48 sm:rounded-card" />
      <div className="-mt-12 flex flex-col gap-4 sm:px-6">
        <div className="skeleton size-24 rounded-full ring-4 ring-bg" />
        <div className="skeleton h-8 w-64 rounded-full" />
        <div className="skeleton h-4 w-96 max-w-full rounded-full" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="skeleton h-20 rounded-stat" />
          ))}
        </div>
      </div>
    </div>
  );
}
