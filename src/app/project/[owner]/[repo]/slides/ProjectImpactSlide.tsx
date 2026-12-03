import { useMemo } from "react";
import { Scene } from "@/components/CellField";
import { shareScene, type Part } from "@/components/scenes";
import { Facts, Headline, count } from "@/components/story";
import type { ProjectData } from "../page";

const CELLS = 240;

export default function ProjectImpactSlide({ data }: { data: ProjectData }) {
  const { pullRequests, issues } = data.stats;
  const merged = Math.max(0, pullRequests.mergedInYear), opened = Math.max(0, pullRequests.createdInYear), raised = Math.max(0, issues.createdInYear);
  const extra = Math.max(0, opened - merged), total = merged + extra + raised;
  const spec = useMemo(() => {
    const parts: Part[] = [
      { name: "PRs merged", value: merged, text: count(merged) },
      { name: "Issues opened", value: raised, text: count(raised) },
      { name: "More PRs opened than merged", value: extra, text: count(extra) },
    ];
    return shareScene(parts, Math.min(CELLS, merged + extra + raised));
  }, [merged, extra, raised]);
  return (
    <>
      <div className="head">
        <Headline text={data.personality.title} />
        <p className="lede">{data.personality.description}</p>
      </div>
      <Scene spec={spec} />
      <div className="foot">
        <Facts items={[["PRs opened", count(opened)], ["PRs merged", count(merged)], ["Issues opened", count(raised)]]} />
        <p className="note">
          {total > 0 && (total <= CELLS ? "Each large square is one pull request or issue. " : `Each square is about ${(total / CELLS).toFixed(1)} pull requests or issues. `)}
          {extra > 0 && `${count(extra)} more PRs opened than merged. `}A PR can be opened and merged in different years.
        </p>
      </div>
    </>
  );
}
