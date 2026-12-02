"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Code2, FolderGit2, Github, Play, ShieldCheck } from "lucide-react";
import { CURRENT_YEAR, EDITIONS, parseTarget } from "@/lib/edition";

const mosaic = Array.from({ length: 238 }, (_, i) => {
  const x = Math.floor(i / 7), y = i % 7;
  const n = (x * 73 + y * 47 + x * y * 19) % 100;
  return n > 88 ? 4 : n > 73 ? 3 : n > 53 ? 2 : n > 27 ? 1 : 0;
});

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"user" | "project">("user");
  const [year, setYear] = useState<number>(CURRENT_YEAR);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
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
    <main className="edition-home">
      <nav className="edition-nav" aria-label="GitHub Wrapped">
        <span className="edition-brand"><Github size={20} aria-hidden /> GITHUB <b>WRAPPED</b></span>
        <a href="https://github.com/saiyam1814/github-wrapped" target="_blank" rel="noreferrer">Open source <ArrowUpRight size={15} aria-hidden /></a>
      </nav>
      <section className="edition-grid">
        <div>
          <p className="edition-index"><span /> THE {year} EDITION {year === CURRENT_YEAR ? (today ? ` / THROUGH ${today.toUpperCase()} UTC` : "") : " / ARCHIVE"}</p>
          <h1>Your year<br /> <em>in code.</em></h1>
          <p className="edition-sub">The commits, reviews, and releases that made your year. Turn any public GitHub profile or repository into a story worth sharing.</p>
          <form onSubmit={submit} className="edition-form">
            <div className="edition-modes" role="group" aria-label="Story type">
              <button type="button" aria-pressed={mode === "user"} onClick={() => { setMode("user"); setError(""); }}><Code2 size={16} /> Developer</button>
              <button type="button" aria-pressed={mode === "project"} onClick={() => { setMode("project"); setError(""); }}><FolderGit2 size={16} /> Repository</button>
              <select aria-label="Edition" value={year} onChange={e => setYear(Number(e.target.value))}>{EDITIONS.map(edition => <option key={edition}>{edition}</option>)}</select>
            </div>
            <label htmlFor="github-target">{mode === "user" ? "GITHUB USERNAME OR PROFILE URL" : "REPOSITORY OR GITHUB URL"}</label>
            <div className="edition-input">
              <input id="github-target" value={value} onChange={e => { setValue(e.target.value); setError(""); }} placeholder={mode === "user" ? "e.g. saiyam1814" : "e.g. saiyam1814/kiac"} autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={220} aria-invalid={Boolean(error)} aria-describedby={error ? "github-target-error" : undefined} required />
              <button type="submit">Make my Wrapped <ArrowRight size={19} /></button>
            </div>
            {error && <p className="edition-error" id="github-target-error" role="alert">{error}</p>}
          </form>
          <div className="edition-links">
            <Link href={`${mode === "user" ? "/wrapped/octocat" : "/project/octocat/example-project"}?demo=true&year=${year}`}><Play size={15} /> Watch the sample</Link>
            <span><ShieldCheck size={15} /> No sign-in. Public data only.</span>
          </div>
        </div>
        <aside className="edition-art" aria-label="Illustrated sample contribution card">
          <div className="edition-art-top"><span>FIG. 01 / ACTIVITY PRINT</span><span>● SAMPLE DATA</span></div>
          <div className="edition-art-year">{year}<ArrowDownRight strokeWidth={1.2} aria-hidden /></div>
          <div className="edition-map" aria-hidden>{mosaic.map((level, i) => <i key={i} data-level={level} />)}</div>
          <div className="edition-art-foot">
            <div><strong>147</strong> ACTIVE DAYS</div><div><strong>47</strong> DAY STREAK</div><div><strong>2,847</strong> CONTRIBUTIONS</div>
          </div>
        </aside>
      </section>
      <section className="edition-legend" aria-label="What your Wrapped includes">
        <p><span>01</span> See the days you showed up</p>
        <p><span>02</span> Revisit the projects you shipped</p>
        <p><span>03</span> Take home a shareable card</p>
      </section>
    </main>
  );
}
