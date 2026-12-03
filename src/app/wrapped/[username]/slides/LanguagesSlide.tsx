import { useMemo } from "react";
import { Scene } from "@/components/CellField";
import { bandScene, partColor, shareScene, type Part } from "@/components/scenes";
import { Headline } from "@/components/story";
import { palettes } from "@/lib/card-palettes";
import type { DeveloperData } from "../utils";

function parts(languages: DeveloperData["languages"]["all"]): Part[] {
  const shown = languages.slice(0, 6).map(({ name, color, percentage }) => ({ name, color, value: Number(percentage), text: `${percentage}%` }));
  const rest = 100 - shown.reduce((total, item) => total + item.value, 0);
  return rest >= .5 && languages.length > 6 ? [...shown, { name: "Others", color: "#8b948c", value: rest, text: `${rest.toFixed(1)}%` }] : shown;
}

export default function LanguagesSlide({ data }: { data: DeveloperData }) {
  const { all, top } = data.languages;
  const list = useMemo(() => parts(all), [all]);
  const spec = useMemo(() => list.length ? shareScene(list) : bandScene, [list]);
  return (
    <>
      <div className="head"><Headline text={top ? `Mostly ${top.name}` : "No language data in the sampled repos"} /></div>
      <Scene spec={spec} />
      <div className="foot">
        {list.length > 0 && (
          <ul className="legend">
            {list.map((part, i) => <li key={part.name}><i style={{ background: partColor(part, i, palettes[1]) }} />{part.name} <strong>{part.text}</strong></li>)}
          </ul>
        )}
        {top && <p className="note">Share of commits in sampled public repos, by each repo’s main language.</p>}
      </div>
    </>
  );
}
