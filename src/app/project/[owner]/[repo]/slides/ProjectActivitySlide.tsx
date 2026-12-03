import { useMemo } from "react";
import { Scene } from "@/components/CellField";
import { bandScene, stackScene } from "@/components/scenes";
import { Headline, count } from "@/components/story";
import { peakMonth } from "@/lib/share-metrics";
import { monthlyCommits, type ProjectData } from "../page";

export default function ProjectActivitySlide({ data }: { data: ProjectData }) {
  const peak = peakMonth(data.activity.monthlyCommits);
  const partial = data.stats.commits.sampleComplete === false;
  const totals = useMemo(() => monthlyCommits(data), [data]);
  const spec = useMemo(() => totals.some(Boolean) ? stackScene("month", totals) : bandScene, [totals]);
  return (
    <>
      <div className="head"><Headline text={peak ? `${peak.name} was busiest${partial ? " in the sample" : ""}` : "No commits sampled this year"} /></div>
      <Scene spec={spec} />
      <div className="foot">
        <p className="sr-only">{totals.map((value, i) => `${data.year}-${String(i + 1).padStart(2, "0")}: ${count(value)}`).join(". ")}</p>
        <p className="lede">{count(Math.max(0, data.stats.commits.totalInYear))} default-branch commits in {data.year}.{partial && " The columns show a sample of up to 1,200 of them."}</p>
        <p className="note">The squares are shared between months in proportion to commits.</p>
      </div>
    </>
  );
}
