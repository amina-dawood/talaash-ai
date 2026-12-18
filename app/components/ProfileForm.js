"use client";

import { useRef, useState } from "react";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FileUp,
  FlaskConical,
  Globe2,
  GraduationCap,
  Loader2,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import VoiceButton from "@/app/components/VoiceButton";
import { detectTypes } from "@/lib/fallback";

const TYPE_OPTIONS = [
  { id: "scholarship", label: "Scholarships", Icon: GraduationCap },
  { id: "internship", label: "Internships", Icon: Briefcase },
  { id: "conference", label: "Conferences", Icon: Globe2 },
  { id: "research", label: "Research", Icon: FlaskConical },
  { id: "job", label: "Jobs", Icon: Building2 },
  { id: "tender", label: "Tenders", Icon: FileText },
];

const DEGREE_SUGGESTIONS = [
  "BS Computer Science",
  "BS Software Engineering",
  "BS Artificial Intelligence",
  "BS Data Science",
  "BS Electrical Engineering",
  "BBA",
  "MBBS",
  "MS Computer Science",
  "MS Data Science",
];

const CITY_SUGGESTIONS = [
  "Lahore",
  "Karachi",
  "Islamabad",
  "Rawalpindi",
  "Peshawar",
  "Faisalabad",
  "Multan",
  "Remote",
];

const DEMO_CV_TEXT = `Amina Tariq — Lahore, Pakistan
Education: BS Software Engineering (6th Semester), FAST-NUCES Lahore | CGPA: 3.58/4.00
Skills: Python, SQL, React, Next.js, PyTorch, NLP, Git, Docker, FastAPI
Projects:
- Urdu-English Research Summarizer using Python & PyTorch (reduced manual literature review time by 45%)
- Campus Smart Attendance API with FastAPI and PostgreSQL
Goals: Looking for fully funded international AI research internships in Europe/Germany, global remote tech internships, or international AI conferences where I can present my undergraduate research. No IELTS yet.`;

