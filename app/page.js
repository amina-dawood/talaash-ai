"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  ChevronRight,
  Crown,
  Database,
  FilePenLine,
  Globe2,
  Home,
  LayoutList,
  LogIn,
  LogOut,
  Map,
  Menu,
  Mic,
  Rocket,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import AuthDialog from "@/app/components/AuthDialog";
import CopilotView from "@/app/components/CopilotView";
import DashboardHome from "@/app/components/DashboardHome";
import DigestDialog from "@/app/components/DigestDialog";
import EmptyState from "@/app/components/EmptyState";
import GlobalRadar from "@/app/components/GlobalRadar";
import GrowthStudioView from "@/app/components/GrowthStudioView";
import InterviewView from "@/app/components/InterviewView";
import OpportunityCard from "@/app/components/OpportunityCard";
import ProfileForm from "@/app/components/ProfileForm";
import ResultsToolbar from "@/app/components/ResultsToolbar";
import SkeletonList from "@/app/components/SkeletonList";
import StatsBar from "@/app/components/StatsBar";
import Toast from "@/app/components/Toast";
import TrackerView from "@/app/components/TrackerView";
import { TYPES } from "@/lib/fallback";

const PROFILE_STORAGE_KEY = "talaash.profile.v2";
const SAVED_STORAGE_KEY = "talaash.saved";
const TRACKER_META_KEY = "talaash.trackerMeta";
const DRAFTS_STORAGE_KEY = "talaash.drafts";
const GROWTH_STORAGE_KEY = "talaash.growth";

const DEFAULT_PROFILE = {
  degree: "",
  city: "",
  cgpa: "",
  ielts: "",
  skillsList: [],
  interests: "",
  cvSummary: "",
  types: [],
  remoteOk: true,
  zeroExp: false,
};

function computeTypeCounts(list) {
  const counts = {};
  for (const t of TYPES) counts[t] = 0;
  for (const item of list) {
    if (item?.type && counts[item.type] !== undefined) {
      counts[item.type] += 1;
    }
  }
  return counts;
}

function filterAndSortItems(list, query, activeType, sortBy) {
  const q = query.trim().toLowerCase();
  const filtered = list.filter((item) => {
    if (activeType !== "all" && item.type !== activeType) return false;
    if (!q) return true;
    const haystack = `${item.title || ""} ${item.org || ""} ${item.city || ""} ${item.country || ""}`.toLowerCase();
    return haystack.includes(q);
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === "score") {
      return (Number(b.score) || 0) - (Number(a.score) || 0);
    }
    if (sortBy === "deadline-desc") {
      return String(b.deadline || "").localeCompare(String(a.deadline || ""));
    }
    return String(a.deadline || "").localeCompare(String(b.deadline || ""));
  });
}

