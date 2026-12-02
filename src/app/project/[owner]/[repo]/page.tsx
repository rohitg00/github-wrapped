"use client";

import { CURRENT_YEAR, editionWindow, parseEdition } from "@/lib/edition";

import { useEffect, useState, useCallback } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, ChevronLeft, Pause, Play, Home } from "lucide-react";
import Link from "next/link";

// Import slide components
import ProjectIntroSlide from "./slides/ProjectIntroSlide";
import ProjectStatsSlide from "./slides/ProjectStatsSlide";
import ProjectContributorsSlide from "./slides/ProjectContributorsSlide";
import ProjectReleasesSlide from "./slides/ProjectReleasesSlide";
import ProjectActivitySlide from "./slides/ProjectActivitySlide";
import ProjectImpactSlide from "./slides/ProjectImpactSlide";
import ProjectSummarySlide from "./slides/ProjectSummarySlide";
import AudioPlayer from "@/components/AudioPlayer";

export interface ProjectData {
  type: string;
  year: number;
  period?: { isYearToDate: boolean; through: string };
  sample?: boolean;
  repository: {
    name: string;
    nameWithOwner: string;
    description: string;
    url: string;
    createdAt: string;
    owner: {
      login: string;
      avatarUrl: string;
      name: string;
    };
    primaryLanguage: { name: string; color: string } | null;
    languages: Array<{ name: string; color: string; percentage: string }>;
    topics: string[];
    license: string | null;
  };
  stats: {
    stars: { total: number; gainedInYear: number };
    forks: { total: number; gainedInYear: number };
    watchers: number;
    issues: { total: number; open: number; closed: number; createdInYear: number };
    pullRequests: { total: number; open: number; merged: number; createdInYear: number; mergedInYear: number };
    commits: { totalInYear: number; monthly: Record<string, number>; sampleComplete?: boolean; weekly: Array<{ week: string; count: number }> };
    contributors: { total: number; totalInYear?: number; top: Array<{ login: string; avatarUrl: string; contributions: number }> };
  };
  releases: {
    countInYear: number;
    assetDownloadsForYearReleases: number;
    releases: Array<{
      name: string;
      tagName: string;
      publishedAt: string;
      downloads: number;
      assets: Array<{ name: string; downloads: number }>;
    }>;
  };
  activity: {
    monthlyCommits: Record<string, number>;
    weeklyCommits: Array<{ week: string; count: number }>;
  };
  personality: {
    archetype: string;
    title: string;
    emoji: string;
    tagline: string;
    description: string;
    traits: Array<{ name: string; description: string; icon: string }>;
  };
}

function projectSample(year: number): ProjectData {
  const period = editionWindow(year);
  const monthly = Object.fromEntries([25, 32, 41, 23, 20, 38, 44, 62, 54, 61, 71, 14]
    .slice(0, Number(period.through.slice(5, 7))).map((count, i) => [`${year}-${String(i + 1).padStart(2, "0")}`, count]));
  return {
    type: "project", year, period, sample: true,
    repository: { name: "example-project", nameWithOwner: "octocat/example-project", description: "An illustrative open-source project and its community.", url: "https://github.com/octocat", createdAt: "2024-02-09T12:00:00Z",
      owner: { login: "octocat", avatarUrl: "", name: "Octocat" }, primaryLanguage: { name: "Go", color: "#00add8" }, languages: [{ name: "Go", color:"#00add8", percentage:"100.0" }], topics: ["kubernetes", "open-source"], license: "Apache-2.0" },
    stats: { stars: { total: 1220, gainedInYear: 418 }, forks: { total: 95, gainedInYear: 38 }, watchers: 0,
      issues: { total: 0, open: 0, closed: 0, createdInYear: 95 },
      pullRequests: { total: 0, open: 0, merged: 0, createdInYear: 197, mergedInYear: 173 },
      commits: { totalInYear: Object.values(monthly).reduce((a, b) => a + b, 0), monthly, sampleComplete: true, weekly: [] },
      contributors: { total: 21, totalInYear: 21, top: [] } },
    releases: { countInYear: 6, assetDownloadsForYearReleases: 8420, releases: [{ name:"Version 1.0", tagName:"v1.0.0", publishedAt:`${year}-06-01T00:00:00Z`, downloads: 3120, assets: [] }] },
    activity: { monthlyCommits: monthly, weeklyCommits: [] },
    personality: { archetype:"growing-project", title:"The Community Builder", emoji:"🌱", tagline:"Better because you built it together.", description:"A growing open-source community.", traits: [] },
  };
}

