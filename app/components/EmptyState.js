"use client";

import { Bookmark, FilterX, Search, Sparkles } from "lucide-react";

export default function EmptyState({
  variant = "before-search",
  appliedTypes = [],
  onClearTypeFilter,
  onResetFilters,
}) {
  if (variant === "no-saved") {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <Bookmark className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-sm font-semibold text-slate-900">
          No saved opportunities yet
        </h3>
        <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
          Click Save on any scholarship, internship, job, or tender card to
          keep it bookmarked here.
        </p>
      </div>
    );
  }

  if (variant === "no-filtered") {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
          <FilterX className="h-5 w-5" />
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-900">
          No items match your current toolbar filter
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Try clearing your search text or switching back to All types.
        </p>
        {onResetFilters ? (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 inline-flex items-center rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            Reset toolbar filters
          </button>
        ) : null}
      </div>
    );
  }

  if (variant === "no-results") {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <Search className="h-5 w-5" />
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-900">
          No open opportunities matched right now
        </h3>
        {appliedTypes.length > 0 ? (
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Active type filter:{" "}
            <span className="font-semibold text-slate-700">
              {appliedTypes.join(", ")}
            </span>
            . Try clearing the type filter to search across all opportunities.
          </p>
        ) : (
          <p className="mt-1 text-xs text-slate-500">
            Try adding broader skills or toggling remote/other cities.
          </p>
        )}
        {onClearTypeFilter && appliedTypes.length > 0 ? (
          <button
            type="button"
            onClick={onClearTypeFilter}
            className="mt-4 inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            Clear type filter &amp; search again
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-xs">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
        <Sparkles className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">
        Fill in your profile and click &ldquo;Find matches&rdquo;
      </h3>
      <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
        We&rsquo;ll filter by your opportunity type, rank open listings with
        DNotifier AI, and explain why each match fits you.
      </p>
    </div>
  );
}
