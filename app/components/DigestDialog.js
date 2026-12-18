"use client";

import { useEffect, useState } from "react";
import { Loader2, Mail, Send, X } from "lucide-react";

const EMAIL_STORAGE_KEY = "talaash.email";

export default function DigestDialog({
  open,
  onClose,
  results,
  profile,
  onNotifyToast,
}) {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(EMAIL_STORAGE_KEY);
      if (saved) setEmail(saved);
    } catch {
      // Ignore storage access errors.
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const previewItems = results.slice(0, 5);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || results.length === 0) return;

    try {
      localStorage.setItem(EMAIL_STORAGE_KEY, trimmed);
    } catch {
      // Ignore storage errors.
    }

    setSending(true);
    try {
      const res = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          results,
          email: trimmed,
          profile: {
            degree: profile.degree,
            city: profile.city,
            skills: profile.skillsList.join(", "),
            interests: profile.interests,
            types: profile.types,
            remoteOk: profile.remoteOk,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotifyToast?.(data?.error || "Failed to send digest.", "error");
        return;
      }
      onNotifyToast?.(
        data.mock ? "Digest sent (mock mode)" : "Digest sent!",
        "success"
      );
      onClose();
    } catch {
      onNotifyToast?.("Failed to send digest.", "error");
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="digest-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-dialog-in w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Mail className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="digest-dialog-title"
                className="text-base font-semibold text-slate-900"
              >
                Send matched digest
              </h2>
              <p className="text-xs text-slate-500">
                Receive your top {results.length} matched opportunities by email.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close digest dialog"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-3">
          {previewItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 text-xs"
            >
              <span className="truncate font-medium text-slate-800">
                {item.title}
              </span>
              <span className="shrink-0 text-slate-500 tabular-nums">
                {item.deadline}
                {typeof item.score === "number" ? ` · ${item.score}%` : ""}
              </span>
            </div>
          ))}
          {results.length > previewItems.length ? (
            <p className="text-[11px] text-slate-500">
              +{results.length - previewItems.length} more included
            </p>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="digest-email"
              className="block text-xs font-medium text-slate-700"
            >
              Email address
            </label>
            <input
              id="digest-email"
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending || !email.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {sending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Send digest
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
