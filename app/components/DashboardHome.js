"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Calendar,
  CheckCircle2,
  Circle,
  Compass,
  Crown,
  FilePenLine,
  Flame,
  Globe2,
  GraduationCap,
  LayoutList,
  Loader2,
  Map,
  Mic,
  Send,
  Sparkles,
  Target,
  Upload,
} from "lucide-react";

const STAGES = [
  {
    id: "new-student",
    label: "New Student",
    headline: "Start Your University Journey Strong",
    subline:
      "Explore career paths, generate your first 6-month learning roadmap, and discover zero-experience beginner programs.",
    primaryAction: "Explore Careers & Roadmap",
    primaryNav: "growth",
  },
  {
    id: "learning",
    label: "2nd–3rd Year",
    headline: "Build Skills & Land Your First Internship",
    subline:
      "Build portfolio-worthy projects, turn on Zero-Experience Mode, and match with local & global remote internships.",
    primaryAction: "Open Project & Roadmap Studio",
    primaryNav: "growth",
  },
  {
    id: "final-year",
    label: "Final Year",
    headline: "Find Your Next Opportunity, With Talash AI",
    subline:
      "Upload your CV, discover matching jobs, scholarships, conferences, and global remote internships — all in one place.",
    primaryAction: "Upload Your CV",
    primaryNav: "cv",
  },
  {
    id: "graduate",
    label: "Fresh Graduate",
    headline: "Launch Your Global Career & Master's Journey",
    subline:
      "Match with fully funded international scholarships, fellowships, and remote tech roles — with tailored CVs & voice mock interviews.",
    primaryAction: "Explore Global Radar",
    primaryNav: "radar",
  },
];

function formatShortDate(dateStr) {
  if (!dateStr) return { day: "--", month: "---" };
  const parts = String(dateStr).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN))
    return { day: "--", month: "---" };
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return {
    day: String(d.getDate()).padStart(2, "0"),
    month: d.toLocaleDateString("en-US", { month: "short" }),
  };
}

function GradientRing({ percent, label, id = "grad", size = 118 }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const r = 46;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg className="-rotate-90" width={size} height={size} viewBox="0 0 112 112">
        <defs>
          <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="50%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <circle
          cx="56"
          cy="56"
          r={r}
          fill="none"
          stroke="#EEF0F7"
          strokeWidth="10"
        />
        <circle
          cx="56"
          cy="56"
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
          {clamped}%
        </div>
        <div className="text-[10px] font-medium text-slate-500">{label}</div>
      </div>
    </div>
  );
}

