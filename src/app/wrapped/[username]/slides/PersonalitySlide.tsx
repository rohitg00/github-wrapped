import { Scene } from "@/components/CellField";
import { registerScene } from "@/components/scenes";
import { Headline } from "@/components/story";
import type { DeveloperData } from "../utils";

export default function PersonalitySlide({ data }: { data: DeveloperData }) {
  const { personality } = data;
  return (
    <>
      <div className="head">
        <Headline line text={personality.title} />
        <p className="lede">{personality.description}</p>
      </div>
      <Scene spec={registerScene} />
      <div className="foot">
        {personality.traits.length > 0 && (
          <ul className="rows">
            {personality.traits.map(trait => <li key={trait.name}><strong>{trait.name}</strong><span>{trait.description}</span></li>)}
          </ul>
        )}
        <p className="note">Your year again, one row per month.</p>
      </div>
    </>
  );
}
