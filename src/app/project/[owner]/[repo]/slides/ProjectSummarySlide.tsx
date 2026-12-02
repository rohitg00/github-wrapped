"use client";

import ShareStudio from "@/components/ShareStudio";
import { peakMonth, repositoryHook, rhythmLine } from "@/lib/share-metrics";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { Star, GitPullRequest, Users, Tag, Flame } from "lucide-react";
import Link from "next/link";
import confetti from "canvas-confetti";
import type { ProjectData } from "../page";

interface Props {
  data: ProjectData;
  onNext: () => void;
  onNavigateToSlide?: (index: number) => void;
  totalSlides?: number;
}

export default function ProjectSummarySlide({ data }: Props) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const duration = 4000;
    const animationEnd = Date.now() + duration;
    const colors = ["#10b981", "#06b6d4", "#14b8a6", "#22d3ee", "#fbbf24"];

    const interval = setInterval(() => {
      if (Date.now() > animationEnd) {
        clearInterval(interval);
        return;
      }

      confetti({
        particleCount: 30,
        spread: 60,
        origin: { x: Math.random(), y: 0.6 },
        colors,
      });
    }, 250);

    return () => clearInterval(interval);
  }, []);

  // Extract values safely
  const repoName = data.repository?.name || "Project";
  const fullName = data.repository?.nameWithOwner || "owner/repo";
  const avatarUrl = data.repository?.owner?.avatarUrl || "";
  const starsGained = data.stats?.stars?.gainedInYear || 0;
  const contributors = data.stats?.contributors?.totalInYear ?? 0;
  const mergedPRs = data.stats?.pullRequests?.mergedInYear || 0;
  const totalCommits = data.stats?.commits?.totalInYear || 0;
  const totalReleases = data.releases?.countInYear || 0;
  const totalDownloads = data.releases?.assetDownloadsForYearReleases || 0;
  const personality = data.personality || { title: "Innovator", emoji: "🚀", tagline: "Building the future" };

  const statsForDisplay = [
    { icon: Star, label: "Stars Gained", value: starsGained.toLocaleString(), color: "#eab308" },
    { icon: Users, label: "Contributors", value: contributors.toLocaleString(), color: "#10b981" },
    { icon: GitPullRequest, label: "PRs Merged", value: mergedPRs.toLocaleString(), color: "#06b6d4" },
    { icon: Tag, label: "Downloads", value: formatNumber(totalDownloads), color: "#a855f7" },
    { icon: Flame, label: "Commits", value: totalCommits.toLocaleString(), color: "#f59e0b" },
    { icon: Tag, label: "Releases", value: totalReleases.toLocaleString(), color: "#ec4899" },
  ];

  const sampled = data.stats.commits.sampleComplete === false;
  const peak = peakMonth(data.activity.monthlyCommits);
  return (
    <div className="flex flex-col items-center justify-center h-full px-4">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-3xl md:text-4xl font-black text-center mb-5 text-white"
      >
        That's a wrap! 🎬
      </motion.h1>

      {/* Visual Card Preview */}
      <motion.div
        initial={{ y: 50, opacity: 0, rotateX: 20 }}
        animate={{ y: 0, opacity: 1, rotateX: 0 }}
        transition={{ delay: 0.3, type: "spring" }}
        className="relative w-full max-w-sm overflow-hidden rounded-3xl shadow-2xl"
        style={{ backgroundColor: "#0a0f0d" }}
      >
        <div 
          className="relative p-5 pb-14"
          style={{ background: "linear-gradient(135deg, #059669 0%, #0d9488 50%, #0891b2 100%)" }}
        >
          <div className="relative flex justify-center">
            {avatarUrl && (
              <img
                src={avatarUrl}
                alt={repoName}
                className="w-16 h-16 rounded-full border-4 border-white shadow-xl"
              />
            )}
          </div>
          <h2 className="relative text-lg font-black text-white text-center mt-2">{repoName}</h2>
          <p className="relative text-white/80 text-center text-xs">{data.year} Project Wrapped</p>
        </div>

        <div className="relative -mt-8 mx-4">
          <div 
            className="grid grid-cols-2 gap-1.5 p-2.5 rounded-xl"
            style={{ backgroundColor: "#0d1512", border: "1px solid rgba(16, 185, 129, 0.2)" }}
          >
            {statsForDisplay.map((stat) => (
              <div key={stat.label} className="p-2 rounded-lg" style={{ backgroundColor: "rgba(255,255,255,0.05)" }}>
                <stat.icon className="w-3 h-3 mb-1" style={{ color: stat.color }} />
                <div className="text-sm font-bold text-white">{stat.value}</div>
                <div className="text-[8px] text-gray-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-3 pt-2 pb-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-[8px] text-gray-500 mb-0.5">Personality</div>
              <div className="text-xs font-bold text-emerald-400">
                {personality.title} {personality.emoji}
              </div>
            </div>
            <img 
              src="/images/kubesimplify-logo.png" 
              alt="Kubesimplify" 
              className="w-10 h-10 object-contain"
            />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <div className="text-[10px] font-medium text-emerald-400">
              Powered by Kubesimplify
            </div>
            <div className="text-[8px] font-mono text-gray-500">
              {data.sample ? "Sample data" : "GitHub Wrapped"}
            </div>
          </div>
        </div>
      </motion.div>

      <ShareStudio
        year={data.year} handle={fullName} kind="repository" sample={data.sample}
        through={data.period?.isYearToDate ? data.period.through : undefined}
        hook={repositoryHook(totalReleases, mergedPRs, sampled)}
        monthly={Array.from({ length: 12 }, (_, i) => (data.period?.isYearToDate && i + 1 > Number(data.period.through.slice(5, 7))) ? -1 : (data.activity.monthlyCommits[`${data.year}-${String(i + 1).padStart(2, "0")}`] ?? (sampled ? -1 : 0)))}
        rhythm={{ headline: sampled ? "Peak in the sample" : "Busiest month", detail: rhythmLine(peak, "commits", sampled), partial: sampled }}
        stats={[[mergedPRs.toLocaleString(), "PRs merged"]]}
        chapters={[
          { title: "How work moved", bars: [["PRs opened", data.stats.pullRequests.createdInYear], ["PRs merged", mergedPRs], ["Issues opened", data.stats.issues.createdInYear]], note: "A PR can be opened and merged in different years." },
          { title: "What shipped", metrics: [[totalReleases.toLocaleString(), "Releases"], [formatNumber(totalDownloads), "Lifetime downloads of these release assets"]], note: `${sampled ? "Sampled active contributors" : "Active default-branch contributors"}: ${contributors.toLocaleString()}` },
        ]}
      />
      <Link href="/" className="mt-3 text-sm text-emerald-300 hover:underline">Start another Wrapped</Link>
    </div>
  );
}

function formatNumber(value: number) {
  return Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}
