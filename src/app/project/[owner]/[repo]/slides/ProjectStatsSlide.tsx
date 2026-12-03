import { Scene } from "@/components/CellField";
import { starScene } from "@/components/scenes";
import { Facts, Figure, count } from "@/components/story";
import type { ProjectData } from "../page";

export default function ProjectStatsSlide({ data }: { data: ProjectData }) {
  const { stars, forks } = data.stats;
  const known = stars.gainedInYear >= 0, value = known ? stars.gainedInYear : stars.total;
  return (
    <>
      <div className="head"><Figure value={value}>{value === 1 ? "star" : "stars"} {known ? `added in ${data.year}` : "in total"}</Figure></div>
      <Scene spec={starScene} />
      <div className="foot">
        <Facts items={[
          ...(known ? [["Stars in total", count(stars.total)] as [string, string]] : []),
          ...(forks.gainedInYear >= 0 ? [[`Forks in ${data.year}`, count(forks.gainedInYear)] as [string, string]] : []),
          ["Forks in total", count(forks.total)],
        ]} />
        <p className="note">{known ? "Counts stars and forks still visible on GitHub, so this is not net growth." : `GitHub’s history is too long to count ${data.year} stars exactly, so this shows the total.`}</p>
      </div>
    </>
  );
}
