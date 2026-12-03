"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import CellField, { Scene, type SceneSpec } from "@/components/CellField";
import { groundStyle } from "@/components/StoryShell";
import { Headline } from "@/components/story";
import { palettes } from "@/lib/card-palettes";
import { dayCells, digits } from "@/lib/cell-field";
import { CURRENT_YEAR, EDITIONS, parseTarget } from "@/lib/edition";

const squares = dayCells(CURRENT_YEAR, []).map(cell => ({ ...cell, level: 2 + cell.month % 3, ahead: false }));

function yearScene(year: number): SceneSpec {
  const format = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  return {
    arrange: (cells, box, { ramp }) => digits(cells, box, ramp, String(year)),
    label: cell => format.format(Date.UTC(year, cell.month, cell.day)),
  };
}

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"user" | "project">("user");
  const [year, setYear] = useState<number>(CURRENT_YEAR);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const scene = useMemo(() => yearScene(year), [year]);
  const palette = palettes[year === CURRENT_YEAR ? 0 : 4];
  const [today, setToday] = useState("");
  useEffect(() => {
    setToday(new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date()));
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = parseTarget(value, mode);
    if (!target) {
      setError(mode === "user" ? "Enter a GitHub username or profile URL." : "Enter owner/repo or a GitHub repository URL.");
      return;
    }
    router.push(`/${mode === "user" ? "wrapped" : "project"}/${target.split("/").map(encodeURIComponent).join("/")}?year=${year}`);
  }

  return (
    <main className="home" style={groundStyle(palette)}>
      <nav className="home-nav" aria-label="GitHub Wrapped">
        <span>GitHub Wrapped</span>
        <a className="link" href="https://github.com/saiyam1814/github-wrapped" target="_blank" rel="noreferrer">Source on GitHub</a>
      </nav>
      <CellField cells={squares} palette={palette}>
        <div className="home-main">
          <div className="head">
            <Headline line text={`Your ${year} in code`} />
            <p>Enter a GitHub profile or repository. You get its year as a short story, plus cards and a reel to share. {year === CURRENT_YEAR ? (today && `Counts run through ${today}, UTC.`) : "This is the full-year archive."}</p>
          </div>
          <Scene spec={scene} />
          <form onSubmit={submit} className="home-form">
            <div className="home-controls" role="group" aria-label="Story type">
              <button className="btn" type="button" aria-pressed={mode === "user"} onClick={() => { setMode("user"); setError(""); }}>Developer</button>
              <button className="btn" type="button" aria-pressed={mode === "project"} onClick={() => { setMode("project"); setError(""); }}>Repository</button>
              <select className="select" aria-label="Edition" value={year} onChange={e => setYear(Number(e.target.value))}>{EDITIONS.map(edition => <option key={edition}>{edition}</option>)}</select>
            </div>
            <label htmlFor="github-target">{mode === "user" ? "GitHub username or profile URL" : "Repository or GitHub URL"}</label>
            <div className="home-input">
              <input id="github-target" value={value} onChange={e => { setValue(e.target.value); setError(""); }} placeholder={mode === "user" ? "saiyam1814" : "saiyam1814/kiac"} autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={220} aria-invalid={Boolean(error)} aria-describedby={error ? "github-target-error" : undefined} required />
              <button className="btn btn-accent" type="submit">Make my Wrapped</button>
            </div>
            {error && <p className="home-error" id="github-target-error" role="alert">{error}</p>}
            <div className="home-foot">
              <Link className="link" href={`${mode === "user" ? "/wrapped/octocat" : "/project/octocat/example-project"}?demo=true&year=${year}`}>See a sample</Link>
              <span>No sign-in. Public data only.</span>
            </div>
          </form>
        </div>
      </CellField>
    </main>
  );
}