export default function HomePage() {
  const [activeNav, setActiveNav] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cvPanelKey, setCvPanelKey] = useState(0);
  const [openCvOnDiscover, setOpenCvOnDiscover] = useState(false);

  const [globalSearch, setGlobalSearch] = useState("");
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);

  const [studentStage, setStudentStage] = useState("final-year");
  const [roadmapData, setRoadmapData] = useState(null);
  const [completedMilestones, setCompletedMilestones] = useState([]);

  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [lang, setLang] = useState("en");
  const [hydrated, setHydrated] = useState(false);
  const [cvAnalysis, setCvAnalysis] = useState(null);
  const [profileCollapsed, setProfileCollapsed] = useState(false);

  const [results, setResults] = useState([]);
  const [resultLang, setResultLang] = useState("en");
  const [source, setSource] = useState(null);
  const [appliedTypes, setAppliedTypes] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const [allOpenItems, setAllOpenItems] = useState([]);
  const [savedItems, setSavedItems] = useState([]);
  const [trackerMeta, setTrackerMeta] = useState({});
  const [draftsByKey, setDraftsByKey] = useState({});

  const [copilotItem, setCopilotItem] = useState(null);
  const [interviewItem, setInterviewItem] = useState(null);

  const [query, setQuery] = useState("");
  const [activeType, setActiveType] = useState("all");
  const [sortBy, setSortBy] = useState("score");

  const [digestOpen, setDigestOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const syncTimerRef = useRef(null);

  async function hydrateFromServerState() {
    try {
      const res = await fetch("/api/user/state");
      if (!res.ok) return;
      const data = await res.json();
      const s = data?.state;
      if (!s || typeof s !== "object") return;
      if (s.profile) setProfile({ ...DEFAULT_PROFILE, ...s.profile });
      if (s.lang === "en" || s.lang === "ur") setLang(s.lang);
      if (s.studentStage) setStudentStage(s.studentStage);
      if (s.roadmapData) setRoadmapData(s.roadmapData);
      if (Array.isArray(s.completedMilestones))
        setCompletedMilestones(s.completedMilestones);
      if (s.cvAnalysis) setCvAnalysis(s.cvAnalysis);
      if (Array.isArray(s.savedItems)) setSavedItems(s.savedItems);
      if (s.trackerMeta && typeof s.trackerMeta === "object")
        setTrackerMeta(s.trackerMeta);
      if (s.draftsByKey && typeof s.draftsByKey === "object")
        setDraftsByKey(s.draftsByKey);
    } catch {
      // Ignore network errors.
    }
  }

  useEffect(() => {
    try {
      const rawProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile);
        if (parsed && typeof parsed === "object") {
          setProfile({
            ...DEFAULT_PROFILE,
            ...parsed,
            skillsList: Array.isArray(parsed.skillsList) ? parsed.skillsList : [],
            types: Array.isArray(parsed.types) ? parsed.types : [],
            remoteOk: parsed.remoteOk !== false,
            zeroExp: Boolean(parsed.zeroExp),
          });
          if (parsed.lang === "ur" || parsed.lang === "en") setLang(parsed.lang);
        }
      }
      const rawSaved = localStorage.getItem(SAVED_STORAGE_KEY);
      if (rawSaved) {
        const parsedSaved = JSON.parse(rawSaved);
        if (Array.isArray(parsedSaved)) setSavedItems(parsedSaved);
      }
      const rawMeta = localStorage.getItem(TRACKER_META_KEY);
      if (rawMeta) {
        const parsedMeta = JSON.parse(rawMeta);
        if (parsedMeta && typeof parsedMeta === "object") setTrackerMeta(parsedMeta);
      }
      const rawDrafts = localStorage.getItem(DRAFTS_STORAGE_KEY);
      if (rawDrafts) {
        const parsedDrafts = JSON.parse(rawDrafts);
        if (parsedDrafts && typeof parsedDrafts === "object")
          setDraftsByKey(parsedDrafts);
      }
      const rawGrowth = localStorage.getItem(GROWTH_STORAGE_KEY);
      if (rawGrowth) {
        const parsedGrowth = JSON.parse(rawGrowth);
        if (parsedGrowth?.studentStage) setStudentStage(parsedGrowth.studentStage);
        if (parsedGrowth?.roadmapData) setRoadmapData(parsedGrowth.roadmapData);
        if (Array.isArray(parsedGrowth?.completedMilestones))
          setCompletedMilestones(parsedGrowth.completedMilestones);
      }
    } catch {
      // Ignore storage errors.
    } finally {
      setHydrated(true);
    }

    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          hydrateFromServerState();
        }
      })
      .catch(() => {});

    fetch("/api/items")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.items)) setAllOpenItems(data.items);
      })
      .catch(() => {});

    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ ...profile, lang }));
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedItems));
      localStorage.setItem(TRACKER_META_KEY, JSON.stringify(trackerMeta));
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(draftsByKey));
      localStorage.setItem(
        GROWTH_STORAGE_KEY,
        JSON.stringify({ studentStage, roadmapData, completedMilestones })
      );
    } catch {
      // Ignore storage quota errors.
    }

    if (!user) return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      fetch("/api/user/state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          state: {
            profile,
            lang,
            studentStage,
            roadmapData,
            completedMilestones,
            cvAnalysis,
            savedItems,
            trackerMeta,
            draftsByKey,
          },
        }),
      }).catch(() => {});
    }, 600);
  }, [
    profile,
    lang,
    studentStage,
    roadmapData,
    completedMilestones,
    cvAnalysis,
    savedItems,
    trackerMeta,
    draftsByKey,
    hydrated,
    user,
  ]);

  function showToast(message, type = "success") {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
    showToast("Signed out.", "success");
  }

  function handleOpenCvUpload() {
    setProfileCollapsed(false);
    setOpenCvOnDiscover(true);
    setCvPanelKey((k) => k + 1);
    setActiveNav("discover");
    setMobileMenuOpen(false);
  }

  function handleToggleMilestone(id) {
    setCompletedMilestones((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function handleGlobalSearchSubmit(e) {
    e.preventDefault();
    const term = globalSearch.trim();
    if (!term) return;
    const updated = { ...profile, interests: term, types: [] };
    setProfile(updated);
    setActiveNav("discover");
    runMatch(updated);
  }

  function handleToggleSave(item) {
    setSavedItems((prev) => {
      const exists = prev.some((s) => String(s.id) === String(item.id));
      const next = exists
        ? prev.filter((s) => String(s.id) !== String(item.id))
        : [item, ...prev];
      showToast(
        exists ? "Removed from Command Center" : "Added to Command Center",
        "success"
      );
      return next;
    });
  }

  function handleUpdateTrackerMeta(itemId, nextEntry) {
    setTrackerMeta((prev) => ({ ...prev, [itemId]: nextEntry }));
  }

  function handleSaveDraft(key, entry) {
    setDraftsByKey((prev) => ({ ...prev, [key]: entry }));
  }

  function openInCopilot(item) {
    setCopilotItem(item);
    setActiveNav("copilot");
    setMobileMenuOpen(false);
  }

  function openInInterview(item) {
    setInterviewItem(item);
    setActiveNav("interview");
    setMobileMenuOpen(false);
  }

  function handleLanguageChange(nextLang) {
    if (nextLang === lang) return;
    setLang(nextLang);
    showToast(
      nextLang === "ur"
        ? "Language switched to Roman Urdu"
        : "Language switched to English",
      "success"
    );
    if (hasSearched && results.length > 0 && !loading) {
      runMatch(profile, nextLang);
    }
  }

  async function runMatch(overrideProfile, overrideLang) {
    const targetProfile = overrideProfile || profile;
    const targetLang = overrideLang || lang;
    setLoading(true);
    setHasSearched(true);
    setQuery("");
    setActiveType("all");
    setSortBy("score");

    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: {
            degree: targetProfile.degree,
            city: targetProfile.city,
            cgpa: targetProfile.cgpa,
            ielts: targetProfile.ielts,
            skills: targetProfile.skillsList.join(", "),
            interests: targetProfile.interests,
            cvSummary: targetProfile.cvSummary,
            types: targetProfile.types,
            remoteOk: targetProfile.remoteOk,
            zeroExp: targetProfile.zeroExp,
            stage: studentStage,
          },
          lang: targetLang,
        }),
      });
      const data = await res.json();
      setResults(Array.isArray(data.results) ? data.results : []);
      setSource(data.source === "ai" ? "ai" : "fallback");
      setAppliedTypes(
        Array.isArray(data?.meta?.appliedTypes) ? data.meta.appliedTypes : []
      );
      setResultLang(targetLang);
      setProfileCollapsed(true);
    } catch {
      showToast("Could not fetch matches. Please try again.", "error");
      setResults([]);
      setSource("fallback");
    } finally {
      setLoading(false);
    }
  }

  function handleResetProfile() {
    setProfile(DEFAULT_PROFILE);
    setCvAnalysis(null);
    setLang("en");
    setResults([]);
    setSource(null);
    setAppliedTypes([]);
    setHasSearched(false);
    setProfileCollapsed(false);
  }

  const savedIds = useMemo(
    () => new Set(savedItems.map((item) => String(item.id))),
    [savedItems]
  );

  const matchTypeCounts = useMemo(() => computeTypeCounts(results), [results]);
  const visibleMatches = useMemo(
    () => filterAndSortItems(results, query, activeType, sortBy),
    [results, query, activeType, sortBy]
  );

  // Streamlined 7-item sidebar — zero redundancy
  const navItems = [
    { id: "dashboard", label: "Dashboard", Icon: Home },
    { id: "growth", label: "Career & Roadmap", Icon: Map },
    { id: "discover", label: "Discover & Match", Icon: Sparkles },
    { id: "radar", label: "Global Radar", Icon: Globe2, badge: allOpenItems.length || null },
    { id: "copilot", label: "AI Copilot", Icon: FilePenLine },
    { id: "interview", label: "Interview Coach", Icon: Mic },
    { id: "tracker", label: "Command Center", Icon: LayoutList, badge: savedItems.length || null },
  ];

  const digestResults =
    activeNav === "tracker" && savedItems.length > 0
      ? savedItems
      : results.length > 0
      ? results
      : allOpenItems.slice(0, 5);

  const userInitials = user?.name
    ? user.name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "TA";

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-gradient-to-b from-[#151230] via-[#121028] to-[#0E0C22] text-slate-200">
      <div className="p-4">
        <button
          type="button"
          onClick={() => setActiveNav("dashboard")}
          className="flex w-full items-center gap-2.5 px-2 py-1.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7B5CFF] to-[#5232E8] text-white shadow-lg shadow-violet-900/50">
            <Rocket className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-white">
              Talash AI
            </div>
            <div className="text-[10px] font-medium text-violet-300/80">
              Grow. Match. Achieve.
            </div>
          </div>
        </button>

        <nav aria-label="Main Navigation" className="mt-6 space-y-1">
          {navItems.map(({ id, label, Icon, badge }) => {
            const active = activeNav === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setOpenCvOnDiscover(false);
                  setActiveNav(id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                  active
                    ? "bg-gradient-to-r from-[#6C47FF] to-[#8C68FF] text-white shadow-[0_6px_18px_rgba(108,71,255,0.42)]"
                    : "text-slate-300 hover:bg-white/6 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </span>
                {active ? (
                  <ChevronRight className="h-3.5 w-3.5 opacity-90" />
                ) : badge ? (
                  <span className="rounded-full bg-rose-500/90 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                    {badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 p-4 pb-14">
        {user ? (
          <div className="rounded-2xl border border-violet-500/25 bg-gradient-to-br from-[#231B4D] to-[#1A153A] p-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7B5CFF] to-[#5232E8] text-xs font-bold text-white">
                {userInitials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold text-white">
                  {user.name}
                </div>
                <div className="truncate text-[10px] text-violet-300/80">
                  {user.email}
                </div>
              </div>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                <Database className="h-3 w-3" />
                SQLite Synced
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-300 hover:text-rose-300"
              >
                <LogOut className="h-3 w-3" />
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-violet-400/25 bg-gradient-to-br from-[#271C59] to-[#19143B] p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Crown className="h-4 w-4 text-amber-400" />
              Save Your Journey
            </div>
            <p className="mt-1 text-[11px] leading-snug text-violet-200/80">
              Sign in to sync your roadmap, CV, and tracked items in SQLite.
            </p>
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-full bg-gradient-to-r from-[#F9D9B8] to-[#F3B5F7] px-3 py-1.5 text-[11px] font-extrabold text-[#1A134B] transition hover:opacity-95"
            >
              Sign In Free →
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setActiveNav("growth")}
          className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5 text-left transition hover:bg-white/10"
        >
          <div>
            <div className="text-xs font-bold text-white">Need Guidance?</div>
            <div className="text-[10px] text-slate-400">
              Build Roadmap &amp; Projects
            </div>
          </div>
          <img
            src="/images/ai-bot.jpg"
            alt=""
            className="h-9 w-9 rounded-full border border-violet-400/40 object-cover"
          />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F5FB] text-slate-900">
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {SidebarContent}
      </aside>

      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 flex bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="relative w-64 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-4 z-10 rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/70 bg-[#F4F5FB]/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 shadow-2xs hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form
              onSubmit={handleGlobalSearchSubmit}
              className="relative flex w-full max-w-md items-center"
            >
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search jobs, internships, conferences, scholarships..."
                className="w-full rounded-full border border-slate-200/90 bg-white py-2 pl-10 pr-4 text-xs text-slate-800 shadow-2xs placeholder:text-slate-400 focus:border-[#6C47FF] focus:outline-none focus:ring-2 focus:ring-[#6C47FF]/20"
              />
            </form>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-full border border-slate-200 bg-white p-0.5 shadow-2xs">
              <button
                type="button"
                aria-pressed={lang === "en"}
                onClick={() => handleLanguageChange("en")}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  lang === "en"
                    ? "bg-[#6C47FF] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                English
              </button>
              <button
                type="button"
                aria-pressed={lang === "ur"}
                onClick={() => handleLanguageChange("ur")}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  lang === "ur"
                    ? "bg-[#6C47FF] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Roman Urdu
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDigestOpen(true)}
              title="Send Email Digest"
              aria-label="Send opportunity digest"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:border-violet-300 hover:text-[#6C47FF]"
            >
              <Bell className="h-4 w-4" />
              {savedItems.length > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white">
                  {savedItems.length}
                </span>
              ) : null}
            </button>

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                title={`Signed in as ${user.name} (click to sign out)`}
                className="flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white pl-1.5 pr-3 text-xs font-bold text-slate-800 shadow-2xs hover:bg-slate-50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#6C47FF] to-[#9B6DFF] text-[10px] font-bold text-white">
                  {userInitials}
                </span>
                <span className="hidden sm:inline">{user.name.split(" ")[0]}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1A134B] px-3.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#2A2070]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-5 sm:px-6">
          {activeNav === "dashboard" ? (
            <DashboardHome
              studentStage={studentStage}
              setStudentStage={setStudentStage}
              roadmapData={roadmapData}
              completedMilestones={completedMilestones}
              allOpenItems={allOpenItems}
              results={results}
              cvAnalysis={cvAnalysis}
              savedItems={savedItems}
              draftsByKey={draftsByKey}
              profile={profile}
              user={user}
              lang={lang}
              onNavigate={(nav) => {
                setOpenCvOnDiscover(false);
                setActiveNav(nav);
              }}
              onOpenCvUpload={handleOpenCvUpload}
              onOpenCopilot={openInCopilot}
              onOpenAuth={() => setAuthOpen(true)}
            />
          ) : activeNav === "growth" ? (
            <GrowthStudioView
              studentStage={studentStage}
              profile={profile}
              lang={lang}
              roadmapData={roadmapData}
              setRoadmapData={setRoadmapData}
              completedMilestones={completedMilestones}
              onToggleMilestone={handleToggleMilestone}
              onApplyGoalAndMatch={(goalText) => {
                const updated = { ...profile, interests: goalText, types: [] };
                setProfile(updated);
                setActiveNav("discover");
                runMatch(updated);
              }}
              onNotifyToast={showToast}
            />
          ) : activeNav === "discover" ? (
            <div className="space-y-5">
              <ProfileForm
                key={cvPanelKey}
                profile={profile}
                setProfile={setProfile}
                lang={lang}
                setLang={handleLanguageChange}
                loading={loading}
                cvAnalysis={cvAnalysis}
                setCvAnalysis={setCvAnalysis}
                collapsed={profileCollapsed}
                setCollapsed={hasSearched ? setProfileCollapsed : null}
                initialShowCv={openCvOnDiscover}
                onSubmit={(submittedProfile) => runMatch(submittedProfile)}
                onReset={handleResetProfile}
                onNotifyToast={showToast}
              />

              {loading ? (
                <SkeletonList />
              ) : !hasSearched ? (
                <EmptyState variant="before-search" />
              ) : results.length === 0 ? (
                <EmptyState
                  variant="no-results"
                  appliedTypes={appliedTypes}
                  onClearTypeFilter={() => {
                    const cleared = { ...profile, types: [] };
                    setProfile(cleared);
                    runMatch(cleared);
                  }}
                />
              ) : (
                <div className="space-y-4">
                  <StatsBar results={results} source={source} />
                  <ResultsToolbar
                    query={query}
                    setQuery={setQuery}
                    activeType={activeType}
                    setActiveType={setActiveType}
                    typeCounts={matchTypeCounts}
                    sortBy={sortBy}
                    setSortBy={setSortBy}
                    showScoreSort={true}
                    showDigestButton={true}
                    digestDisabled={results.length === 0}
                    onOpenDigest={() => setDigestOpen(true)}
                  />
                  {visibleMatches.length === 0 ? (
                    <EmptyState
                      variant="no-filtered"
                      onResetFilters={() => {
                        setQuery("");
                        setActiveType("all");
                      }}
                    />
                  ) : (
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                      {visibleMatches.map((item) => (
                        <OpportunityCard
                          key={item.id}
                          item={item}
                          lang={resultLang}
                          isSaved={savedIds.has(String(item.id))}
                          onToggleSave={handleToggleSave}
                          onOpenCopilot={openInCopilot}
                          onOpenInterview={openInInterview}
                          onNotifyToast={showToast}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : activeNav === "radar" ? (
            <GlobalRadar
              items={allOpenItems}
              lang={lang}
              savedIds={savedIds}
              onToggleSave={handleToggleSave}
              onOpenCopilot={openInCopilot}
              onOpenInterview={openInInterview}
              onNotifyToast={showToast}
            />
          ) : activeNav === "copilot" ? (
            <CopilotView
              allItems={allOpenItems}
              selectedItem={copilotItem}
              onSelectItem={setCopilotItem}
              profile={profile}
              user={user}
              lang={lang}
              draftsByKey={draftsByKey}
              onSaveDraft={handleSaveDraft}
              onNotifyToast={showToast}
            />
          ) : activeNav === "interview" ? (
            <InterviewView
              allItems={allOpenItems}
              selectedItem={interviewItem}
              onSelectItem={setInterviewItem}
              profile={profile}
              lang={lang}
              onNotifyToast={showToast}
            />
          ) : (
            <TrackerView
              savedItems={savedItems}
              trackerMeta={trackerMeta}
              onUpdateMeta={handleUpdateTrackerMeta}
              onRemoveItem={handleToggleSave}
              onOpenCopilot={openInCopilot}
              onOpenInterview={openInInterview}
              onOpenDigest={() => setDigestOpen(true)}
              onNavigate={(nav) => {
                setOpenCvOnDiscover(false);
                setActiveNav(nav);
              }}
              onNotifyToast={showToast}
            />
          )}
        </main>
      </div>

      <AuthDialog
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={(u) => {
          setUser(u);
          hydrateFromServerState();
        }}
        onNotifyToast={showToast}
      />

      <DigestDialog
        open={digestOpen}
        onClose={() => setDigestOpen(false)}
        results={digestResults}
        profile={profile}
        onNotifyToast={showToast}
      />

      <Toast toast={toast} />
    </div>
  );
}