const slides = [
    { component: ProjectIntroSlide, duration: 6000 },
    { component: ProjectStatsSlide, duration: 8000 },
    { component: ProjectContributorsSlide, duration: 7000 },
    { component: ProjectReleasesSlide, duration: 7000 },
    { component: ProjectActivitySlide, duration: 8000 },
    { component: ProjectImpactSlide, duration: 7000 },
    { component: ProjectSummarySlide, duration: 0 },
  ];

export default function ProjectWrappedPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const owner = params.owner as string;
  const repo = params.repo as string;

  const demo = searchParams.get("demo") === "true";
  const year = parseEdition(searchParams.get("year")) ?? CURRENT_YEAR;

  const [data, setData] = useState<ProjectData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(true);
  const [progress, setProgress] = useState(0);



  const currentDuration = slides[currentSlide]?.duration || 0;

  // Fetch data on mount
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError(null);
        
        if (demo) { setData(projectSample(year)); return; }
        const response = await fetch(`/api/project?owner=${encodeURIComponent(owner)}&name=${encodeURIComponent(repo)}&year=${year}`);
        const result = await response.json();
        
        if (!response.ok) {
          throw new Error(result.error || "Failed to fetch data");
        }
        
        setData(result);
      } catch (err: any) {
        console.error("Error:", err);
        setError(err.message || "Failed to fetch data");
      } finally {
        setLoading(false);
      }
    }
    
    loadData();
  }, [owner, repo, year, demo]);

  const handleNext = useCallback(() => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(prev => prev + 1);
      setProgress(0);
    }
  }, [currentSlide, slides.length]);

  const handlePrev = () => {
    if (currentSlide > 0) {
      setCurrentSlide(prev => prev - 1);
      setProgress(0);
    }
  };

  const handleNavigateToSlide = useCallback((index: number) => {
    setCurrentSlide(index);
    setProgress(0);
  }, []);

  // Auto-advance slides
  useEffect(() => {
    if (isPaused || currentSlide >= slides.length - 1 || currentDuration === 0 || !data) {
      return;
    }

    const startTime = Date.now();
    
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min((elapsed / currentDuration) * 100, 100);
      setProgress(newProgress);

      if (elapsed >= currentDuration) {
        handleNext();
      }
    }, 50);

    return () => clearInterval(interval);
  }, [currentSlide, isPaused, currentDuration, handleNext, data, slides.length]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, select, textarea, button, a, [contenteditable]")) return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === "p") {
        setIsPaused(prev => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleNext]);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f0d]">
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-12 h-12 border-2 border-emerald-500 border-t-transparent rounded-full mx-auto mb-4"
          />
          <p className="text-gray-400">Generating project wrapped...</p>
          <p className="text-gray-600 text-sm mt-2">Fetching data for {owner}/{repo}</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f0d]">
        <div className="text-center max-w-md p-8">
          <div className="text-6xl mb-4">😔</div>
          <h1 className="text-2xl font-bold text-white mb-2">Something went wrong</h1>
          <p className="text-gray-400 mb-6">{error || "Could not load data"}</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 text-white font-semibold hover:bg-emerald-600 transition-colors"
          >
            <Home className="w-5 h-5" />
            Try Again
          </Link>
        </div>
      </div>
    );
  }

  const CurrentSlideComponent = slides[currentSlide].component;
  const isSummarySlide = currentSlide === slides.length - 1;

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden bg-mesh">
      {/* Background gradients */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-gradient-radial from-emerald-900/20 to-transparent" />
        <div className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-gradient-radial from-cyan-900/20 to-transparent" />
      </div>

      {data && <p className="absolute z-30 top-[76px] left-0 right-0 text-center font-mono text-[10px] tracking-widest text-lime-300">{year}{data.sample ? " / SAMPLE DATA" : data.period?.isYearToDate ? ` / YEAR TO DATE · ${data.period.through} UTC` : " / FULL YEAR"}</p>}
      {/* Top Controls */}
      <div className="absolute top-6 right-6 z-50 flex items-center gap-3">
        <button
          aria-label={isPaused ? "Play story" : "Pause story"}
            onClick={() => setIsPaused(prev => !prev)}
          className="p-3 rounded-full bg-white/5 hover:bg-white/10 border border-emerald-500/20 transition-all"
        >
          {isPaused ? <Play className="w-5 h-5 text-white" /> : <Pause className="w-5 h-5 text-white" />}
        </button>
      </div>

      {/* Home Link */}
      <Link
        href="/"
        className="absolute top-6 left-6 z-50 p-3 rounded-full bg-white/5 hover:bg-white/10 border border-emerald-500/20 transition-all"
      >
        <Home className="w-5 h-5 text-white" />
      </Link>

      {/* Progress Bars */}
      <div className="absolute top-0 left-0 right-0 z-40 flex gap-1 p-4">
        {slides.map((_, idx) => (
          <div key={idx} className="flex-1 h-1 rounded-full overflow-hidden bg-white/10">
            <motion.div
              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500"
              initial={{ width: "0%" }}
              animate={{
                width: idx < currentSlide ? "100%" : idx === currentSlide ? `${progress}%` : "0%",
              }}
              transition={{ duration: 0.1 }}
            />
          </div>
        ))}
      </div>

      {/* Main Content */}
      <div className="w-full max-w-5xl min-h-[100svh] flex items-center justify-center px-4 pt-24 pb-28">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            transition={{ duration: 0.5 }}
            className="w-full h-full flex items-center justify-center"
            data-slide-content
          >
            {isSummarySlide ? (
              <ProjectSummarySlide 
                data={data} 
                onNext={handleNext} 
                onNavigateToSlide={handleNavigateToSlide}
                totalSlides={slides.length}
              />
            ) : (
              <CurrentSlideComponent data={data} onNext={handleNext} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation Controls */}
      <div className="absolute bottom-8 left-0 right-0 flex justify-center items-center gap-8 z-40">
        <button
          aria-label="Previous chapter" onClick={handlePrev}
          disabled={currentSlide === 0}
          className={`p-3 rounded-full transition-all ${
            currentSlide === 0
              ? "opacity-0 cursor-default"
              : "bg-white/5 hover:bg-white/10 border border-emerald-500/20 text-white"
          }`}
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-2">
          {slides.map((_, idx) => (
            <button
              key={idx}
              aria-label={`Chapter ${idx + 1}`}
              aria-current={idx === currentSlide ? "step" : undefined}
              onClick={() => {
                setCurrentSlide(idx);
                setProgress(0);
              }}
              className={`transition-all duration-300 rounded-full ${
                idx === currentSlide
                  ? "w-8 h-2 bg-gradient-to-r from-emerald-500 to-cyan-500"
                  : "w-2 h-2 bg-white/20 hover:bg-white/40"
              }`}
            />
          ))}
        </div>

        {currentSlide < slides.length - 1 && (
          <button
            aria-label="Next chapter" onClick={handleNext}
            className="p-3 rounded-full bg-white/5 hover:bg-white/10 border border-emerald-500/20 text-white transition-all"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}

        {currentSlide === slides.length - 1 && <div className="w-12" />}
      </div>

      {/* Keyboard hint */}
      <div className="absolute bottom-4 left-4 text-xs text-gray-600">
        Use ← → arrows to navigate
      </div>

      {/* Lofi Music Player */}
      <AudioPlayer />
    </div>
  );
}
