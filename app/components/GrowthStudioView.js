"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Code2,
  Compass,
  FolderTree,
  Loader2,
  Map,
  Rocket,
  Sparkles,
} from "lucide-react";
import VoiceButton from "@/app/components/VoiceButton";

const QUIZ_QUESTIONS = [
  {
    key: "logic",
    question: "Do you enjoy solving logical puzzles and coding algorithms?",
    options: [
      { value: "yes", label: "Love it" },
      { value: "somewhat", label: "A little" },
      { value: "no", label: "Not really" },
    ],
  },
  {
    key: "design",
    question: "Do you enjoy designing clean visual interfaces and user experiences?",
    options: [
      { value: "yes", label: "Yes, very much" },
      { value: "somewhat", label: "Sometimes" },
      { value: "no", label: "Prefer backend" },
    ],
  },
  {
    key: "data",
    question: "Do you like analyzing datasets, patterns, and AI models?",
    options: [
      { value: "yes", label: "Definitely" },
      { value: "somewhat", label: "Curious" },
      { value: "no", label: "Not my focus" },
    ],
  },
  {
    key: "buildOrResearch",
    question: "Would you rather ship real apps/products or conduct academic research?",
    options: [
      { value: "build", label: "Build products" },
      { value: "research", label: "Research & papers" },
      { value: "both", label: "Both" },
    ],
  },
  {
    key: "people",
    question: "Do you enjoy leading teams, pitching ideas, and coordinating people?",
    options: [
      { value: "yes", label: "Yes" },
      { value: "somewhat", label: "Balanced" },
      { value: "no", label: "Deep solo focus" },
    ],
  },
];

