"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";

export default function InterviewView({
  allItems,
  selectedItem,
  onSelectItem,
  profile,
  lang,
  onNotifyToast,
}) {
  // Filter out tenders (not student interviews) unless explicitly selected
  const interviewItems = useMemo(() => {
    const filtered = allItems.filter((i) => i.type !== "tender");
    return filtered.length > 0 ? filtered : allItems;
  }, [allItems]);

  const activeItem =
    selectedItem && selectedItem.type !== "tender"
      ? selectedItem
      : interviewItems[0] || null;

  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [talkActive, setTalkActive] = useState(false);
  const [voiceState, setVoiceState] = useState("idle"); // idle | speaking | listening | thinking
  const [muted, setMuted] = useState(false);
  const [liveCaption, setLiveCaption] = useState("");
  const [typedAnswer, setTypedAnswer] = useState("");
  const [transcript, setTranscript] = useState([]); // [{ role: 'ai' | 'user', text, evaluation? }]
  const [loadingStart, setLoadingStart] = useState(false);

  const talkActiveRef = useRef(false);
  const mutedRef = useRef(false);
  const questionsRef = useRef([]);
  const currentIdxRef = useRef(0);
  const recognitionRef = useRef(null);
  const transcriptEndRef = useRef(null);

  useEffect(() => {
    talkActiveRef.current = talkActive;
  }, [talkActive]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);

  useEffect(() => {
    currentIdxRef.current = currentIdx;
  }, [currentIdx]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript, liveCaption]);

  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, []);

  function stopAllAudio() {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore cleanup errors.
    }
    recognitionRef.current = null;
  }

  function speakText(text, onDone) {
    if (
      mutedRef.current ||
      typeof window === "undefined" ||
      !window.speechSynthesis
    ) {
      onDone?.();
      return;
    }

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = 1.02;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /natural|google us english|aria|jenny/i.test(v.name)) ||
      voices.find((v) => v.lang?.startsWith("en"));
    if (preferred) utter.voice = preferred;

    utter.onstart = () => setVoiceState("speaking");
    utter.onend = () => {
      setVoiceState("idle");
      onDone?.();
    };
    utter.onerror = () => {
      setVoiceState("idle");
      onDone?.();
    };

    setVoiceState("speaking");
    window.speechSynthesis.speak(utter);
  }

  function startListeningForAnswer() {
    if (!talkActiveRef.current) return;
    const SpeechRec =
      typeof window !== "undefined"
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null;

    if (!SpeechRec) {
      setVoiceState("idle");
      onNotifyToast?.(
        "Voice recognition requires Chrome or Edge — you can still type below!",
        "error"
      );
      return;
    }

    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }

    const rec = new SpeechRec();
    rec.lang = lang === "ur" ? "ur-PK" : "en-US";
    rec.interimResults = true;
    rec.continuous = false;

    let finalText = "";

    rec.onstart = () => {
      setVoiceState("listening");
      setLiveCaption("");
    };

    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) {
          finalText += (finalText ? " " : "") + piece.trim();
        } else {
          interim += piece;
        }
      }
      setLiveCaption((finalText + " " + interim).trim());
    };

    rec.onerror = (event) => {
      setVoiceState("idle");
      if (event.error !== "no-speech" && event.error !== "aborted") {
        onNotifyToast?.(`Microphone: ${event.error}`, "error");
      }
    };

    rec.onend = () => {
      recognitionRef.current = null;
      const captured = finalText.trim();
      setLiveCaption("");
      if (captured && talkActiveRef.current) {
        submitAnswer(captured);
      } else {
        setVoiceState("idle");
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setVoiceState("idle");
    }
  }

  async function startTalkSession() {
    if (!activeItem) return;
    stopAllAudio();
    setLoadingStart(true);
    setTranscript([]);
    setCurrentIdx(0);

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "questions",
          item: activeItem,
          lang,
          profile: {
            degree: profile.degree,
            skills: profile.skillsList.join(", "),
            interests: profile.interests,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.questions?.length) {
        onNotifyToast?.(data?.error || "Could not start interview.", "error");
        return;
      }

      const qs = data.questions;
      setQuestions(qs);
      questionsRef.current = qs;
      setCurrentIdx(0);
      currentIdxRef.current = 0;
      setTalkActive(true);
      talkActiveRef.current = true;

      const intro = `Welcome to your mock interview for ${activeItem.title}. Question 1: ${qs[0].question}`;
      setTranscript([
        {
          role: "ai",
          tag: `Question 1 of ${qs.length} · ${qs[0].focus}`,
          text: qs[0].question,
        },
      ]);

      speakText(intro, () => {
        if (talkActiveRef.current) {
          startListeningForAnswer();
        }
      });
    } catch {
      onNotifyToast?.("Could not connect to Interview Coach.", "error");
    } finally {
      setLoadingStart(false);
    }
  }

  function endTalkSession() {
    setTalkActive(false);
    talkActiveRef.current = false;
    setVoiceState("idle");
    setLiveCaption("");
    stopAllAudio();
  }

  async function submitAnswer(answerText) {
    const cleanAnswer = String(answerText || "").trim();
    const qs = questionsRef.current;
    const idx = currentIdxRef.current;
    const currentQ = qs[idx];
    if (!cleanAnswer || !currentQ || !activeItem) return;

    stopAllAudio();
    setTypedAnswer("");
    setVoiceState("thinking");

    setTranscript((prev) => [...prev, { role: "user", text: cleanAnswer }]);

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "evaluate",
          item: activeItem,
          question: currentQ.question,
          answer: cleanAnswer,
          lang,
          profile: {
            degree: profile.degree,
            skills: profile.skillsList.join(", "),
            interests: profile.interests,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.evaluation) {
        setVoiceState("idle");
        onNotifyToast?.(data?.error || "Evaluation failed.", "error");
        return;
      }

      const ev = data.evaluation;
      const nextIdx = idx + 1;
      const hasNext = nextIdx < qs.length;

      setTranscript((prev) => [
        ...prev,
        {
          role: "ai",
          tag: `Coach Feedback · Score ${ev.score}/10`,
          text: ev.spokenReply || `Score ${ev.score}/10. ${ev.missing || ""}`,
          evaluation: ev,
        },
      ]);

      if (hasNext) {
        const nextQ = qs[nextIdx];
        setCurrentIdx(nextIdx);
        currentIdxRef.current = nextIdx;

        setTranscript((prev) => [
          ...prev,
          {
            role: "ai",
            tag: `Question ${nextIdx + 1} of ${qs.length} · ${nextQ.focus}`,
            text: nextQ.question,
          },
        ]);

        const spokenSequence = `${ev.spokenReply || ""} Now for question ${nextIdx + 1}: ${nextQ.question}`;
        speakText(spokenSequence, () => {
          if (talkActiveRef.current) {
            startListeningForAnswer();
          }
        });
      } else {
        const wrapUp = `${ev.spokenReply || ""} Great job completing all ${qs.length} questions for ${activeItem.title}! Review your STAR rewrites below.`;
        setTranscript((prev) => [
          ...prev,
          {
            role: "ai",
            tag: "Interview Complete",
            text: `Great job completing all ${qs.length} questions for ${activeItem.title}! Review your STAR rewrites above.`,
          },
        ]);
        speakText(wrapUp, () => {
          setTalkActive(false);
          talkActiveRef.current = false;
          setVoiceState("idle");
        });
      }
    } catch {
      setVoiceState("idle");
      onNotifyToast?.("Evaluation request failed.", "error");
    }
  }

  function handleSkipQuestion() {
    const qs = questionsRef.current;
    const nextIdx = currentIdxRef.current + 1;
    if (nextIdx >= qs.length) {
      endTalkSession();
      return;
    }
    stopAllAudio();
    const nextQ = qs[nextIdx];
    setCurrentIdx(nextIdx);
    currentIdxRef.current = nextIdx;
    setTranscript((prev) => [
      ...prev,
      {
        role: "ai",
        tag: `Question ${nextIdx + 1} of ${qs.length} · ${nextQ.focus}`,
        text: nextQ.question,
      },
    ]);
    speakText(`Moving to question ${nextIdx + 1}: ${nextQ.question}`, () => {
      if (talkActiveRef.current) startListeningForAnswer();
    });
  }

  return (
    <div className="space-y-5">
      {/* Dark Voice Studio Header */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0B1120] via-slate-900 to-violet-950 p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-violet-300">
              <Mic className="h-4 w-4" />
              Live AI Voice Talk Mode
            </p>
            <h2 className="mt-1 text-xl font-bold">
              Hands-Free Mock Interviewer (Speak &amp; Listen)
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              AI speaks each question aloud, automatically listens to your spoken answer, coaches you with a STAR score, and moves to the next question.
            </p>
          </div>
        </div>

        {/* Opportunity Picker */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="interview-opp"
              className="block text-xs font-medium text-slate-300"
            >
              Target Opportunity
            </label>
            <select
              id="interview-opp"
              value={activeItem?.id || ""}
              disabled={talkActive}
              onChange={(e) => {
                const found = interviewItems.find(
                  (i) => String(i.id) === e.target.value
                );
                if (found) {
                  onSelectItem?.(found);
                  setQuestions([]);
                  setTranscript([]);
                }
              }}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none disabled:opacity-60"
            >
              {interviewItems.map((item) => (
                <option key={item.id} value={item.id}>
                  [{item.type.toUpperCase()}] {item.title} — {item.org}
                </option>
              ))}
            </select>
          </div>

          {!talkActive ? (
            <button
              type="button"
              disabled={loadingStart || !activeItem}
              onClick={startTalkSession}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md transition hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50"
            >
              {loadingStart ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Connecting Coach...
                </>
              ) : (
                <>
                  <PhoneCall className="h-4 w-4" />
                  Start Live Talk Mode
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={endTalkSession}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-red-500"
            >
              <PhoneOff className="h-4 w-4" />
              End Talk Mode
            </button>
          )}
        </div>

        {/* Live Voice Orb */}
        <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-6 text-center">
          <div className="relative flex h-24 w-24 items-center justify-center">
            {voiceState === "speaking" || voiceState === "listening" ? (
              <span
                className={`absolute inset-0 animate-ping rounded-full opacity-30 ${
                  voiceState === "listening" ? "bg-emerald-400" : "bg-violet-400"
                }`}
              />
            ) : null}
            <div
              className={`relative flex h-20 w-20 items-center justify-center rounded-full shadow-lg transition-all duration-300 ${
                voiceState === "listening"
                  ? "scale-105 bg-gradient-to-br from-emerald-400 to-teal-600"
                  : voiceState === "speaking"
                  ? "scale-105 bg-gradient-to-br from-violet-500 to-indigo-600"
                  : voiceState === "thinking"
                  ? "bg-gradient-to-br from-amber-500 to-violet-600"
                  : "bg-slate-800"
              }`}
            >
              {voiceState === "thinking" ? (
                <Loader2 className="h-8 w-8 animate-spin text-white" />
              ) : voiceState === "speaking" ? (
                <Volume2 className="h-8 w-8 text-white" />
              ) : voiceState === "listening" ? (
                <Mic className="h-8 w-8 text-white" />
              ) : (
                <Sparkles className="h-8 w-8 text-violet-300" />
              )}
            </div>
          </div>

          <p className="mt-3 text-sm font-bold text-white">
            {voiceState === "speaking"
              ? "AI Interviewer is speaking..."
              : voiceState === "listening"
              ? "Listening to your answer... speak now"
              : voiceState === "thinking"
              ? "Evaluating your answer & preparing STAR feedback..."
              : talkActive
              ? "Your turn — tap Speak or type below"
              : "Press Start Live Talk Mode for a real voice interview"}
          </p>

          {liveCaption ? (
            <p className="mt-2 max-w-xl rounded-xl bg-white/10 px-3.5 py-2 text-xs italic text-emerald-200">
              &ldquo;{liveCaption}&rdquo;
            </p>
          ) : null}

          {talkActive ? (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {voiceState === "listening" ? (
                <button
                  type="button"
                  onClick={() => {
                    try {
                      recognitionRef.current?.stop();
                    } catch {}
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <MicOff className="h-3.5 w-3.5" />
                  Done Speaking
                </button>
              ) : (
                <button
                  type="button"
                  disabled={voiceState === "thinking"}
                  onClick={() => {
                    stopAllAudio();
                    startListeningForAnswer();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-violet-100 disabled:opacity-50"
                >
                  <Mic className="h-3.5 w-3.5 text-violet-700" />
                  Tap to Speak
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  mutedRef.current = next;
                  if (next && typeof window !== "undefined") {
                    window.speechSynthesis?.cancel();
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/20"
              >
                {muted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" />
                    Unmute AI
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    Mute AI
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={voiceState === "thinking"}
                onClick={handleSkipQuestion}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/20 disabled:opacity-50"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Next Question
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Live Conversation Transcript + Typed Fallback */}
      {transcript.length > 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              Live Interview Transcript &amp; Coaching
            </h3>
            <span className="text-xs font-medium text-slate-500">
              Question {Math.min(currentIdx + 1, questions.length)} of {questions.length}
            </span>
          </div>

          <div className="max-h-[460px] space-y-3 overflow-y-auto pr-1">
            {transcript.map((msg, i) => (
              <div
                key={i}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm ${
                    msg.role === "user"
                      ? "bg-violet-600 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-800"
                  }`}
                >
                  {msg.tag ? (
                    <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-violet-700">
                      {msg.tag}
                    </div>
                  ) : null}
                  <p className="leading-relaxed">{msg.text}</p>

                  {msg.evaluation ? (
                    <div className="mt-3 space-y-2 border-t border-slate-200 pt-2.5 text-xs">
                      {msg.evaluation.strengths?.length > 0 ? (
                        <div className="flex items-start gap-1.5 text-emerald-800">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{msg.evaluation.strengths.join(" · ")}</span>
                        </div>
                      ) : null}
                      {msg.evaluation.missing ? (
                        <div className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-900">
                          <strong>Improve:</strong> {msg.evaluation.missing}
                        </div>
                      ) : null}
                      {msg.evaluation.starRewrite ? (
                        <div className="rounded-lg bg-violet-50 px-2.5 py-2 text-slate-800">
                          <strong className="text-violet-700">STAR Rewrite: </strong>
                          {msg.evaluation.starRewrite}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            <div ref={transcriptEndRef} />
          </div>

          {talkActive ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (typedAnswer.trim()) submitAnswer(typedAnswer);
              }}
              className="flex items-center gap-2 border-t border-slate-100 pt-3"
            >
              <input
                type="text"
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                disabled={voiceState === "thinking"}
                placeholder="Or type your answer here if your room is noisy..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
              <button
                type="submit"
                disabled={voiceState === "thinking" || !typedAnswer.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
