"use client";

import { useMemo, useState } from "react";
import { Globe2 } from "lucide-react";
import OpportunityCard from "@/app/components/OpportunityCard";

const DESTINATIONS = [
  { id: "all", label: "All Destinations", code: "ALL" },
  { id: "Pakistan", label: "Pakistan", code: "PK" },
  { id: "Germany", label: "Germany", code: "DE" },
  { id: "UK", label: "United Kingdom", code: "UK" },
  { id: "USA", label: "United States", code: "US" },
  { id: "Canada", label: "Canada", code: "CA" },
  { id: "Japan", label: "Japan", code: "JP" },
  { id: "South Korea", label: "South Korea", code: "KR" },
  { id: "Switzerland", label: "Switzerland", code: "CH" },
  { id: "Australia", label: "Australia", code: "AU" },
  { id: "Remote", label: "Remote / Global", code: "REM" },
];

export default function GlobalRadar({
  items,
  lang,
  savedIds,
  onToggleSave,
  onOpenCopilot,
  onOpenInterview,
  onNotifyToast,
}) {
  const [country, setCountry] = useState("all");
  const [fundedOnly, setFundedOnly] = useState(false);
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [levelFilter, setLevelFilter] = useState("all");

  const countryCounts = useMemo(() => {
    const map = { all: items.length };
    for (const item of items) {
      const c = item.country || "Pakistan";
      map[c] = (map[c] || 0) + 1;
    }
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (country !== "all" && item.country !== country) return false;
      if (fundedOnly && item.funded !== "fully-funded") return false;
      if (remoteOnly && item.mode !== "remote") return false;
      if (levelFilter !== "all" && item.level !== levelFilter) return false;
      return true;
    });
  }, [items, country, fundedOnly, remoteOnly, levelFilter]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Globe2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Browse by Country &amp; Funding
              </h2>
              <p className="text-xs text-slate-500">
                Showing {filtered.length} open opportunities across destinations.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={fundedOnly}
              onClick={() => setFundedOnly((v) => !v)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                fundedOnly
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Fully Funded
            </button>

            <button
              type="button"
              aria-pressed={remoteOnly}
              onClick={() => setRemoteOnly((v) => !v)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                remoteOnly
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Remote Only
            </button>

            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              aria-label="Filter by academic level"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All Levels</option>
              <option value="undergraduate">Undergraduate</option>
              <option value="graduate">Graduate / MS / PhD</option>
              <option value="fresh-graduate">Fresh Graduate</option>
              <option value="experienced">Experienced</option>
              <option value="vendor">Vendor / Tender</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {DESTINATIONS.map((dest) => {
            const count = countryCounts[dest.id] || 0;
            const active = country === dest.id;
            return (
              <button
                key={dest.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCountry(dest.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                }`}
              >
                <span>{dest.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-white text-slate-500"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No opportunities match these filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setCountry("all");
              setFundedOnly(false);
              setRemoteOnly(false);
              setLevelFilter("all");
            }}
            className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filtered.map((item) => (
            <OpportunityCard
              key={item.id}
              item={item}
              lang={lang}
              isSaved={savedIds.has(String(item.id))}
              onToggleSave={onToggleSave}
              onOpenCopilot={onOpenCopilot}
              onOpenInterview={onOpenInterview}
              onNotifyToast={onNotifyToast}
            />
          ))}
        </div>
      )}
    </div>
  );
}
