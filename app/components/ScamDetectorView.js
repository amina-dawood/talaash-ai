"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";

export default function ScamDetectorView({ onNotifyToast }) {
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);

  async function runCheck(overrideUrl, overrideText) {
    const targetUrl = overrideUrl !== undefined ? overrideUrl : url;
    const targetText = overrideText !== undefined ? overrideText : text;
    if (!targetUrl.trim() && targetText.trim().length < 15) {
      onNotifyToast?.("Paste an opportunity URL or description first.", "error");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl, text: targetText }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotifyToast?.(data?.error || "Trust check failed.", "error");
        return;
      }
      setReport(data.report);
    } catch {
      onNotifyToast?.("Could not run trust check.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Verify Opportunity Authenticity
              </h2>
              <p className="text-xs text-slate-500">
                Checks HTTPS, domain authority, payment red flags, and DNotifier AI risk signals.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const u = "https://www.daad.de/rise/en/";
                const t =
                  "DAAD RISE Worldwide summer research internship in Germany. Fully funded monthly stipend and travel grant. Apply via official DAAD portal.";
                setUrl(u);
                setText(t);
                runCheck(u, t);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Sample Official Link
            </button>
            <button
              type="button"
              onClick={() => {
                const u = "http://bit.ly/free-europe-visa-2027";
                const t =
                  "100% guaranteed Europe scholarship visa! No documents needed. Send PKR 15,000 processing fee via JazzCash and DM on WhatsApp only for urgent slot today.";
                setUrl(u);
                setText(t);
                runCheck(u, t);
              }}
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
            >
              Sample Scam Ad
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="verify-url"
            className="block text-xs font-semibold text-slate-700"
          >
            Opportunity URL (optional)
          </label>
          <input
            id="verify-url"
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label
            htmlFor="verify-text"
            className="block text-xs font-semibold text-slate-700"
          >
            Advertisement / Email / Post Text
          </label>
          <textarea
            id="verify-text"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste the scholarship or internship announcement text here..."
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => runCheck()}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              Run Trust Check
            </>
          )}
        </button>
      </div>

      {report ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              {report.confidence === "High" ? (
                <ShieldCheck className="h-7 w-7 text-emerald-600" />
              ) : report.confidence === "Medium" ? (
                <AlertTriangle className="h-7 w-7 text-amber-500" />
              ) : (
                <ShieldAlert className="h-7 w-7 text-red-600" />
              )}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Opportunity Trust Report
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  {report.confidence} Confidence
                </h3>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
              {report.disclaimer}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-slate-800">
            {report.summary}
          </p>
          {report.advice ? (
            <p className="rounded-xl bg-indigo-50 px-3.5 py-2.5 text-xs font-medium text-indigo-900">
              Recommended Next Step: {report.advice}
            </p>
          ) : null}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {report.checks?.map((chk, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3"
              >
                {chk.status === "pass" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : chk.status === "warn" ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                )}
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    {chk.label}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    {chk.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
