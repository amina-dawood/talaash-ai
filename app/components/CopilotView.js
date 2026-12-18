"use client";

import { useState } from "react";
import {
  CheckSquare,
  Copy,
  Download,
  Edit3,
  Eye,
  FilePenLine,
  FileText,
  Loader2,
  Mail,
  Sparkles,
} from "lucide-react";
import { downloadAsDocx, downloadAsPdf } from "@/lib/exportDoc";

const MODES = [
  { id: "cv_tailor", label: "Tailored CV", Icon: FileText },
  { id: "sop", label: "SOP / Motivation", Icon: FilePenLine },
  { id: "email", label: "Cold Email", Icon: Mail },
  { id: "checklist", label: "Document Checklist", Icon: CheckSquare },
];

function renderInlineBold(text) {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedDraft({ text }) {
  const lines = String(text || "").split(/\r?\n/);
  return (
    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-2xs">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1.5" />;
        if (/^#\s+/.test(trimmed)) {
          return (
            <h3 key={idx} className="text-xl font-bold tracking-tight text-slate-900">
              {trimmed.replace(/^#\s+/, "")}
            </h3>
          );
        }
        if (/^#{2,3}\s+/.test(trimmed)) {
          return (
            <h4
              key={idx}
              className="border-b border-slate-100 pb-1 pt-2 text-sm font-bold uppercase tracking-wide text-slate-900"
            >
              {trimmed.replace(/^#{2,3}\s+/, "")}
            </h4>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
              <p className="flex-1">
                {renderInlineBold(trimmed.replace(/^[-*•]\s+/, ""))}
              </p>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="font-semibold text-indigo-600">{match[1]}</span>
              <p className="flex-1">{renderInlineBold(match[2])}</p>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(trimmed)}</p>;
      })}
    </div>
  );
}

export default function CopilotView({
  allItems,
  selectedItem,
  onSelectItem,
  profile,
  user,
  lang,
  draftsByKey,
  onSaveDraft,
  onNotifyToast,
}) {
  const [mode, setMode] = useState("cv_tailor");
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);

  const activeItem = selectedItem || allItems[0] || null;
  const draftKey = activeItem ? `${activeItem.id}:${mode}` : "";
  const activeEntry = draftKey ? draftsByKey?.[draftKey] : null;
  const draft = activeEntry?.content || "";
  const source = activeEntry?.source || null;

  const activeModeLabel =
    MODES.find((m) => m.id === mode)?.label || "Document";

  async function generateDraft(targetMode = mode) {
    if (!activeItem) return;
    setLoading(true);
    setEditing(false);
    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: targetMode,
          item: activeItem,
          lang,
          profile: {
            name: user?.name || "",
            degree: profile.degree,
            city: profile.city,
            cgpa: profile.cgpa,
            ielts: profile.ielts,
            skills: profile.skillsList.join(", "),
            interests: profile.interests,
            cvSummary: profile.cvSummary,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotifyToast?.(data?.error || "Failed to generate draft.", "error");
        return;
      }
      onSaveDraft?.(`${activeItem.id}:${targetMode}`, {
        content: data.content || "",
        source: data.source || "ai",
      });
    } catch {
      onNotifyToast?.("Copilot request failed.", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft);
      onNotifyToast?.("Copied to clipboard", "success");
    } catch {
      onNotifyToast?.("Could not copy text", "error");
    }
  }

  function handleDownloadPdf() {
    if (!draft || !activeItem) return;
    downloadAsPdf(draft, `talaash-${mode}-${activeItem.id}.pdf`);
    onNotifyToast?.("Downloaded PDF", "success");
  }

  async function handleDownloadDocx() {
    if (!draft || !activeItem) return;
    try {
      await downloadAsDocx(draft, `talaash-${mode}-${activeItem.id}.docx`);
      onNotifyToast?.("Downloaded Word (.docx)", "success");
    } catch {
      onNotifyToast?.("Could not generate DOCX", "error");
    }
  }

  return (
    <div className="space-y-6">
      {/* Clean Opportunity Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1">
            <label
              htmlFor="copilot-opportunity"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Target Opportunity
            </label>
            <select
              id="copilot-opportunity"
              value={activeItem?.id || ""}
              onChange={(e) => {
                const found = allItems.find((i) => String(i.id) === e.target.value);
                if (found) {
                  onSelectItem?.(found);
                  setEditing(false);
                }
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {allItems.map((item) => (
                <option key={item.id} value={item.id}>
                  [{item.type.toUpperCase()}] {item.title} — {item.org} ({item.country || item.city})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={loading || !activeItem}
            onClick={() => generateDraft(mode)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating {activeModeLabel}...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate {activeModeLabel}
              </>
            )}
          </button>
        </div>

        {/* Clean Segmented Document Tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
          {MODES.map(({ id, label, Icon }) => {
            const active = mode === id;
            const hasSaved = Boolean(
              activeItem && draftsByKey?.[`${activeItem.id}:${id}`]?.content
            );
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setMode(id);
                  setEditing(false);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                {hasSaved ? (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      active ? "bg-emerald-400" : "bg-emerald-500"
                    }`}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Document Workspace */}
      {draft ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
              {source === "ai" ? "Generated by DNotifier AI" : "Smart Template"} ·{" "}
              {activeModeLabel}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {editing ? (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </>
                ) : (
                  <>
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5 text-red-600" />
                PDF
              </button>
              <button
                type="button"
                onClick={handleDownloadDocx}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5 text-blue-600" />
                DOCX
              </button>
            </div>
          </div>

          {editing ? (
            <textarea
              rows={18}
              value={draft}
              onChange={(e) =>
                onSaveDraft?.(draftKey, { content: e.target.value, source })
              }
              className="w-full rounded-xl border border-slate-200 bg-white p-5 font-sans text-sm leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          ) : (
            <FormattedDraft text={draft} />
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <FileText className="mx-auto h-9 w-9 text-slate-400" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            No {activeModeLabel} generated yet for this opportunity
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Click <strong>Generate {activeModeLabel}</strong> above to create a
            personalized document grounded in your profile, ready to download as{" "}
            <strong>.pdf</strong> or <strong>.docx</strong>.
          </p>
        </div>
      )}
    </div>
  );
}
