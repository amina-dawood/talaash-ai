"use client";

import { Clock, Layers, Sparkles, TrendingUp, Wrench } from "lucide-react";

export default function StatsBar({ results, source }) {
  const count = results.length;
  const closingSoon = results.filter(
    (item) => typeof item.daysLeft === "number" && item.daysLeft >= 0 && item.daysLeft <= 7
  ).length;
  const bestScore =
    count > 0
      ? Math.max(...results.map((item) => Number(item.score) || 0))
      : null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <Layers className="h-3.5 w-3.5 text-indigo-600" />
          <span>Matches found</span>
        </div>
        <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
          {count}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <Clock className="h-3.5 w-3.5 text-amber-600" />
          <span>Closing in 7d</span>
        </div>
        <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
          {closingSoon}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
          <span>Best match</span>
        </div>
        <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
          {bestScore !== null ? `${bestScore}%` : "—"}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="text-xs font-medium text-slate-500">Ranking engine</div>
        <div className="mt-1.5">
          {source === "ai" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
              <Sparkles className="h-3 w-3" />
              AI · DNotifier
            </span>
          ) : (
            <span
              title="AI unavailable or timed out — ranked using keyword overlap and location matching."
              className="inline-flex cursor-help items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200"
            >
              <Wrench className="h-3 w-3" />
              Fallback · keyword
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
