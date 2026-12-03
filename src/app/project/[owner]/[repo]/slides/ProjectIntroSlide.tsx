import { useMemo } from "react";
import { Scene } from "@/components/CellField";
import { digitsScene } from "@/components/scenes";
import { Avatar, Headline } from "@/components/story";
import type { ProjectData } from "../page";

export default function ProjectIntroSlide({ data, onNext }: { data: ProjectData; onNext: () => void }) {
  const { repository } = data;
  const spec = useMemo(() => digitsScene(String(data.year)), [data.year]);
  const details = [repository.primaryLanguage?.name, ...repository.topics.slice(0, 3)].filter(Boolean);
  return (
    <>
      <div className="head">
        <div className="identity"><Avatar src={repository.owner.avatarUrl} name={repository.owner.login} />{repository.owner.login}</div>
        <Headline text={repository.name} />
        <p className="sr-only">{data.year} on GitHub</p>
      </div>
      <Scene spec={spec} />
      <div className="foot foot-cover">
        <div>
          {repository.description && <p className="lede clamp">{repository.description}</p>}
          {details.length > 0 && <p className="note">{details.join(", ")}</p>}
        </div>
        <button type="button" className="btn btn-accent" onClick={onNext}>Start</button>
      </div>
    </>
  );
}
