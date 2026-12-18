"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";

/**
 * Reusable browser Web Speech API dictation button (gracefully degrades if unsupported).
 */
export default function VoiceButton({
  onTranscript,
  onNotifyToast,
  lang = "en-US",
  label = "Speak",
  className = "",
}) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors.
      }
    };
  }, []);

  function toggleListening() {
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors.
      }
      setListening(false);
      return;
    }

    const SpeechRec =
      typeof window !== "undefined"
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null;

    if (!SpeechRec) {
      onNotifyToast?.(
        "Voice input requires Chrome or Edge browser support.",
        "error"
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = lang;
      rec.interimResults = false;
      rec.continuous = false;

      rec.onstart = () => setListening(true);
      rec.onend = () => setListening(false);
      rec.onerror = (event) => {
        setListening(false);
        if (event.error !== "no-speech" && event.error !== "aborted") {
          onNotifyToast?.(`Microphone error: ${event.error}`, "error");
        }
      };
      rec.onresult = (event) => {
        const transcript = Array.from(event.results || [])
          .map((r) => r[0]?.transcript || "")
          .join(" ")
          .trim();
        if (transcript) {
          onTranscript?.(transcript);
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      setListening(false);
      onNotifyToast?.("Could not start microphone.", "error");
    }
  }

  return (
    <button
      type="button"
      onClick={toggleListening}
      aria-pressed={listening}
      title={listening ? "Stop voice input" : "Speak using your microphone"}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-violet-500 ${
        listening
          ? "animate-pulse border-red-300 bg-red-50 text-red-700"
          : "border-slate-200 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
      } ${className}`}
    >
      {listening ? (
        <>
          <MicOff className="h-3.5 w-3.5" />
          <span>Listening...</span>
        </>
      ) : (
        <>
          <Mic className="h-3.5 w-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
