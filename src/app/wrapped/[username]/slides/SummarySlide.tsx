"use client";

import ShareStudio from "@/components/ShareStudio";
import { developerHook, developerRhythm, rhythmLine } from "@/lib/share-metrics";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { Star, GitCommit, Flame, Code2 } from "lucide-react";
import type { DeveloperData } from "../utils";
import Link from "next/link";
import confetti from "canvas-confetti";

interface Props {
  data: DeveloperData;
  onNext: () => void;
  onNavigateToSlide?: (index: number) => void;
  totalSlides?: number;
}

export default function SummarySlide({ data }: Props) {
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

  const stats = [
    { icon: GitCommit, label: "Contributions", value: data.contributions.total.toLocaleString(), color: "#10b981" },
    { icon: Flame, label: "Longest Streak", value: `${data.activity.longestStreak} days`, color: "#f59e0b" },
    { icon: Star, label: "Sampled Repo Stars", value: data.impact.totalStars.toLocaleString(), color: "#eab308" },
    { icon: Code2, label: "Top Language", value: data.languages.top?.name || "Code", color: "#06b6d4" },
  ];

  const rhythm = developerRhythm(data.activity.calendar ?? []);
  const spotlight = data.impact.mostContributedRepo;
  const topRepo = spotlight && spotlight.total > 0 ? spotlight.nameWithOwner : undefined;
  const repoLanguage = data.languages.top?.name ?? "Unknown";
  return (
    <div className="flex flex-col items-center justify-center h-full px-4">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-4xl md:text-5xl font-black text-center mb-6 text-white"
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
          className="relative p-6 pb-16"
          style={{ background: "linear-gradient(135deg, #059669 0%, #0d9488 50%, #0891b2 100%)" }}
        >
          <div className="relative flex justify-center">
            <img
              src={data.user.avatarUrl}
              alt={data.user.name}
              className="w-20 h-20 rounded-full border-4 border-white shadow-xl"
            />
          </div>
          <h2 className="relative text-xl font-black text-white text-center mt-3">{data.user.name}</h2>
          <p className="relative text-white/80 text-center text-sm">{data.year} GitHub Wrapped</p>
        </div>

        <div className="relative -mt-10 mx-4">
          <div 
            className="grid grid-cols-2 gap-2 p-3 rounded-2xl"
            style={{ backgroundColor: "#0d1512", border: "1px solid rgba(16, 185, 129, 0.2)" }}
          >
            {stats.map((stat) => (
              <div key={stat.label} className="p-2 rounded-xl" style={{ backgroundColor: "rgba(255,255,255,0.05)" }}>
                <stat.icon className="w-4 h-4 mb-1" style={{ color: stat.color }} />
                <div className="text-base font-bold text-white">{stat.value}</div>
                <div className="text-[10px] text-gray-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 pt-3 pb-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-[10px] text-gray-500 mb-0.5">Personality</div>
              <div className="text-sm font-bold text-emerald-400">
                {data.personality.title} {data.personality.emoji}
              </div>
            </div>
            <img 
              src="/images/kubesimplify-logo.png" 
              alt="Kubesimplify" 
              className="w-12 h-12 object-contain"
            />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <div className="text-[11px] font-medium text-emerald-400">
              Powered by Kubesimplify
            </div>
            <div className="text-[10px] font-mono text-gray-500">
              {data.sample ? "Sample data" : "GitHub Wrapped"}
            </div>
          </div>
        </div>
      </motion.div>

      <ShareStudio
        year={data.year} handle={data.user.login} kind="developer" sample={data.sample}
        through={data.period?.isYearToDate ? data.period.through : undefined}
        hook={developerHook(data.contributions, data.contributions.total)}
        daily={data.activity.calendar?.map(day => day.count)}
        rhythm={data.activity.calendar?.length ? { headline: "Your busiest month", detail: rhythmLine(rhythm.peak, "contributions") } : undefined}
        stats={[[data.contributions.total.toLocaleString(), "Contributions"]]}
        chapters={[
          { title: "What you did", bars: [["Commits", data.contributions.commits], ["Pull requests", data.contributions.pullRequests], ["Reviews", data.contributions.reviews], ["Issues", data.contributions.issues]], note: "Types reported by GitHub. Calendar totals can include other activity." },
          { title: "Where you built", metrics: [[String(data.activity.longestStreak), "Days in your longest streak"], [topRepo ?? repoLanguage, topRepo ? "Repo spotlight · most active public sample" : "Top sampled repo language"]], note: topRepo && spotlight ? `${spotlight.total.toLocaleString("en")} tracked commits, PRs and issues here` : undefined },
        ]}
      />
      <Link href="/" className="mt-3 text-sm text-emerald-300 hover:underline">Start another Wrapped</Link>
    </div>
  );
}
