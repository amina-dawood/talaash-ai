"use client";

import { Mail, Search } from "lucide-react";

const FILTER_TYPES = [
  { id: "all", label: "All" },
  { id: "scholarship", label: "Scholarships" },
  { id: "internship", label: "Internships" },
  { id: "conference", label: "Conferences" },
  { id: "research", label: "Research" },
  { id: "job", label: "Jobs" },
  { id: "tender", label: "Tenders" },
];

export default function ResultsToolbar({
  query,
  setQuery,
  activeType,
  setActiveType,
  typeCounts,
  sortBy,
  setSortBy,
  showScoreSort = true,
  showDigestButton = false,
  digestDisabled = false,
  onOpenDigest,
}) {
  const totalCount = Object.values(typeCounts || {}).reduce((a, b) => a + b, 0);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, organization, or country..."
            aria-label="Filter results"
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="sr-only">
            Sort opportunities
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
          >
            {showScoreSort ? <option value="score">Best match</option> : null}
            <option value="deadline-asc">Deadline soonest</option>
            <option value="deadline-desc">Most days left</option>
          </select>

          {showDigestButton ? (
            <button
              type="button"
              disabled={digestDisabled}
              onClick={onOpenDigest}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Send digest</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {FILTER_TYPES.map((t) => {
          const count = t.id === "all" ? totalCount : typeCounts?.[t.id] || 0;
          const active = activeType === t.id;
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={active}
              onClick={() => setActiveType(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                active
                  ? "bg-violet-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`rounded-full px-1.5 text-[10px] tabular-nums ${
                  active ? "bg-violet-500 text-white" : "bg-white text-slate-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