export default function ProfileForm({
  profile,
  setProfile,
  lang,
  setLang,
  loading,
  cvAnalysis,
  setCvAnalysis,
  collapsed,
  setCollapsed,
  initialShowCv = false,
  onSubmit,
  onReset,
  onNotifyToast,
}) {
  const [skillDraft, setSkillDraft] = useState("");
  const [showCvPanel, setShowCvPanel] = useState(initialShowCv);
  const [cvText, setCvText] = useState("");
  const [analyzingCv, setAnalyzingCv] = useState(false);
  const fileInputRef = useRef(null);

  const detectedTypes =
    profile.types.length === 0
      ? detectTypes([profile.interests, profile.degree].filter(Boolean).join(" "))
      : [];

  function addSkillsFromText(raw) {
    const incoming = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (incoming.length === 0) return profile.skillsList;
    const existingLower = new Set(profile.skillsList.map((s) => s.toLowerCase()));
    const next = [...profile.skillsList];
    for (const item of incoming) {
      if (!existingLower.has(item.toLowerCase())) {
        existingLower.add(item.toLowerCase());
        next.push(item);
      }
    }
    return next;
  }

  function commitSkillDraft() {
    if (!skillDraft.trim()) {
      setSkillDraft("");
      return profile.skillsList;
    }
    const nextSkills = addSkillsFromText(skillDraft);
    setProfile((prev) => ({ ...prev, skillsList: nextSkills }));
    setSkillDraft("");
    return nextSkills;
  }

  function handleSkillKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commitSkillDraft();
    } else if (e.key === "Backspace" && !skillDraft && profile.skillsList.length > 0) {
      setProfile((prev) => ({
        ...prev,
        skillsList: prev.skillsList.slice(0, -1),
      }));
    }
  }

  function removeSkill(skillToRemove) {
    setProfile((prev) => ({
      ...prev,
      skillsList: prev.skillsList.filter((s) => s !== skillToRemove),
    }));
  }

  function toggleType(typeId) {
    setProfile((prev) => {
      const exists = prev.types.includes(typeId);
      const nextTypes = exists
        ? prev.types.filter((t) => t !== typeId)
        : [...prev.types, typeId];
      return { ...prev, types: nextTypes };
    });
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setShowCvPanel(true);
    setAnalyzingCv(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/cv/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.analysis) {
        onNotifyToast?.(
          data?.error || "Could not extract text from this file.",
          "error"
        );
        return;
      }
      if (data.extractedText) {
        setCvText(data.extractedText);
      }
      const a = data.analysis;
      setCvAnalysis({ ...a, source: data.source, fileName: file.name });
      setProfile((prev) => ({
        ...prev,
        degree: a.degree || prev.degree,
        city: a.city || prev.city,
        cgpa: a.cgpa || prev.cgpa,
        ielts: a.ielts || prev.ielts,
        skillsList: a.skills?.length ? a.skills : prev.skillsList,
        interests: a.interests || prev.interests,
        cvSummary: a.summary || prev.cvSummary,
        remoteOk: true,
      }));
      onNotifyToast?.(
        `Extracted & analyzed ${file.name} (${data.source === "ai" ? "DNotifier AI" : "Smart parser"})!`,
        "success"
      );
    } catch {
      onNotifyToast?.("Could not upload file. Paste your CV text instead.", "error");
    } finally {
      setAnalyzingCv(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleAnalyzeCv(textOverride) {
    const targetText = (typeof textOverride === "string" ? textOverride : cvText).trim();
    if (targetText.length < 20) {
      onNotifyToast?.("Please paste or upload your CV first.", "error");
      return;
    }
    setAnalyzingCv(true);
    try {
      const res = await fetch("/api/cv/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvText: targetText }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.analysis) {
        onNotifyToast?.(data?.error || "CV analysis failed.", "error");
        return;
      }
      const a = data.analysis;
      setCvAnalysis({ ...a, source: data.source });
      setProfile((prev) => ({
        ...prev,
        degree: a.degree || prev.degree,
        city: a.city || prev.city,
        cgpa: a.cgpa || prev.cgpa,
        ielts: a.ielts || prev.ielts,
        skillsList: a.skills?.length ? a.skills : prev.skillsList,
        interests: a.interests || prev.interests,
        cvSummary: a.summary || prev.cvSummary,
        remoteOk: true,
      }));
      onNotifyToast?.(
        `CV analyzed (${data.source === "ai" ? "DNotifier AI" : "Smart parser"}) — profile auto-filled!`,
        "success"
      );
    } catch {
      onNotifyToast?.("CV analysis failed. Please try again.", "error");
    } finally {
      setAnalyzingCv(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    const updatedSkills = skillDraft.trim() ? commitSkillDraft() : profile.skillsList;
    onSubmit({ ...profile, skillsList: updatedSkills });
  }

  if (collapsed) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-900">Active Profile:</span>
            {profile.degree ? (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-800">
                {profile.degree}
              </span>
            ) : null}
            {profile.city ? (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                {profile.city}
              </span>
            ) : null}
            {profile.skillsList.slice(0, 4).map((s) => (
              <span
                key={s}
                className="rounded-md bg-violet-50 px-2 py-0.5 font-medium text-violet-700"
              >
                {s}
              </span>
            ))}
            {profile.skillsList.length > 4 ? (
              <span className="text-slate-400">
                +{profile.skillsList.length - 4} more
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
          >
            <span>Edit Profile / CV</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Student Profile &amp; AI CV Analyzer
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Upload your CV to auto-fill, or speak/type your goals to match global &amp; local opportunities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCvPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
          >
            <FileUp className="h-3.5 w-3.5" />
            <span>{showCvPanel ? "Hide CV Analyzer" : "Upload / Paste CV"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSkillDraft("");
              setCvText("");
              onReset();
            }}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          {setCollapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse profile form"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Collapsible CV Upload / Analyzer Panel */}
      {showCvPanel ? (
        <div className="mt-4 rounded-2xl border border-violet-200 bg-gradient-to-br from-slate-950 via-slate-900 to-violet-950 p-4 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-violet-300">
                <Sparkles className="h-3.5 w-3.5" />
                AI Resume Intelligence
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                Upload a `.txt`/`.md`/`.pdf` resume or paste your CV text to extract skills, gaps &amp; readiness score.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.pdf"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload File
              </button>
              <button
                type="button"
                onClick={() => {
                  setCvText(DEMO_CV_TEXT);
                  handleAnalyzeCv(DEMO_CV_TEXT);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-500"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Load Demo CV
              </button>
            </div>
          </div>

          <textarea
            rows={4}
            value={cvText}
            onChange={(e) => setCvText(e.target.value)}
            placeholder="Paste your CV / resume text here (education, CGPA, skills, projects, achievements)..."
            className="mt-3 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">
              Processed via DNotifier AI — no data stored on server.
            </span>
            <button
              type="button"
              disabled={analyzingCv || cvText.trim().length < 20}
              onClick={() => handleAnalyzeCv()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-violet-100 disabled:opacity-50"
            >
              {analyzingCv ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Analyzing CV...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-violet-700" />
                  Analyze CV &amp; Auto-Fill
                </>
              )}
            </button>
          </div>
        </div>
      ) : null}

      {/* CV Readiness Summary Strip (when CV was analyzed) */}
      {cvAnalysis ? (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span className="text-xs font-bold text-slate-900">
                CV Readiness Score: {cvAnalysis.readinessScore}/100
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCvAnalysis(null)}
              className="text-[11px] text-slate-500 hover:text-slate-800"
            >
              Dismiss
            </button>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 text-xs md:grid-cols-2">
            {cvAnalysis.missing?.length > 0 ? (
              <div>
                <span className="font-semibold text-amber-800">Missing in CV: </span>
                <span className="text-slate-700">
                  {cvAnalysis.missing.join(" · ")}
                </span>
              </div>
            ) : null}
            {cvAnalysis.suggestions?.length > 0 ? (
              <div>
                <span className="font-semibold text-emerald-800">Top Tip: </span>
                <span className="text-slate-700">{cvAnalysis.suggestions[0]}</span>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="degree" className="block text-xs font-semibold text-slate-700">
              Degree / Field
            </label>
            <input
              id="degree"
              type="text"
              list="degree-suggestions"
              value={profile.degree}
              onChange={(e) =>
                setProfile((prev) => ({ ...prev, degree: e.target.value }))
              }
              placeholder="e.g. BS Computer Science"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
            <datalist id="degree-suggestions">
              {DEGREE_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="city" className="block text-xs font-semibold text-slate-700">
              City
            </label>
            <input
              id="city"
              type="text"
              list="city-suggestions"
              value={profile.city}
              onChange={(e) =>
                setProfile((prev) => ({ ...prev, city: e.target.value }))
              }
              placeholder="e.g. Lahore"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
            <datalist id="city-suggestions">
              {CITY_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="cgpa" className="block text-xs font-semibold text-slate-700">
              CGPA (optional)
            </label>
            <input
              id="cgpa"
              type="text"
              value={profile.cgpa || ""}
              onChange={(e) =>
                setProfile((prev) => ({ ...prev, cgpa: e.target.value }))
              }
              placeholder="e.g. 3.5"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
          </div>

          <div>
            <label htmlFor="ielts" className="block text-xs font-semibold text-slate-700">
              IELTS / TOEFL (optional)
            </label>
            <input
              id="ielts"
              type="text"
              value={profile.ielts || ""}
              onChange={(e) =>
                setProfile((prev) => ({ ...prev, ielts: e.target.value }))
              }
              placeholder="e.g. 7.0 or None"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Skills Tag Input */}
          <div>
            <label htmlFor="skills-input" className="block text-xs font-semibold text-slate-700">
              Skills (press Enter or comma)
            </label>
            <div className="mt-1.5 flex min-h-[76px] flex-wrap content-start items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 py-2 focus-within:border-violet-600 focus-within:ring-2 focus-within:ring-violet-500/20">
              {profile.skillsList.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700 ring-1 ring-inset ring-violet-200"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    aria-label={`Remove ${skill}`}
                    className="rounded-sm text-violet-500 hover:text-violet-900"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                id="skills-input"
                type="text"
                value={skillDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.includes(",")) {
                    const parts = val.split(",");
                    const remainder = parts.pop() || "";
                    const merged = addSkillsFromText(parts.join(","));
                    setProfile((prev) => ({ ...prev, skillsList: merged }));
                    setSkillDraft(remainder);
                  } else {
                    setSkillDraft(val);
                  }
                }}
                onKeyDown={handleSkillKeyDown}
                onBlur={commitSkillDraft}
                placeholder={
                  profile.skillsList.length === 0
                    ? "Python, SQL, React, PyTorch..."
                    : "Add skill..."
                }
                className="min-w-[110px] flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Interests & Goals + Voice Input */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="interests" className="block text-xs font-semibold text-slate-700">
                Career Goals &amp; Interests
              </label>
              <VoiceButton
                label="Speak Goals"
                lang={lang === "ur" ? "ur-PK" : "en-US"}
                onNotifyToast={onNotifyToast}
                onTranscript={(text) =>
                  setProfile((prev) => ({
                    ...prev,
                    interests: prev.interests
                      ? `${prev.interests} ${text}`
                      : text,
                  }))
                }
              />
            </div>
            <textarea
              id="interests"
              rows={2}
              value={profile.interests}
              onChange={(e) =>
                setProfile((prev) => ({ ...prev, interests: e.target.value }))
              }
              placeholder="e.g. Abroad remote AI internship, international conference in Europe, or fully funded MS scholarship"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
          </div>
        </div>

        {/* Category Chips */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Opportunity Categories
            </span>
            {detectedTypes.length > 0 ? (
              <span className="text-[11px] font-medium text-violet-700">
                Auto-detected from goals: {detectedTypes.join(", ")}
              </span>
            ) : null}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {TYPE_OPTIONS.map(({ id, label, Icon }) => {
              const isSelected = profile.types.includes(id);
              const isAutoDetected = !isSelected && detectedTypes.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleType(id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-violet-500 ${
                    isSelected
                      ? "border-violet-600 bg-violet-600 text-white shadow-xs"
                      : isAutoDetected
                      ? "border-dashed border-violet-400 bg-violet-50/70 text-violet-700 hover:bg-violet-50"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700">
              <button
                type="button"
                role="switch"
                aria-checked={profile.remoteOk}
                onClick={() =>
                  setProfile((prev) => ({ ...prev, remoteOk: !prev.remoteOk }))
                }
                className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500 ${
                  profile.remoteOk ? "bg-violet-600" : "bg-slate-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                    profile.remoteOk ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
              <span>Remote &amp; International</span>
            </label>

            <label
              title="Prioritize beginner-friendly internships, open-source programs & student scholarships (filters out experienced/vendor listings)"
              className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700"
            >
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(profile.zeroExp)}
                onClick={() =>
                  setProfile((prev) => ({ ...prev, zeroExp: !prev.zeroExp }))
                }
                className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                  profile.zeroExp ? "bg-emerald-600" : "bg-slate-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                    profile.zeroExp ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
              <span className="font-semibold text-emerald-700">
                Zero-Experience Mode
              </span>
            </label>

            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                aria-pressed={lang === "en"}
                onClick={() => setLang("en")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  lang === "en"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                English
              </button>
              <button
                type="button"
                aria-pressed={lang === "ur"}
                onClick={() => setLang("ur")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  lang === "ur"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Roman Urdu
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-violet-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Matching with DNotifier AI...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Find AI Matches
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
