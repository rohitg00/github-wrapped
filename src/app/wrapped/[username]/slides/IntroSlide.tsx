import { useMemo } from "react";
import { Scene } from "@/components/CellField";
import { digitsScene } from "@/components/scenes";
import { Avatar, Headline } from "@/components/story";
import type { DeveloperData } from "../utils";

export default function IntroSlide({ data, onNext }: { data: DeveloperData; onNext: () => void }) {
  const { user } = data;
  const spec = useMemo(() => digitsScene(String(data.year)), [data.year]);
  return (
    <>
      <div className="head">
        <div className="identity"><Avatar src={user.avatarUrl} name={user.login} />@{user.login}</div>
        <Headline text={user.name || user.login} />
        <p className="sr-only">{data.year} on GitHub</p>
      </div>
      <Scene spec={spec} />
      <div className="foot foot-cover">
        <p className="lede">One square for each day of {data.year}. Hover or tap one to see its count.</p>
        <button type="button" className="btn btn-accent" onClick={onNext}>Start</button>
      </div>
    </>
  );
}