export default function GrowthStudioView({
  studentStage,
  profile,
  lang,
  roadmapData,
  setRoadmapData,
  completedMilestones,
  onToggleMilestone,
  onApplyGoalAndMatch,
  onNotifyToast,
}) {
  const [subTab, setSubTab] = useState("roadmap"); // roadmap | career | projects

  // Roadmap state
  const [goalInput, setGoalInput] = useState(
    profile.interests || "Become an AI Engineer and land an international internship"
  );
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);

  // Career quiz state
  const [answers, setAnswers] = useState({
    logic: "yes",
    design: "somewhat",
    data: "yes",
    buildOrResearch: "both",
    people: "somewhat",
  });
  const [careers, setCareers] = useState([]);
  const [careersLang, setCareersLang] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [loadingCareer, setLoadingCareer] = useState(false);

  // Project builder state
  const [projLevel, setProjLevel] = useState("Beginner");
  const [projTech, setProjTech] = useState(
    profile.skillsList?.length ? profile.skillsList.slice(0, 4).join(", ") : "Python, React, SQL"
  );
  const [projCareer, setProjCareer] = useState("AI / Software Engineer");
  const [projTime, setProjTime] = useState("2-3 weeks");
  const [projects, setProjects] = useState([]);
  const [projectsLang, setProjectsLang] = useState(null);
  const [loadingProjects, setLoadingProjects] = useState(false);

  const lastAutoLangRef = useRef("");

  useEffect(() => {
    const key = `${subTab}:${lang}`;
    if (lastAutoLangRef.current === key) return;

    if (subTab === "roadmap" && roadmapData && roadmapData.lang !== lang && !loadingRoadmap) {
      lastAutoLangRef.current = key;
      generateRoadmap(goalInput, lang);
    } else if (subTab === "career" && careers.length > 0 && careersLang !== lang && !loadingCareer) {
      lastAutoLangRef.current = key;
      runCareerDiscovery(lang);
    } else if (subTab === "projects" && projects.length > 0 && projectsLang !== lang && !loadingProjects) {
      lastAutoLangRef.current = key;
      generateProjects(lang);
    }
  }, [lang, subTab, roadmapData?.lang]);

  async function generateRoadmap(customGoal, overrideLang) {
    const targetGoal = (typeof customGoal === "string" ? customGoal : goalInput).trim();
    const targetLang = overrideLang || lang;
    if (!targetGoal) return;
    setLoadingRoadmap(true);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "roadmap",
          goal: targetGoal,
          stage: studentStage,
          currentSkills: profile.skillsList?.join(", ") || "Beginner",
          lang: targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.roadmap) {
        onNotifyToast?.("Could not generate roadmap.", "error");
        return;
      }
      setRoadmapData({ ...data.roadmap, lang: targetLang, source: data.source });
      onNotifyToast?.(
        targetLang === "ur"
          ? "6-month roadmap Roman Urdu mein tayar hai!"
          : "Personalized 6-month roadmap ready in English!",
        "success"
      );
    } catch {
      onNotifyToast?.("Roadmap request failed.", "error");
    } finally {
      setLoadingRoadmap(false);
    }
  }

  async function runCareerDiscovery(overrideLang) {
    const targetLang = typeof overrideLang === "string" ? overrideLang : lang;
    setLoadingCareer(true);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "career",
          answers,
          stage: studentStage,
          lang: targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.careers) {
        onNotifyToast?.("Career discovery failed.", "error");
        return;
      }
      setCareers(data.careers);
      setCareersLang(targetLang);
      setCompareIds(data.careers.slice(0, 2).map((c) => c.id));
    } catch {
      onNotifyToast?.("Career discovery failed.", "error");
    } finally {
      setLoadingCareer(false);
    }
  }

  async function generateProjects(overrideLang) {
    const targetLang = typeof overrideLang === "string" ? overrideLang : lang;
    setLoadingProjects(true);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "projects",
          level: projLevel,
          tech: projTech,
          targetCareer: projCareer,
          timeAvailable: projTime,
          lang: targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.projects) {
        onNotifyToast?.("Could not generate projects.", "error");
        return;
      }
      setProjects(data.projects);
      setProjectsLang(targetLang);
    } catch {
      onNotifyToast?.("Project generator failed.", "error");
    } finally {
      setLoadingProjects(false);
    }
  }

  const milestones = roadmapData?.milestones || [];
  const doneCount = milestones.filter((m) =>
    completedMilestones.includes(m.id)
  ).length;
  const xpEarned = doneCount * 50;

  const comparedCareers = careers.filter((c) => compareIds.includes(c.id));

  return (
    <div className="space-y-5">
      {/* Studio Sub-Navigation */}
      <div className="bento-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Student Growth Studio
          </h2>
          <p className="text-xs text-slate-500">
            Discover your career path, follow an interactive 6-month roadmap, and build portfolio projects.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
          {[
            { id: "roadmap", label: "AI Roadmap", Icon: Map },
            { id: "career", label: "Career Discovery", Icon: Compass },
            { id: "projects", label: "Project Builder", Icon: Code2 },
          ].map(({ id, label, Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setSubTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-[#6C47FF] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: AI ROADMAP BUILDER */}
      {subTab === "roadmap" ? (
        <div className="space-y-5">
          <div className="bento-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="roadmap-goal"
                className="text-xs font-bold uppercase tracking-wide text-slate-600"
              >
                What do you want to achieve?
              </label>
              <VoiceButton
                label="Speak Goal"
                lang={lang === "ur" ? "ur-PK" : "en-US"}
                onNotifyToast={onNotifyToast}
                onTranscript={(t) => setGoalInput(t)}
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="roadmap-goal"
                type="text"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="e.g. I'm a 1st year CS student and want to become an AI engineer from zero"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#6C47FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6C47FF]/20"
              />
              <button
                type="button"
                disabled={loadingRoadmap || !goalInput.trim()}
                onClick={() => generateRoadmap()}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6C47FF] to-[#8C68FF] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
              >
                {loadingRoadmap ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Building Roadmap...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate 6-Month Roadmap
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                "Become an AI Engineer from zero",
                "Land a remote Full-Stack Software Internship",
                "Prepare for Fully Funded MS Scholarships in Europe",
                "Publish my first undergraduate research paper",
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setGoalInput(preset);
                    generateRoadmap(preset);
                  }}
                  className="rounded-full border border-violet-200 bg-violet-50/70 px-3 py-1 text-[11px] font-medium text-violet-700 transition hover:bg-violet-100"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {roadmapData ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#1A134B] via-[#3A239E] to-[#6C47FF] p-5 text-white shadow-md">
                <div>
                  <h3 className="text-lg font-extrabold">{roadmapData.title}</h3>
                  <p className="mt-0.5 text-xs text-violet-200">
                    {roadmapData.subtitle} · Check off milestones as you complete them
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white/15 px-3.5 py-2 text-center backdrop-blur-xs">
                    <div className="flex items-center gap-1 text-sm font-extrabold text-amber-300">
                      <Award className="h-4 w-4" />
                      {xpEarned} XP
                    </div>
                    <div className="text-[10px] text-violet-100">
                      {doneCount}/{milestones.length} Done
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onApplyGoalAndMatch?.(goalInput)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#1A134B] hover:bg-violet-50"
                  >
                    Match Opportunities <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {milestones.map((m) => {
                  const done = completedMilestones.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className={`bento-card rounded-2xl p-5 transition ${
                        done ? "border-emerald-300 bg-emerald-50/30" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold text-[#6C47FF]">
                              {m.phase}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              {m.level}
                            </span>
                          </div>
                          <h4 className="mt-2 text-sm font-bold text-slate-900">
                            {m.title}
                          </h4>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleMilestone(m.id)}
                          aria-pressed={done}
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                            done
                              ? "bg-emerald-600 text-white"
                              : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-400 hover:text-emerald-700"
                          }`}
                        >
                          {done ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Done (+50 XP)
                            </>
                          ) : (
                            <>
                              <Circle className="h-3.5 w-3.5" />
                              Mark Done
                            </>
                          )}
                        </button>
                      </div>

                      {m.skills?.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {m.skills.map((s) => (
                            <span
                              key={s}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      ) : null}

                      {m.resources?.length > 0 ? (
                        <div className="mt-3 space-y-1">
                          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-500">
                            <BookOpen className="h-3 w-3" /> Free Resources
                          </div>
                          {m.resources.map((r, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between text-xs text-slate-700"
                            >
                              <span>{r.name}</span>
                              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                {r.type}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      <div className="mt-3 rounded-xl bg-violet-50/70 p-3 text-xs text-slate-800">
                        <strong className="text-[#6C47FF]">Mini-Project: </strong>
                        {m.miniProject}
                      </div>

                      {m.opportunityLink ? (
                        <p className="mt-2 text-[11px] font-medium text-slate-500">
                          Unlocks: <span className="text-slate-800">{m.opportunityLink}</span>
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bento-card rounded-2xl border-dashed px-6 py-12 text-center">
              <Map className="mx-auto h-9 w-9 text-[#6C47FF]" />
              <h3 className="mt-3 text-sm font-bold text-slate-900">
                Build your personalized 6-month roadmap
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                Enter your dream goal or click a preset above to get month-by-month skills, free courses, mini-projects, and XP tracking.
              </p>
            </div>
          )}
        </div>
      ) : subTab === "career" ? (
        /* TAB 2: CAREER DISCOVERY QUIZ */
        <div className="space-y-5">
          <div className="bento-card rounded-2xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Not sure which tech or academic career fits you?
              </h3>
              <p className="text-xs text-slate-500">
                Answer 5 quick scenario questions to discover &amp; compare your top career matches.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {QUIZ_QUESTIONS.map((q) => (
                <div
                  key={q.key}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <p className="text-xs font-semibold text-slate-800">
                    {q.question}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {q.options.map((opt) => {
                      const active = answers[q.key] === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [q.key]: opt.value,
                            }))
                          }
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            active
                              ? "bg-[#6C47FF] text-white"
                              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={loadingCareer}
              onClick={runCareerDiscovery}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6C47FF] to-[#8C68FF] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              {loadingCareer ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing Your Strengths...
                </>
              ) : (
                <>
                  <Compass className="h-4 w-4" />
                  Discover My Best Careers
                </>
              )}
            </button>
          </div>

          {careers.length > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                {careers.map((c) => {
                  const selectedForCompare = compareIds.includes(c.id);
                  return (
                    <div
                      key={c.id}
                      className="bento-card flex flex-col justify-between rounded-2xl p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                            {c.match}% Match
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCompareIds((prev) =>
                                prev.includes(c.id)
                                  ? prev.filter((id) => id !== c.id)
                                  : [...prev.slice(-1), c.id]
                              )
                            }
                            className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                              selectedForCompare
                                ? "bg-violet-100 text-[#6C47FF]"
                                : "text-slate-500 hover:bg-slate-100"
                            }`}
                          >
                            {selectedForCompare ? "Comparing" : "Compare"}
                          </button>
                        </div>

                        <h4 className="mt-2.5 text-base font-extrabold text-slate-900">
                          {c.title}
                        </h4>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {c.whatTheyDo}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {c.coreSkills?.map((s) => (
                            <span
                              key={s}
                              className="rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700"
                            >
                              {s}
                            </span>
                          ))}
                        </div>

                        <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-700">
                          <p>
                            <strong>Learn First:</strong> {c.learnFirst}
                          </p>
                          <p>
                            <strong>Starter Project:</strong> {c.starterProject}
                          </p>
                          <p>
                            <strong>Global Opportunities:</strong>{" "}
                            {c.globalOpportunities}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const goal = `Become a ${c.title} and qualify for international internships`;
                          setGoalInput(goal);
                          setSubTab("roadmap");
                          generateRoadmap(goal);
                        }}
                        className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Build 6-Month Roadmap <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {comparedCareers.length === 2 ? (
                <div className="bento-card rounded-2xl p-5">
                  <h4 className="text-sm font-bold text-slate-900">
                    Side-by-Side Comparison: {comparedCareers[0].title} vs{" "}
                    {comparedCareers[1].title}
                  </h4>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 pr-4 font-semibold">Dimension</th>
                          <th className="py-2 pr-4 font-bold text-slate-900">
                            {comparedCareers[0].title}
                          </th>
                          <th className="py-2 font-bold text-slate-900">
                            {comparedCareers[1].title}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        <tr>
                          <td className="py-2.5 pr-4 font-semibold">Start With</td>
                          <td className="py-2.5 pr-4">{comparedCareers[0].learnFirst}</td>
                          <td className="py-2.5">{comparedCareers[1].learnFirst}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 pr-4 font-semibold">First Project</td>
                          <td className="py-2.5 pr-4">{comparedCareers[0].starterProject}</td>
                          <td className="py-2.5">{comparedCareers[1].starterProject}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 pr-4 font-semibold">Global Paths</td>
                          <td className="py-2.5 pr-4">{comparedCareers[0].globalOpportunities}</td>
                          <td className="py-2.5">{comparedCareers[1].globalOpportunities}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : (
        /* TAB 3: AI PROJECT BUILDER */
        <div className="space-y-5">
          <div className="bento-card rounded-2xl p-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Skill Level
                </label>
                <select
                  value={projLevel}
                  onChange={(e) => setProjLevel(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900"
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Preferred Tech
                </label>
                <input
                  type="text"
                  value={projTech}
                  onChange={(e) => setProjTech(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Target Career
                </label>
                <input
                  type="text"
                  value={projCareer}
                  onChange={(e) => setProjCareer(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Time Available
                </label>
                <select
                  value={projTime}
                  onChange={(e) => setProjTime(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900"
                >
                  <option>1 weekend</option>
                  <option>2-3 weeks</option>
                  <option>1-2 months</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={loadingProjects}
              onClick={generateProjects}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6C47FF] to-[#8C68FF] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              {loadingProjects ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Designing Portfolio Projects...
                </>
              ) : (
                <>
                  <Rocket className="h-4 w-4" />
                  Generate Portfolio-Worthy Projects
                </>
              )}
            </button>
          </div>

          {projects.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {projects.map((p) => (
                <div key={p.id} className="bento-card rounded-2xl p-5 space-y-3">
                  <span className="inline-flex rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold text-[#6C47FF]">
                    {p.difficulty}
                  </span>
                  <h4 className="text-base font-extrabold text-slate-900">
                    {p.title}
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {p.problem}
                  </p>

                  <div>
                    <div className="text-[11px] font-bold uppercase text-slate-500">
                      Core Features
                    </div>
                    <ul className="mt-1 list-disc pl-4 text-xs text-slate-700 space-y-1">
                      {p.features?.map((f, idx) => (
                        <li key={idx}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {p.techStack?.map((t) => (
                      <span
                        key={t}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                      >
                        {t}
                      </span>
                    ))}
                  </div>

                  <div>
                    <div className="flex items-center gap-1 text-[11px] font-bold text-slate-500">
                      <FolderTree className="h-3.5 w-3.5" />
                      GitHub Structure
                    </div>
                    <pre className="mt-1 overflow-x-auto rounded-xl bg-slate-900 p-2.5 text-[11px] text-emerald-300">
                      {p.folderStructure}
                    </pre>
                  </div>

                  <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-950">
                    <strong className="text-emerald-800">Interview Pitch: </strong>
                    {p.interviewPitch}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
