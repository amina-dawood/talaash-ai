"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";

export default function Toast({ toast }) {
  if (!toast) return null;
  const isError = toast.type === "error";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-toast-in fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg sm:left-auto sm:right-5 sm:translate-x-0 ${
        isError ? "bg-red-600" : "bg-slate-900"
      }`}
    >
      {isError ? (
        <AlertCircle className="h-4 w-4 shrink-0" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
      )}
      <span>{toast.message}</span>
    </div>
  );
}
