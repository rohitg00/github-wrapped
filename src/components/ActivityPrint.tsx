import { useState } from "react";
import type { DeveloperData } from "../app/wrapped/[username]/utils";

export default function ActivityPrint({ data }: { data: DeveloperData; onNext: () => void }) {
  const days = data.activity.calendar ?? [];
  const [selected, select] = useState(0);
  const months = Array.from(new Set(days.map(d => d.date.slice(0, 7))));
  const month = months[Math.min(selected, months.length - 1)];
  const windowDays = days.filter(day => day.date.startsWith(month ?? ""));
  const leading = days.length ? new Date(`${days[0].date}T00:00:00Z`).getUTCDay() : 0;
  const total = windowDays.reduce((sum, day) => sum + day.count, 0);
  const level = (count: number) => !count ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 10 ? 3 : 4;
  return (
    <section className="w-full max-w-3xl rounded-3xl border border-lime-300/25 bg-[#172621] p-4 sm:p-8">
      <p className="font-mono text-[11px] tracking-[.2em] text-lime-300">ACTIVITY PRINT / {data.year}</p>
      <h1 className="mt-2 text-3xl sm:text-5xl font-black tracking-tight">The days you showed up.</h1>
      <p className="mt-2 text-sm text-zinc-300">{data.activity.totalActiveDays.toLocaleString()} active days · {data.activity.longestStreak} day longest streak</p>
      <div className="mt-6 activity-pixels" aria-hidden>
        {Array.from({ length: leading }, (_, i) => <i key={i} style={{ visibility: "hidden" }} />)}
        {days.map(day => <i key={day.date} data-level={level(day.count)} title={`${day.date}: ${day.count} contributions`} style={month && !day.date.startsWith(month) ? { opacity: .52 } : undefined} />)}
      </div>
      {months.length > 0 && <div className="mt-6 flex flex-wrap items-center gap-3">
        <label htmlFor="activity-month" className="text-xs font-semibold text-zinc-300">Explore a month</label>
        <select id="activity-month" value={selected} onChange={e => select(Number(e.target.value))} className="bg-[#0d1512] rounded-md border border-white/25 p-2 text-sm">
          {months.map((value, i) => <option key={value} value={i}>{new Intl.DateTimeFormat("en", { month:"long", timeZone:"UTC" }).format(new Date(`${value}-01T00:00:00Z`))}</option>)}
        </select>
        <p aria-live="polite" className="text-sm text-lime-300">{total.toLocaleString()} contributions · {windowDays.filter(day => day.count > 0).length} active days</p>
      </div>}
      {!days.length && <p className="text-zinc-300">No dated contribution activity is available for this edition.</p>}
    </section>
  );
}
