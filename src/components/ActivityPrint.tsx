import { useMemo, useState } from "react";
import type { DeveloperData } from "../app/wrapped/[username]/utils";
import { Scene } from "./CellField";
import { calendarScene } from "./scenes";
import { Headline, plural } from "./story";

const monthName = (month: string) =>
  new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));

export default function ActivityPrint({ data }: { data: DeveloperData }) {
  const days = data.activity.calendar ?? [];
  const [month, setMonth] = useState<string>();
  const shown = month ? days.filter(day => day.date.startsWith(month)) : days;
  const total = shown.reduce((sum, day) => sum + day.count, 0);
  const active = shown.filter(day => day.count > 0).length;
  const calendar = data.activity.calendar;
  const spec = useMemo(() => calendarScene(
    Array.from(new Set((calendar ?? []).map(day => day.date.slice(0, 7)))), month,
    value => setMonth(current => current === value ? undefined : value), monthName,
  ), [calendar, month]);

  return (
    <>
      <div className="head"><Headline line text={days.length ? plural(data.activity.totalActiveDays, "active day") : "No dated activity for this edition"} /></div>
      <Scene spec={spec} />
      <div className="foot">
        {days.length > 0 && (
          <>
            <p className="lede" aria-live="polite">{month ? monthName(month) : "All year"}: {plural(total, "contribution")} over {plural(active, "active day")}</p>
            <p className="note">Press a month to single it out.</p>
          </>
        )}
      </div>
    </>
  );
}
