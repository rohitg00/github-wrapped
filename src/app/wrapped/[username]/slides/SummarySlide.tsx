import Link from "next/link";
import ShareStudio from "@/components/ShareStudio";
import { Scene } from "@/components/CellField";
import { count, plural } from "@/components/story";
import { bandScene } from "@/components/scenes";
import { developerHook, developerRhythm, rhythmLine } from "@/lib/share-metrics";
import type { DeveloperData } from "../utils";

export default function SummarySlide({ data }: { data: DeveloperData }) {
  const rhythm = developerRhythm(data.activity.calendar ?? []);
  const spotlight = data.impact.mostContributedRepo;
  const topRepo = spotlight && spotlight.total > 0 ? spotlight.nameWithOwner : undefined;
  const repoLanguage = data.languages.top?.name ?? "Unknown";
  const { total, commits } = data.contributions;
  const calendar = data.activity.calendar ?? [];
  const facts: [string, string][] = [
    ["Commits", count(commits)],
    ["Longest streak", plural(data.activity.longestStreak, "day")],
  ];
  if (rhythm.peak) facts.push(["Busiest month", rhythm.peak.name]);
  if (total > 0 && data.activity.busiestDay) facts.push(["Busiest weekday", data.activity.busiestDay]);
  facts.push(["Stars on sampled repos", count(data.impact.totalStars)], ["Active days", count(data.activity.totalActiveDays)]);
  return (
    <>
      <h1 className="display">Share your {data.year}</h1>
      <Scene spec={bandScene} />
      <ShareStudio
        year={data.year} handle={data.user.login} kind="developer" sample={data.sample}
        through={data.period?.isYearToDate ? data.period.through : undefined}
        hook={developerHook(data.contributions, data.contributions.total)}
        avatar={data.user.avatarUrl} name={data.user.name}
        headline={{ lead: data.period?.isYearToDate ? "This year I made" : `In ${data.year} I made`, value: count(total), tail: `${total === 1 ? "contribution" : "contributions"} on GitHub` }}
        facts={facts}
        languages={data.languages.all.slice(0, 5).map(item => ({ name: item.name, percentage: Number(item.percentage) }))}
        startDay={calendar.length ? new Date(`${calendar[0].date}T00:00:00Z`).getUTCDay() : undefined}
        daily={data.activity.calendar?.map(day => day.count)}
        rhythm={data.activity.calendar?.length ? { headline: "Your busiest month", detail: rhythmLine(rhythm.peak, "contributions") } : undefined}
        stats={[[data.contributions.total.toLocaleString(), "Contributions"]]}
        chapters={[
          { title: "What I did", bars: [["Commits", data.contributions.commits], ["Pull requests", data.contributions.pullRequests], ["Reviews", data.contributions.reviews], ["Issues", data.contributions.issues]], note: "Types reported by GitHub. Calendar totals can include other activity." },
          { title: "Where I built", metrics: [[String(data.activity.longestStreak), data.activity.longestStreak === 1 ? "Day in my longest streak" : "Days in my longest streak"], [topRepo ?? repoLanguage, topRepo ? "Most active repo in the public sample" : "Top sampled repo language"]], note: topRepo && spotlight ? `${spotlight.total.toLocaleString("en")} tracked commits, PRs and issues here` : undefined },
        ]}
      />
      <p><Link className="link" href="/">Make another Wrapped</Link></p>
    </>
  );
}
