"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { dayCells } from "@/lib/cell-field";
import { CURRENT_YEAR, parseEdition } from "@/lib/edition";
import ActivityPrint from "@/components/ActivityPrint";
import StoryShell, { StoryError, StoryLoading, periodLabel, type Chapter } from "@/components/StoryShell";
import IntroSlide from "./slides/IntroSlide";
import ContributionsSlide from "./slides/ContributionsSlide";
import StreakSlide from "./slides/StreakSlide";
import LanguagesSlide from "./slides/LanguagesSlide";
import ActivitySlide from "./slides/ActivitySlide";
import ImpactSlide from "./slides/ImpactSlide";
import PersonalitySlide from "./slides/PersonalitySlide";
import SummarySlide from "./slides/SummarySlide";
import { generateDemoData, type DeveloperData } from "./utils";

const chapters = (data: DeveloperData): Chapter[] => [
  { name: "Cover", ground: "greens", seconds: 6, body: next => <IntroSlide data={data} onNext={next} /> },
  { name: "Contributions", ground: "blue", seconds: 8, body: () => <ContributionsSlide data={data} /> },
  { name: "Streak", ground: "coral", seconds: 7, body: () => <StreakSlide data={data} /> },
  { name: "Calendar", ground: "greens", seconds: 7.5, body: () => <ActivityPrint data={data} /> },
  { name: "Languages", ground: "paper", seconds: 7, body: () => <LanguagesSlide data={data} /> },
  { name: "Weekdays", ground: "violet", seconds: 7, body: () => <ActivitySlide data={data} /> },
  { name: "Stars", ground: "blue", seconds: 7, body: () => <ImpactSlide data={data} /> },
  { name: "Your type", ground: "coral", seconds: 8, body: () => <PersonalitySlide data={data} /> },
  { name: "Share", ground: "paper", seconds: 0, body: () => <SummarySlide data={data} /> },
];

export default function WrappedPage() {
  const { username } = useParams<{ username: string }>();
  const searchParams = useSearchParams();
  const isDemo = searchParams.get("demo") === "true";
  const year = parseEdition(searchParams.get("year")) ?? CURRENT_YEAR;
  const [data, setData] = useState<DeveloperData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    async function load() {
      setData(null);
      setError(null);
      try {
        if (isDemo) { setData(generateDemoData(year)); return; }
        const response = await fetch(`/api/wrapped?username=${encodeURIComponent(username)}&year=${year}`);
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        if (!stale) setData(result);
      } catch (reason) {
        if (!stale) setError((reason instanceof Error && reason.message) || "GitHub data could not be loaded.");
      }
    }
    void load();
    return () => { stale = true; };
  }, [username, isDemo, year]);

  if (error) return <StoryError message={error} />;
  if (!data) return <StoryLoading target={`@${username}`} year={year} />;
  return <StoryShell chapters={chapters(data)} cells={dayCells(data.year, data.activity.calendar ?? [])} label={periodLabel(data)} />;
}
