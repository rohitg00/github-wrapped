import Link from "next/link";
import ShareStudio from "@/components/ShareStudio";
import { Scene } from "@/components/CellField";
import { count } from "@/components/story";
import { bandScene } from "@/components/scenes";
import { peakMonth, repositoryHook, rhythmLine } from "@/lib/share-metrics";
import type { ProjectData } from "../page";

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

export default function ProjectSummarySlide({ data }: { data: ProjectData }) {
  const contributors = data.stats.contributors.totalInYear ?? 0;
  const mergedPRs = data.stats.pullRequests.mergedInYear;
  const totalReleases = data.releases.countInYear;
  const totalDownloads = data.releases.assetDownloadsForYearReleases;
  const sampled = data.stats.commits.sampleComplete === false;
  const peak = peakMonth(data.activity.monthlyCommits);
  const commits = data.stats.commits.totalInYear;
  const period = data.period?.isYearToDate ? "This year" : `In ${data.year}`;
  const headline = mergedPRs > 0
    ? { lead: `${period} we merged`, value: count(mergedPRs), tail: mergedPRs === 1 ? "pull request" : "pull requests" }
    : { lead: `${period} we made`, value: count(Math.max(0, commits)), tail: commits === 1 ? "commit" : "commits" };
  const people = data.stats.contributors.totalInYear;
  const known = (label: string, value: number | undefined, text = count): [string, string][] => value === undefined || value < 0 ? [] : [[label, text(value)]];
  const facts: [string, string][] = [
    ...(mergedPRs > 0 ? known("Commits", commits) : []),
    ...known("Releases", totalReleases),
    ...known(sampled ? "Contributors, sampled" : "Contributors", sampled && !people ? undefined : people),
    ...(peak ? [[sampled ? "Busiest month, sampled" : "Busiest month", peak.name] as [string, string]] : []),
    ...known("Issues opened", data.stats.issues.createdInYear),
    ...known("Release downloads", totalDownloads, value => compact.format(value)),
  ];
  return (
    <>
      <h1 className="display">Share {data.repository.name}’s {data.year}</h1>
      <Scene spec={bandScene} />
      <ShareStudio
        year={data.year} handle={data.repository.nameWithOwner} kind="repository" sample={data.sample}
        through={data.period?.isYearToDate ? data.period.through : undefined}
        avatar={data.repository.owner.avatarUrl}
        headline={headline}
        facts={facts}
        hook={repositoryHook(totalReleases, mergedPRs, sampled)}
        monthly={Array.from({ length: 12 }, (_, i) => (data.period?.isYearToDate && i + 1 > Number(data.period.through.slice(5, 7))) ? -1 : (data.activity.monthlyCommits[`${data.year}-${String(i + 1).padStart(2, "0")}`] ?? (sampled ? -1 : 0)))}
        rhythm={{ headline: sampled ? "Peak in the sample" : "Busiest month", detail: rhythmLine(peak, "commits", sampled), partial: sampled }}
        stats={[[mergedPRs.toLocaleString(), "PRs merged"]]}
        chapters={[
          { title: "How work moved", bars: [["PRs opened", data.stats.pullRequests.createdInYear], ["PRs merged", mergedPRs], ["Issues opened", data.stats.issues.createdInYear]], note: "A PR can be opened and merged in different years." },
          { title: "What shipped", metrics: [[totalReleases.toLocaleString(), totalReleases === 1 ? "Release" : "Releases"], [compact.format(totalDownloads), "Lifetime downloads of these release assets"]], note: `${sampled ? "Sampled active contributors" : "Active default-branch contributors"}: ${contributors.toLocaleString()}` },
        ]}
      />
      <p><Link className="link" href="/">Make another Wrapped</Link></p>
    </>
  );
}
