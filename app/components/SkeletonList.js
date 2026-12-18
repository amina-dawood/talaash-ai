"use client";

export default function SkeletonList() {
  return (
    <div className="space-y-4">
      {[0, 1, 2, 3].map((idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-2.5">
              <div className="flex gap-2">
                <div className="h-5 w-24 rounded-full bg-slate-200" />
                <div className="h-5 w-16 rounded-full bg-slate-200" />
              </div>
              <div className="h-5 w-3/4 rounded bg-slate-200" />
              <div className="h-4 w-1/3 rounded bg-slate-200" />
            </div>
            <div className="h-14 w-14 shrink-0 rounded-full bg-slate-200" />
          </div>

          <div className="mt-4 flex gap-3">
            <div className="h-4 w-24 rounded bg-slate-200" />
            <div className="h-4 w-28 rounded bg-slate-200" />
            <div className="h-4 w-32 rounded bg-slate-200" />
          </div>

          <div className="mt-4 rounded-xl bg-slate-100 p-3.5 space-y-2">
            <div className="h-3 w-28 rounded bg-slate-200" />
            <div className="h-3.5 w-full rounded bg-slate-200" />
            <div className="h-3.5 w-4/5 rounded bg-slate-200" />
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
            <div className="h-6 w-20 rounded bg-slate-200" />
            <div className="flex gap-2">
              <div className="h-7 w-16 rounded-lg bg-slate-200" />
              <div className="h-7 w-16 rounded-lg bg-slate-200" />
              <div className="h-7 w-20 rounded-lg bg-slate-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
