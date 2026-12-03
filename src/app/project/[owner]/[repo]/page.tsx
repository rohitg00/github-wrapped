"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { monthCells } from "@/lib/cell-field";
import { CURRENT_YEAR, editionWindow, parseEdition } from "@/lib/edition";
import StoryShell, { StoryError, StoryLoading, periodLabel, type Chapter } from "@/components/StoryShell";
import ProjectIntroSlide from "./slides/ProjectIntroSlide";
import ProjectStatsSlide from "./slides/ProjectStatsSlide";
import ProjectContributorsSlide from "./slides/ProjectContributorsSlide";
import ProjectReleasesSlide from "./slides/ProjectReleasesSlide";
import ProjectActivitySlide from "./slides/ProjectActivitySlide";
import ProjectImpactSlide from "./slides/ProjectImpactSlide";
import ProjectSummarySlide from "./slides/ProjectSummarySlide";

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
    description: string;
    traits: Array<{ name: string; description: string }>;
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
    personality: { archetype: "growing-project", title: "A shared project", description: "21 people committed this year.", traits: [] },
  };
}

export const monthlyCommits = (data: ProjectData) =>
  Array.from({ length: 12 }, (_, i) => data.activity.monthlyCommits[`${data.year}-${String(i + 1).padStart(2, "0")}`] ?? 0);

const chapters = (data: ProjectData): Chapter[] => [
  { name: "Cover", ground: "greens", seconds: 6, body: next => <ProjectIntroSlide data={data} onNext={next} /> },
  { name: "Stars", ground: "blue", seconds: 8, body: () => <ProjectStatsSlide data={data} /> },
  { name: "People", ground: "coral", seconds: 7, body: () => <ProjectContributorsSlide data={data} /> },
  { name: "Releases", ground: "violet", seconds: 7, body: () => <ProjectReleasesSlide data={data} /> },
  { name: "Commits", ground: "paper", seconds: 8, body: () => <ProjectActivitySlide data={data} /> },
  { name: "Pull requests", ground: "greens", seconds: 7, body: () => <ProjectImpactSlide data={data} /> },
  { name: "Share", ground: "paper", seconds: 0, body: () => <ProjectSummarySlide data={data} /> },
];

export default function ProjectWrappedPage() {
  const { owner, repo } = useParams<{ owner: string; repo: string }>();
  const searchParams = useSearchParams();
  const demo = searchParams.get("demo") === "true";
  const year = parseEdition(searchParams.get("year")) ?? CURRENT_YEAR;
  const [data, setData] = useState<ProjectData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    async function load() {
      setData(null);
      setError(null);
      try {
        if (demo) { setData(projectSample(year)); return; }
        const response = await fetch(`/api/project?owner=${encodeURIComponent(owner)}&name=${encodeURIComponent(repo)}&year=${year}`);
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        if (!stale) setData(result);
      } catch (reason) {
        if (!stale) setError((reason instanceof Error && reason.message) || "GitHub data could not be loaded.");
      }
    }
    void load();
    return () => { stale = true; };
  }, [owner, repo, year, demo]);

  if (error) return <StoryError message={error} />;
  if (!data) return <StoryLoading target={`${owner}/${repo}`} year={year} />;
  return <StoryShell chapters={chapters(data)} cells={monthCells(data.year, monthlyCommits(data))} label={periodLabel(data)} />;
}
