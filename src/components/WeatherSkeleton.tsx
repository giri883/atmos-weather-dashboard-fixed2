export function WeatherSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading weather forecast"
      className="space-y-8 animate-pulse"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 h-[248px] flex flex-col justify-between">
          <div className="space-y-3">
            <div className="h-7 w-48 bg-slate-200 rounded" />
            <div className="h-4 w-56 bg-slate-100 rounded" />
          </div>
          <div className="h-14 w-32 bg-slate-200 rounded" />
          <div className="h-4 w-full bg-slate-100 rounded" />
        </div>
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="bg-white border border-slate-200 rounded-xl p-5 h-[116px] flex flex-col justify-between"
            >
              <div className="h-3.5 w-16 bg-slate-200 rounded" />
              <div className="h-6 w-24 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="bg-white border border-slate-200 rounded-xl p-5 h-[184px] flex flex-col justify-between"
          >
            <div className="h-5 w-20 bg-slate-200 rounded" />
            <div className="h-8 w-24 bg-slate-200 rounded" />
            <div className="h-3.5 w-full bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
