import { Scene } from "@/components/CellField";
import { starScene } from "@/components/scenes";
import { Facts, Figure, count, plural } from "@/components/story";
import type { DeveloperData } from "../utils";

export default function ImpactSlide({ data }: { data: DeveloperData }) {
  const { impact } = data;
  const { mostContributedRepo: busiest, mostStarredRepo: starred, ossContributions: oss } = impact;
  return (
    <>
      <div className="head"><Figure value={impact.totalStars}>{impact.totalStars === 1 ? "star" : "stars"} on your sampled public repos, all time</Figure></div>
      <Scene spec={starScene} />
      <div className="foot">
        <Facts items={[
          ["Forks", count(impact.totalForks)],
          ["Repositories", count(impact.repositoryCount)],
          ...(oss?.repoCount ? [["Repos by others", count(oss.repoCount)] as [string, string]] : []),
        ]} />
        {(busiest || starred) && (
          <ul className="rows">
            {starred && <li><span>Most starred</span><span><strong>{starred.name}</strong>, {plural(starred.stars, "star")}</span></li>}
            {busiest && <li><span>Most active</span><span><strong>{busiest.nameWithOwner}</strong>, {plural(busiest.commits, "commit")}, {plural(busiest.prs, "PR")}, {plural(busiest.issues, "issue")}</span></li>}
          </ul>
        )}
      </div>
    </>
  );
}
