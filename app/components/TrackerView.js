"use client";

import { useState } from "react";
import {
  Bookmark,
  Calendar,
  ExternalLink,
  FilePenLine,
  LayoutList,
  Mail,
  Mic,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import ScamDetectorView from "@/app/components/ScamDetectorView";
import { daysLeft } from "@/lib/fallback";

const STATUS_OPTIONS = [
  { id: "preparing", label: "Preparing" },
  { id: "applied", label: "Applied" },
  { id: "shortlisted", label: "Shortlisted" },
  { id: "interview", label: "Interview" },
  { id: "accepted", label: "Accepted" },
];

export default function TrackerView({
  savedItems,
  trackerMeta,
  onUpdateMeta,
  onRemoveItem,
  onOpenCopilot,
  onOpenInterview,
  onOpenDigest,
  onNavigate,
  onNotifyToast,
}) {
  const [subTab, setSubTab] = useState("apps"); // apps | scam

  return (
    <div className="space-y-5">
      {/* Clean Sub-Nav Switcher: Applications vs Scam Detector */}
      <div className="bento-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            aria-pressed={subTab === "apps"}
            onClick={() => setSubTab("apps")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              subTab === "apps"
                ? "bg-[#6C47FF] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <LayoutList className="h-3.5 w-3.5" />
            My Applications ({savedItems.length})
          </button>
          <button
            type="button"
            aria-pressed={subTab === "scam"}
            onClick={() => setSubTab("scam")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              subTab === "scam"
                ? "bg-[#6C47FF] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Scam &amp; Authenticity Detector
          </button>
        </div>

        {subTab === "apps" && savedItems.length > 0 ? (
          <button
            type="button"
            onClick={onOpenDigest}
            className="inline-flex items-center gap-2 rounded-xl bg-[#6C47FF] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#5A35F0]"
          >
            <Mail className="h-3.5 w-3.5" />
            Email Tracked Digest
          </button>
        ) : null}
      </div>

      {subTab === "scam" ? (
        <ScamDetectorView onNotifyToast={onNotifyToast} />
      ) : savedItems.length === 0 ? (
        <div className="bento-card rounded-2xl border-dashed px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-[#6C47FF]">
            <Bookmark className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            Your Application Command Center is empty
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Click <strong>Track</strong> on any opportunity in Discover or Global Radar to manage deadlines, document checklists, statuses, and personal notes here.
          </p>
          {onNavigate ? (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate("discover")}
                className="rounded-xl bg-[#6C47FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5A35F0]"
              >
                Go to Discover &amp; Match
              </button>
              <button
                type="button"
                onClick={() => onNavigate("radar")}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Explore Global Radar
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          {savedItems.map((item) => {
            const meta = trackerMeta[item.id] || {
              status: "preparing",
              notes: "",
              checkedDocs: [],
            };
            const remaining = daysLeft(item.deadline);
            const docs =
              Array.isArray(item.requirements) && item.requirements.length > 0
                ? item.requirements
                : ["Updated CV", "Academic Transcript", "Application Form"];
            const completedCount = docs.filter((d) =>
              (meta.checkedDocs || []).includes(d)
            ).length;

            return (
              <div key={item.id} className="bento-card rounded-2xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                        {item.type}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          remaining <= 7
                            ? "bg-red-50 text-red-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        <Calendar className="h-3 w-3" />
                        {item.deadline} (
                        {remaining >= 0 ? `${remaining}d left` : "Closed"})
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="text-xs font-medium text-slate-500">
                      {item.org} · {item.country || item.city}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status for ${item.title}`}
                      value={meta.status}
                      onChange={(e) =>
                        onUpdateMeta(item.id, { ...meta, status: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#6C47FF] focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item)}
                      aria-label={`Remove ${item.title}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 md:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>Document Checklist</span>
                      <span className="text-[#6C47FF] tabular-nums">
                        {completedCount}/{docs.length} ready
                      </span>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {docs.map((doc) => {
                        const checked = (meta.checkedDocs || []).includes(doc);
                        return (
                          <label
                            key={doc}
                            className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const nextDocs = checked
                                  ? (meta.checkedDocs || []).filter(
                                      (d) => d !== doc
                                    )
                                  : [...(meta.checkedDocs || []), doc];
                                onUpdateMeta(item.id, {
                                  ...meta,
                                  checkedDocs: nextDocs,
                                });
                              }}
                              className="h-3.5 w-3.5 rounded border-slate-300 text-[#6C47FF] focus:ring-[#6C47FF]"
                            />
                            <span
                              className={
                                checked ? "line-through text-slate-400" : ""
                              }
                            >
                              {doc}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`notes-${item.id}`}
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Personal Notes &amp; Reminders
                    </label>
                    <textarea
                      id={`notes-${item.id}`}
                      rows={3}
                      value={meta.notes || ""}
                      onChange={(e) =>
                        onUpdateMeta(item.id, { ...meta, notes: e.target.value })
                      }
                      placeholder="e.g. Ask professor for recommendation letter by Friday..."
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#6C47FF] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onOpenCopilot(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-[#6C47FF] hover:bg-violet-100"
                  >
                    <FilePenLine className="h-3.5 w-3.5" />
                    AI Copilot
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInterview(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    Mock Interview
                  </button>
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Official Portal
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
