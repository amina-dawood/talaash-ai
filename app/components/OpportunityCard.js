"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FilePenLine,
  FileText,
  FlaskConical,
  Globe2,
  GraduationCap,
  MapPin,
  Mic,
  Share2,
  Sparkles,
  Wallet,
} from "lucide-react";
import { daysLeft as computeDaysLeft } from "@/lib/fallback";

const TYPE_META = {
  scholarship: {
    label: "Scholarship",
    badge: "bg-blue-50 text-blue-700 ring-blue-200",
    Icon: GraduationCap,
  },
  internship: {
    label: "Internship",
    badge: "bg-violet-50 text-violet-700 ring-violet-200",
    Icon: Briefcase,
  },
  conference: {
    label: "Conference",
    badge: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200",
    Icon: Globe2,
  },
  research: {
    label: "Research",
    badge: "bg-cyan-50 text-cyan-800 ring-cyan-200",
    Icon: FlaskConical,
  },
  job: {
    label: "Job",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    Icon: Building2,
  },
  tender: {
    label: "Tender",
    badge: "bg-amber-50 text-amber-800 ring-amber-200",
    Icon: FileText,
  },
};

function formatDeadline(dateStr) {
  if (!dateStr) return "";
  const parts = String(dateStr).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  return new Date(year, month - 1, day).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ScoreRing({ score }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeClass =
    clamped >= 75
      ? "stroke-emerald-500"
      : clamped >= 50
      ? "stroke-violet-600"
      : "stroke-slate-400";
  const textClass =
    clamped >= 75
      ? "text-emerald-700"
      : clamped >= 50
      ? "text-violet-700"
      : "text-slate-700";

  return (
    <div
      className="relative flex h-14 w-14 shrink-0 items-center justify-center"
      aria-label={`Match score ${clamped}%`}
    >
      <svg className="h-14 w-14 -rotate-90" viewBox="0 0 52 52">
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          strokeWidth="4.5"
          className="stroke-slate-100"
        />
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${strokeClass} transition-all duration-300`}
        />
      </svg>
      <span className={`absolute text-xs font-bold tabular-nums ${textClass}`}>
        {clamped}%
      </span>
    </div>
  );
}

function buildIcsContent(item) {
  const parts = String(item.deadline || "").split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [y, m, d] = parts;
  const start = `${y}${String(m).padStart(2, "0")}${String(d).padStart(2, "0")}`;
  const nextDay = new Date(y, m - 1, d + 1);
  const end = `${nextDay.getFullYear()}${String(
    nextDay.getMonth() + 1
  ).padStart(2, "0")}${String(nextDay.getDate()).padStart(2, "0")}`;

  const escapeText = (str) =>
    String(str || "")
      .replace(/\\/g, "\\\\")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,")
      .replace(/\n/g, "\\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TALAASH AI//Opportunity Deadline//EN",
    "BEGIN:VEVENT",
    `UID:talaash-${item.id}-${start}@talaash.ai`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:Deadline: ${escapeText(item.title)}`,
    `DESCRIPTION:${escapeText(
      `${item.org || ""} (${item.country || item.city || ""}) - ${item.url || ""}`
    )}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export default function OpportunityCard({
  item,
  lang = "en",
  isSaved = false,
  onToggleSave,
  onOpenCopilot,
  onOpenInterview,
  onNotifyToast,
}) {
  const [expanded, setExpanded] = useState(false);

  const typeInfo = TYPE_META[item.type] || {
    label: item.type || "Opportunity",
    badge: "bg-slate-100 text-slate-700 ring-slate-200",
    Icon: FileText,
  };
  const TypeIcon = typeInfo.Icon;

  const remaining =
    typeof item.daysLeft === "number"
      ? item.daysLeft
      : computeDaysLeft(item.deadline);

  const deadlinePillClass =
    remaining < 0
      ? "bg-slate-100 text-slate-500"
      : remaining <= 7
      ? "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200"
      : remaining <= 21
      ? "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200"
      : "bg-slate-100 text-slate-700";

  const hasScore = typeof item.score === "number";
  const elig = item.eligibilityReport;

  async function handleShare() {
    const shareTarget = item.url || window.location.href;
    try {
      await navigator.clipboard.writeText(shareTarget);
      onNotifyToast?.("Link copied", "success");
    } catch {
      onNotifyToast?.("Could not copy link", "error");
    }
  }

  function handleDownloadCalendar() {
    const ics = buildIcsContent(item);
    if (!ics) {
      onNotifyToast?.("Invalid deadline date", "error");
      return;
    }
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `talaash-deadline-${item.id}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-violet-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${typeInfo.badge}`}
            >
              <TypeIcon className="h-3 w-3" />
              {typeInfo.label}
            </span>

            {item.funded === "fully-funded" ? (
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                Fully Funded
              </span>
            ) : null}

            {item.mode ? (
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                {item.mode}
              </span>
            ) : null}

            {elig ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                  elig.status === "eligible"
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : "bg-amber-50 text-amber-800 ring-amber-200"
                }`}
              >
                {elig.status === "eligible" ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <AlertTriangle className="h-3 w-3" />
                )}
                {elig.label}
              </span>
            ) : null}
          </div>

          <h3 className="mt-2.5 text-base font-bold leading-snug text-slate-900">
            {item.title}
          </h3>
          <p className="mt-0.5 text-sm font-medium text-slate-600">{item.org}</p>
        </div>

        {hasScore ? <ScoreRing score={item.score} /> : null}
      </div>

      {/* Meta row */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
        {item.city || item.country ? (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {[item.city, item.country && item.country !== item.city ? item.country : null]
              .filter(Boolean)
              .join(", ")}
          </span>
        ) : null}

        {item.stipend ? (
          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
            <Wallet className="h-3.5 w-3.5 text-violet-500" />
            {item.stipend}
          </span>
        ) : null}

        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <span>{formatDeadline(item.deadline)}</span>
          <span className={`rounded-md px-2 py-0.5 font-semibold ${deadlinePillClass}`}>
            {remaining < 0
              ? "Closed"
              : remaining === 0
              ? "Due today"
              : `${remaining} days left`}
          </span>
        </span>
      </div>

      {/* Missing requirements callout */}
      {elig?.missing?.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-amber-800">Missing / Check:</span>
          {elig.missing.map((req) => (
            <span
              key={req}
              className="rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-900 ring-1 ring-inset ring-amber-200"
            >
              {req}
            </span>
          ))}
        </div>
      ) : null}

      {/* AI / Fallback explanation */}
      {item.why ? (
        <div className="mt-3.5 rounded-xl border border-violet-100 bg-violet-50/60 px-3.5 py-2.5">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-violet-700">
            <Sparkles className="h-3.5 w-3.5" />
            {lang === "ur" ? "Yeh aap ke liye kyun" : "Why this fits you"}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-800">{item.why}</p>
        </div>
      ) : null}

      {/* Matched keywords */}
      {Array.isArray(item.matched) && item.matched.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-500">Matched on:</span>
          {item.matched.map((kw) => (
            <span
              key={kw}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {kw}
            </span>
          ))}
        </div>
      ) : null}

      {/* Expandable details */}
      {expanded ? (
        <div className="mt-4 space-y-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-700">
          {item.eligibility ? (
            <div>
              <span className="font-semibold text-slate-900">Eligibility: </span>
              <span>{item.eligibility}</span>
            </div>
          ) : null}
          {item.summary ? (
            <div>
              <span className="font-semibold text-slate-900">Summary: </span>
              <span>{item.summary}</span>
            </div>
          ) : null}
          {Array.isArray(item.requirements) && item.requirements.length > 0 ? (
            <div>
              <span className="font-semibold text-slate-900">Required documents: </span>
              <span>{item.requirements.join(" · ")}</span>
            </div>
          ) : null}
          {item.lastChecked ? (
            <div className="text-[11px] text-slate-400">
              Source checked: {item.lastChecked}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Action bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <span>{expanded ? "Hide details" : "Details"}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                expanded ? "rotate-180" : ""
              }`}
            />
          </button>

          {onOpenCopilot ? (
            <button
              type="button"
              onClick={() => onOpenCopilot(item)}
              className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
            >
              <FilePenLine className="h-3.5 w-3.5" />
              <span>AI Copilot</span>
            </button>
          ) : null}

          {onOpenInterview ? (
            <button
              type="button"
              onClick={() => onOpenInterview(item)}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Mic className="h-3.5 w-3.5" />
              <span>Mock Interview</span>
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleDownloadCalendar}
            title="Add deadline to calendar (.ics)"
            aria-label="Add deadline to calendar"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleShare}
            title="Copy opportunity link"
            aria-label="Share opportunity link"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            aria-pressed={isSaved}
            onClick={() => onToggleSave?.(item)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              isSaved
                ? "border-violet-200 bg-violet-50 text-violet-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${isSaved ? "fill-violet-600" : ""}`}
            />
            <span>{isSaved ? "Tracked" : "Track"}</span>
          </button>

          {item.url ? (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <span>Apply</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
