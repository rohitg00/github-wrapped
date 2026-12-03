import { useMemo } from "react";
import { Scene } from "@/components/CellField";
import { cellLabel, pathScene } from "@/components/scenes";
import { Facts, Figure, Headline } from "@/components/story";
import { dayCells, longestRun } from "@/lib/cell-field";
import type { DeveloperData } from "../utils";

const format = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const written = (date: string) => format.format(new Date(`${date}T00:00:00Z`));

export default function StreakSlide({ data }: { data: DeveloperData }) {
  const { longestStreak, currentStreak, totalActiveDays, totalDays, calendar } = data.activity;
  const spec = useMemo(() => pathScene(longestRun, cell => ({ text: String(cell.count), sub: written(cell.date), label: cellLabel(cell) })), []);
  const days = useMemo(() => {
    const cells = dayCells(data.year, calendar ?? []);
    return longestRun(cells).map(i => cells[i].date);
  }, [data.year, calendar]);
  const when = !days.length ? "" : days.length === 1 ? `${written(days[0])}. ` : `${written(days[0])} to ${written(days[days.length - 1])}. `;
  return (
    <>
      <div className="head">
        {longestStreak > 1 ? <Figure value={longestStreak}>days in a row, your longest streak</Figure>
          : <Headline text={longestStreak ? "No two active days in a row" : "No streak this year"} />}
      </div>
      <Scene spec={spec} />
      <div className="foot">
        <Facts items={[["Current streak, in days", currentStreak], ["Active days", `${totalActiveDays} of ${totalDays}`]]} />
        <p className="note">{when}{days.length > 1 ? "The number on each square is that day’s contributions." : days.length ? "That is the first active day of the year." : "Every square is a day with no contributions recorded."}</p>
      </div>
    </>
  );
}
