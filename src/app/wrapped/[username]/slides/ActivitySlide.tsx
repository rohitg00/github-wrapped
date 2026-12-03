import { useMemo } from "react";
import { Scene } from "@/components/CellField";
import { bandScene, stackScene } from "@/components/scenes";
import { Headline, plural } from "@/components/story";
import { peakMonth } from "@/lib/share-metrics";
import type { DeveloperData } from "../utils";

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function ActivitySlide({ data }: { data: DeveloperData }) {
  const { activity } = data;
  const totals = useMemo(() => weekdays.map((_, i) => Number(activity.weekdayDistribution[i]) || 0), [activity]);
  const spec = useMemo(() => totals.some(Boolean) ? stackScene("weekday", totals) : bandScene, [totals]);
  const peak = peakMonth({ [activity.peakMonth]: activity.peakMonthCount });
  return (
    <>
      <div className="head"><Headline text={activity.busiestDayCount > 0 ? `${activity.busiestDay}s were busiest` : "A quiet week, every week"} /></div>
      <Scene spec={spec} />
      <div className="foot">
        <p className="sr-only">{weekdays.map((name, i) => `${name}: ${plural(totals[i], "contribution")}`).join(". ")}</p>
        {activity.busiestDayCount > 0 ? (
          <>
            <p className="lede">Each column holds every one of those days, most active at the bottom.{peak && ` Busiest month: ${peak.name}, with ${plural(peak.count, "contribution")}.`}</p>
            <p className="note">Column height is contributions by weekday, UTC.</p>
          </>
        ) : <p className="lede">No contributions recorded on any weekday.</p>}
      </div>
    </>
  );
}
