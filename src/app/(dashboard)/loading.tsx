export default function DashboardLoading() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading workspace data">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-6 w-48 animate-pulse rounded-md bg-[#E6E4DD]" />
          <div className="h-4 w-72 animate-pulse rounded-md bg-[#E6E4DD]/70" />
        </div>
        <div className="h-9 w-28 animate-pulse rounded-md bg-[#E6E4DD]" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse rounded-xl border border-[#E6E4DD] bg-white p-4"
          />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-xl border border-[#E6E4DD] bg-white p-5" />
    </div>
  );
}