function StylizedWorldMap() {
  return (
    <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#F4F3FF] to-[#EEF2FF] p-2">
      <svg
        viewBox="0 0 360 160"
        className="h-full w-full"
        aria-hidden="true"
      >
        {/* Stylized abstract continents */}
        <g fill="#D9D8F7">
          {/* North America */}
          <path d="M26,34 C46,24 80,26 98,42 C104,54 90,72 78,76 C66,80 56,92 48,86 C36,76 20,56 26,34 Z" />
          {/* South America */}
          <path d="M78,94 C92,94 104,106 100,124 C96,138 86,148 80,144 C72,136 68,110 78,94 Z" />
          {/* Europe */}
          <path d="M156,30 C176,22 204,24 214,38 C218,48 202,58 188,58 C170,60 150,48 156,30 Z" />
          {/* Africa */}
          <path d="M160,68 C180,64 202,72 208,92 C210,112 194,136 182,136 C168,134 156,108 154,88 C154,78 156,70 160,68 Z" />
          {/* Asia */}
          <path d="M214,30 C252,22 296,30 314,50 C322,64 306,86 286,92 C264,96 244,88 228,76 C214,66 206,46 214,30 Z" />
          {/* Australia */}
          <path d="M276,110 C294,106 314,114 316,128 C316,140 296,144 282,138 C272,134 268,118 276,110 Z" />
        </g>

        {/* Glowing pins: USA, Europe, Pakistan, Japan, Australia */}
        {[
          { x: 66, y: 54 },
          { x: 184, y: 42 },
          { x: 236, y: 66 },
          { x: 300, y: 56 },
          { x: 296, y: 124 },
        ].map((pin, idx) => (
          <g key={idx}>
            <circle cx={pin.x} cy={pin.y} r="7" fill="#6C47FF" opacity="0.22" />
            <circle cx={pin.x} cy={pin.y} r="3.2" fill="#6C47FF" />
            <circle cx={pin.x} cy={pin.y} r="1.2" fill="#ffffff" />
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function DashboardHome({
  studentStage,
  setStudentStage,
  roadmapData,
  completedMilestones,
  allOpenItems,
  results,
  cvAnalysis,
  savedItems,
  draftsByKey,
  profile,
  user,
  lang,
  onNavigate,
  onOpenCvUpload,
  onOpenCopilot,
  onOpenAuth,
}) {
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatReply, setChatReply] = useState(
    lang === "ur"
      ? "Assalam-o-Alaikum! Talash AI mein khush amdeed. Mujh se career, roadmap, scholarships ya global internships ke bare mein kuch bhi poochein!"
      : "Hey! Welcome to Talash. You don't need everything figured out today — ask me about careers, roadmaps, or global opportunities!"
  );

  useEffect(() => {
    setChatReply((prev) => {
      if (
        prev.startsWith("Hey! Welcome to Talash.") ||
        prev.startsWith("Assalam-o-Alaikum! Talash AI")
      ) {
        return lang === "ur"
          ? "Assalam-o-Alaikum! Talash AI mein khush amdeed. Mujh se career, roadmap, scholarships ya global internships ke bare mein kuch bhi poochein!"
          : "Hey! Welcome to Talash. You don't need everything figured out today — ask me about careers, roadmaps, or global opportunities!";
      }
      return prev;
    });
  }, [lang]);

  const stageMeta =
    STAGES.find((s) => s.id === studentStage) || STAGES[2];

  const topMatches = useMemo(() => {
    if (results.length > 0) return results.slice(0, 3);
    return allOpenItems.slice(0, 3).map((item, idx) => ({
      ...item,
      score: 96 - idx * 3,
    }));
  }, [results, allOpenItems]);

  const matchRingScore = useMemo(() => {
    if (results.length > 0) {
      return Math.max(...results.map((r) => Number(r.score) || 0));
    }
    if (cvAnalysis?.readinessScore) return cvAnalysis.readinessScore;
    return 92;
  }, [results, cvAnalysis]);

  const upcomingEvents = useMemo(() => {
    const prioritized = allOpenItems.filter(
      (i) => i.type === "conference" || i.type === "scholarship" || i.type === "internship"
    );
    return (prioritized.length >= 3 ? prioritized : allOpenItems).slice(0, 3);
  }, [allOpenItems]);

  const globalHighlights = useMemo(() => {
    const global = allOpenItems.filter(
      (i) => i.mode === "remote" || (i.country && i.country !== "Pakistan")
    );
    return (global.length >= 3 ? global : allOpenItems).slice(0, 3);
  }, [allOpenItems]);

  const draftCount = Object.keys(draftsByKey || {}).length;
  const milestoneDone = (completedMilestones || []).length;
  const xpEarned = milestoneDone * 50;
  const progressSteps = [
    { label: "Uploaded & Analyzed CV", done: Boolean(cvAnalysis) },
    {
      label: roadmapData
        ? `Roadmap (${milestoneDone}/${roadmapData.milestones?.length || 6} · ${xpEarned} XP)`
        : "Built 6-Month AI Roadmap",
      done: Boolean(roadmapData),
    },
    { label: "Ran AI Opportunity Match", done: results.length > 0 },
    {
      label: `Tracked ${savedItems.length} ${savedItems.length === 1 ? "Opportunity" : "Opportunities"}`,
      done: savedItems.length > 0,
    },
    {
      label: `Generated ${draftCount} Copilot ${draftCount === 1 ? "Draft" : "Drafts"}`,
      done: draftCount > 0,
    },
  ];
  const completedSteps = progressSteps.filter((s) => s.done).length;
  const progressPercent = Math.max(
    20,
    Math.round((completedSteps / progressSteps.length) * 100)
  );

  async function sendChat(questionText) {
    const q = String(questionText || chatInput).trim();
    if (!q || chatLoading) return;
    setChatInput("");
    setChatLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: q,
          lang,
          profile: {
            degree: profile.degree,
            city: profile.city,
            skills: profile.skillsList.join(", "),
            interests: profile.interests,
          },
        }),
      });
      const data = await res.json();
      if (data?.reply) {
        setChatReply(data.reply);
      }
    } catch {
      setChatReply("Could not reach the assistant right now. Try Discover & Match!");
    } finally {
      setChatLoading(false);
    }
  }

  const quickActions = [
    {
      id: "growth",
      title: "Career & Roadmap",
      desc: "Quiz, 6-mo plan & projects",
      bg: "from-[#EEF6FF] to-white",
      iconBg: "bg-[#DCEEFF] text-[#2563EB]",
      arrow: "text-[#2563EB]",
      Icon: Map,
      onClick: () => onNavigate("growth"),
    },
    {
      id: "discover",
      title: "Discover & Match",
      desc: "CV & zero-exp matching",
      bg: "from-[#F5F2FF] to-white",
      iconBg: "bg-[#EAE4FF] text-[#6C47FF]",
      arrow: "text-[#6C47FF]",
      Icon: Compass,
      onClick: () => onNavigate("discover"),
    },
    {
      id: "radar",
      title: "Global Radar",
      desc: "Remote & fully funded",
      bg: "from-[#ECFDF5] to-white",
      iconBg: "bg-[#D1FAE5] text-[#059669]",
      arrow: "text-[#059669]",
      Icon: Globe2,
      onClick: () => onNavigate("radar"),
    },
    {
      id: "copilot",
      title: "AI Copilot",
      desc: "Tailored CV PDF & SOP",
      bg: "from-[#FFF7ED] to-white",
      iconBg: "bg-[#FFEDD5] text-[#EA580C]",
      arrow: "text-[#EA580C]",
      Icon: FilePenLine,
      onClick: () => onNavigate("copilot"),
    },
    {
      id: "interview",
      title: "Interview Coach",
      desc: "Live voice talk mode",
      bg: "from-[#F3F0FF] to-white",
      iconBg: "bg-[#E9E3FF] text-[#7C3AED]",
      arrow: "text-[#7C3AED]",
      Icon: Mic,
      onClick: () => onNavigate("interview"),
    },
    {
      id: "tracker",
      title: "Command Center",
      desc: "Track & verify scams",
      bg: "from-[#FFF1F2] to-white",
      iconBg: "bg-[#FFE4E6] text-[#E11D48]",
      arrow: "text-[#E11D48]",
      Icon: LayoutList,
      onClick: () => onNavigate("tracker"),
    },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Executive Midnight-Indigo Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#4338CA] text-white shadow-[0_14px_38px_rgba(30,27,75,0.22)]">
        <img
          src="/images/hero-banner.jpg"
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-85"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B1120] via-[#1E1B4B]/90 to-[#312E81]/25" />

        <div className="relative z-10 grid grid-cols-1 items-center gap-6 px-6 py-7 sm:px-8 sm:py-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {/* Adaptive Student Stage Selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              {STAGES.map((st) => {
                const active = st.id === stageMeta.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStudentStage?.(st.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "bg-white text-[#1A134B] shadow-sm"
                        : "border border-white/20 bg-white/10 text-violet-100 hover:bg-white/20"
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>

            <h2 className="mt-3.5 text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {stageMeta.headline}
            </h2>

            <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-violet-100/90">
              {stageMeta.subline}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  stageMeta.primaryNav === "cv"
                    ? onOpenCvUpload()
                    : onNavigate(stageMeta.primaryNav)
                }
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#0F172A] shadow-md transition hover:-translate-y-0.5 hover:bg-indigo-50"
              >
                {stageMeta.primaryNav === "cv" ? (
                  <Upload className="h-3.5 w-3.5 text-indigo-600" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                )}
                {stageMeta.primaryAction}
              </button>

              {stageMeta.primaryNav === "cv" ? (
                <button
                  type="button"
                  onClick={() => onNavigate("radar")}
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-white/20"
                >
                  Explore Opportunities
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenCvUpload}
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-white/20"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Your CV
                </button>
              )}
            </div>
          </div>

          {/* Floating Match Glass Badges (Right Side) */}
          <div className="hidden lg:col-span-5 lg:grid lg:grid-cols-2 lg:gap-3 lg:pl-4">
            <div className="flex items-center gap-2.5 rounded-2xl border border-white/25 bg-white/15 px-3.5 py-2.5 backdrop-blur-md shadow-lg">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-400/25 text-emerald-200">
                <Briefcase className="h-4 w-4" />
              </span>
              <div>
                <div className="text-xs font-bold text-white">Internships</div>
                <div className="text-[11px] text-emerald-200">95% Match</div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-white/25 bg-white/15 px-3.5 py-2.5 backdrop-blur-md shadow-lg">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-400/25 text-sky-200">
                <GraduationCap className="h-4 w-4" />
              </span>
              <div>
                <div className="text-xs font-bold text-white">Scholarships</div>
                <div className="text-[11px] text-sky-200">93% Match</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-2xl border border-white/25 bg-white/15 px-3.5 py-2.5 backdrop-blur-md shadow-lg">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-pink-400/25 text-pink-200">
                <Globe2 className="h-4 w-4" />
              </span>
              <div>
                <div className="text-xs font-bold text-white">Conferences</div>
                <div className="text-[11px] text-pink-200">96% Match</div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-white/25 bg-white/15 px-3.5 py-2.5 backdrop-blur-md shadow-lg">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-400/25 text-violet-200">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <div className="text-xs font-bold text-white">Research</div>
                <div className="text-[11px] text-violet-200">91% Match</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 6 Pastel Quick-Action Feature Cards */}
      <section className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-6">
        {quickActions.map(({ id, title, desc, bg, iconBg, arrow, Icon, onClick }) => (
          <button
            key={id}
            type="button"
            onClick={onClick}
            className={`group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-gradient-to-br ${bg} p-4 text-left shadow-[0_4px_18px_rgba(27,23,59,0.04)] transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-[0_10px_24px_rgba(108,71,255,0.10)]`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <ArrowRight
                className={`h-4 w-4 transition-transform group-hover:translate-x-0.5 ${arrow}`}
              />
            </div>
            <div className="mt-3">
              <div className="text-sm font-bold text-slate-900">{title}</div>
              <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                {desc}
              </div>
            </div>
          </button>
        ))}
      </section>

      {/* 3. Main 3-Column Bento Row */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Your Match Overview */}
        <div className="bento-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Target className="h-4 w-4 text-rose-500" />
                Your Match Overview
              </h3>
              <button
                type="button"
                onClick={() => onNavigate("discover")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C47FF] hover:underline"
              >
                View Details <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div className="flex flex-col items-center">
                <GradientRing
                  percent={matchRingScore}
                  label="Match Score"
                  id="matchRing"
                />
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                  <Flame className="h-3.5 w-3.5 text-orange-500" />
                  DNotifier AI Live
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="text-xs font-bold text-slate-800">
                  Top Matches for You
                </div>
                {topMatches.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenCopilot(item)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-2.5 py-2 text-left transition hover:border-violet-200 hover:bg-violet-50/50"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-slate-900">
                        {item.org}
                      </div>
                      <div className="truncate text-[11px] text-slate-500">
                        {item.title}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 tabular-nums">
                      {item.score || 90}%
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => onNavigate("discover")}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#6C47FF] to-[#8E66FF] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
            >
              View All Matches <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Upcoming Events & Deadlines */}
        <div className="bento-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Calendar className="h-4 w-4 text-sky-500" />
                Upcoming Deadlines
              </h3>
              <button
                type="button"
                onClick={() => onNavigate("radar")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C47FF] hover:underline"
              >
                Explore All <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {upcomingEvents.map((item) => {
                const { day, month } = formatShortDate(item.deadline);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-white text-center shadow-2xs ring-1 ring-slate-200/70">
                        <span className="text-sm font-extrabold leading-none text-slate-900">
                          {day}
                        </span>
                        <span className="mt-0.5 text-[10px] font-semibold uppercase text-slate-500">
                          {month}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900">
                          {item.title}
                        </div>
                        <div className="truncate text-[11px] text-slate-500">
                          {item.country || item.city} ·{" "}
                          <span className="capitalize">{item.mode || item.type}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenCopilot(item)}
                      className="shrink-0 rounded-full bg-[#6C47FF] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#5A35F0]"
                    >
                      Prepare
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* AI Career Assistant (Live Mini-Chat Card) */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#4338CA] p-5 text-white shadow-[0_10px_30px_rgba(30,27,75,0.2)] lg:col-span-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <Sparkles className="h-4 w-4 text-violet-200" />
              AI Career Assistant
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Online
            </span>
          </div>

          <div className="mt-3 flex items-start gap-3">
            <div className="flex-1 rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 shadow-sm">
              {chatLoading ? (
                <span className="inline-flex items-center gap-1.5 text-violet-700">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Thinking with DNotifier AI...
                </span>
              ) : (
                chatReply
              )}
            </div>
            <img
              src="/images/ai-bot.jpg"
              alt="Talash AI Assistant"
              className="h-16 w-16 shrink-0 rounded-2xl border border-white/25 object-cover shadow-md"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {[
              "Find matching internships",
              "Prepare for interview",
              "Explore scholarships",
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendChat(chip)}
                className="rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs transition hover:bg-white/25"
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendChat();
            }}
            className="mt-3 flex items-center gap-2 rounded-full bg-white p-1 pl-3.5 shadow-sm"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask me anything..."
              className="min-w-0 flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              aria-label="Send question"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6C47FF] text-white transition hover:bg-[#5A35F0] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </section>

      {/* 4. Bottom 3-Column Bento Row */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Global Radar Preview */}
        <div className="bento-card rounded-2xl p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Globe2 className="h-4 w-4 text-[#6C47FF]" />
                Global Radar
              </h3>
              <p className="text-[11px] text-slate-500">
                Explore global &amp; remote opportunities worldwide
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("radar")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C47FF] hover:underline"
            >
              View All <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <StylizedWorldMap />

            <div className="space-y-2">
              {globalHighlights.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenCopilot(item)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-left transition hover:border-violet-200 hover:bg-violet-50/50"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-900">
                      {item.org}
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      {item.country || "Global"} · {item.mode || "onsite"}
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Your Progress */}
        <div className="bento-card rounded-2xl p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BarChart3 className="h-4 w-4 text-[#6C47FF]" />
              Your Progress
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("tracker")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C47FF] hover:underline"
            >
              Tracker <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <GradientRing
              percent={progressPercent}
              label="Readiness"
              id="progressRing"
              size={108}
            />
            <div className="flex-1 space-y-2">
              {progressSteps.map((step) => (
                <div
                  key={step.label}
                  className="flex items-center gap-2 text-xs font-medium text-slate-700"
                >
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                  )}
                  <span className={step.done ? "text-slate-900 font-semibold" : "text-slate-500"}>
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Account Sync / Copilot Card */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#312E81] p-5 text-white shadow-[0_10px_28px_rgba(15,23,42,0.2)] lg:col-span-3">
          <div>
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
              <Crown className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-base font-extrabold leading-snug">
              {user ? "Account Synced" : "Save Your Progress"}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {user
                ? `Signed in as ${user.name}. Your CVs, drafts, and tracked items are safely saved.`
                : "Sign in to keep your tailored PDF/DOCX CVs, mock interviews, and tracked opportunities saved."}
            </p>
          </div>

          <button
            type="button"
            onClick={user ? () => onNavigate("copilot") : onOpenAuth}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#0F172A] shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-50"
          >
            {user ? "Open AI Copilot" : "Sign In Free"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
