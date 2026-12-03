import { useMemo } from "react";
import { Scene } from "@/components/CellField";
import { peopleScene } from "@/components/scenes";
import { Figure, plural } from "@/components/story";
import type { ProjectData } from "../page";

export default function ProjectContributorsSlide({ data }: { data: ProjectData }) {
  const { total, totalInYear, top } = data.stats.contributors;
  const found = Math.max(totalInYear ?? total, top.length);
  const sampled = data.stats.commits.sampleComplete === false;
  const spec = useMemo(() => peopleScene(top, found - top.length), [top, found]);
  const shown = Math.min(found, top.length + 90);
  return (
    <>
      <div className="head"><Figure value={found}>{found === 1 ? "person" : "people"} {sampled ? "in the sampled commits" : `committed in ${data.year}`}</Figure></div>
      <Scene spec={spec} />
      <div className="foot">
        {top.length > 0 && (
          <ul className="legend">
            {top.slice(0, 6).map(person => <li key={person.login}>{person.login} <strong>{plural(person.contributions, "commit")}</strong></li>)}
          </ul>
        )}
        <p className="note">
          {found > 0 && (top.length ? "Larger blocks made more commits. " : "One large square per person. ")}
          {shown < found && `The first ${shown} people are drawn. `}
          GitHub accounts in the default-branch commit sample{sampled ? ", which covers up to 1,200 commits" : ""}.
        </p>
      </div>
    </>
  );
}
