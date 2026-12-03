export function LoadingState() {
  return (
    <div className="grid gap-5 lg:grid-cols-2" aria-busy="true" aria-live="polite">
      <div className="panel p-4">
        <div className="skeleton mb-3 h-4 w-24" />
        {Array.from({ length: 9 }).map((_, i) => (
          <div
            key={i}
            className="skeleton mb-2 h-3"
            style={{ width: 60 + ((i * 13) % 40) + "%" }}
          />
        ))}
      </div>
      <div className="panel p-4">
        <div className="skeleton mb-4 h-3 w-16" />
        <div className="skeleton mb-6 h-9 w-full" />
        <div className="skeleton mb-3 h-3 w-24" />
        <div className="skeleton h-20 w-40" />
      </div>
      <span className="t-sm muted lg:col-span-2">Loading the plan and its measured steps...</span>
    </div>
  );
}
