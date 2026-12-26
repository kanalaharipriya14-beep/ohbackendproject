export const SkeletonCard = () => (
  <div className="animate-pulse rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft">
    <div className="flex items-start justify-between">
      <div className="h-6 w-24 rounded-full bg-slate-700/40" />
      <div className="h-8 w-8 rounded-lg bg-slate-700/40" />
    </div>
    <div className="mt-4 h-5 w-3/4 rounded-md bg-slate-700/40" />
    <div className="mt-2 h-4 w-1/2 rounded-md bg-[rgba(148,163,184,0.12)]" />
    <div className="mt-4 flex gap-2">
      <div className="h-6 w-16 rounded-full bg-[rgba(148,163,184,0.12)]" />
      <div className="h-6 w-16 rounded-full bg-[rgba(148,163,184,0.12)]" />
    </div>
    <div className="mt-5 flex items-center justify-between border-t border-[rgba(148,163,184,0.12)] pt-4">
      <div className="h-4 w-24 rounded bg-slate-700/40" />
      <div className="h-8 w-24 rounded-lg bg-slate-700/40" />
    </div>
  </div>
);

export const SkeletonLoader = ({ count = 6, type = 'card' }) => {
  if (type === 'table') {
    return (
      <div className="animate-pulse space-y-3 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 border-b border-[rgba(148,163,184,0.12)] pb-3 last:border-0">
            <div className="h-4 w-1/3 rounded bg-slate-700/40" />
            <div className="h-4 w-1/5 rounded bg-[rgba(148,163,184,0.12)]" />
            <div className="h-6 w-20 rounded-full bg-slate-700/40" />
            <div className="h-8 w-16 rounded-lg bg-[rgba(148,163,184,0.12)]" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
};

export default SkeletonLoader;
