import { useMemo } from "react";
import { Scene } from "@/components/CellField";
import { shareScene } from "@/components/scenes";
import { Facts, Figure, count, plural } from "@/components/story";
import type { DeveloperData } from "../utils";

export default function ContributionsSlide({ data }: { data: DeveloperData }) {
  const { contributions: work, activity } = data;
  const days = data.year % 4 ? 365 : 366;
  const tracked = work.commits + work.pullRequests + work.reviews + work.issues;
  const spec = useMemo(() => shareScene([
    { name: "Commits", value: work.commits, text: count(work.commits) },
    { name: "Reviews", value: work.reviews, text: count(work.reviews) },
    { name: "Pull requests", value: work.pullRequests, text: count(work.pullRequests) },
    { name: "Issues", value: work.issues, text: count(work.issues) },
  ], Math.min(days, work.commits + work.pullRequests + work.reviews + work.issues)), [work, days]);
  const each = tracked / days;
  const scale = !tracked ? "" : each <= 1 ? "Each large square is one contribution. " : `Each square is about ${plural(Number(each.toFixed(each < 10 ? 1 : 0)), "contribution")}. `;
  return (
    <>
      <div className="head"><Figure value={work.total}>{work.total === 1 ? "contribution" : "contributions"} this year</Figure></div>
      <Scene spec={spec} />
      <div className="foot">
        <Facts items={[["Commits", count(work.commits)], ["Reviews", count(work.reviews)], ["Pull requests", count(work.pullRequests)], ["Issues", count(work.issues)]]} />
        <p className="note">{scale}{activity.averagePerDay} per active day, with commits in {plural(work.reposContributedTo, "repo")}.</p>
      </div>
    </>
  );
}
