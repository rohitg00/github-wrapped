"use client";

import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import AudioPlayer from "@/components/AudioPlayer";
import CellField from "@/components/CellField";
import { palettes, type Palette } from "@/lib/card-palettes";
import type { Cell } from "@/lib/cell-field";

const [greens, paper, blue, coral, violet] = palettes;
const grounds = { greens, paper, blue, coral, violet };
export type Chapter = { name: string; ground: keyof typeof grounds; seconds: number; body: (next: () => void) => ReactNode };

export const groundStyle = (palette: Palette) => ({
  "--field": palette.ground, "--field-text": palette.text, "--field-muted": palette.muted, "--field-tile": palette.tile,
  "--field-accent": palette.accent, "--field-on-accent": palette.onAccent,
}) as CSSProperties;

export function periodLabel(data: { year: number; sample?: boolean; period?: { isYearToDate: boolean; through: string } }) {
  if (data.sample) return `${data.year}, sample data`;
  return data.period?.isYearToDate ? `${data.year} through ${data.period.through} UTC` : `${data.year}, full year`;
}

export default function StoryShell({ chapters, cells, label }: { chapters: Chapter[]; cells: Cell[]; label: string }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [instant, setInstant] = useState(false);
  const last = chapters.length - 1;
  const chapter = chapters[index];
  const palette = grounds[chapter.ground];

  const go = useCallback((target: number, fromKeyboard = false) => {
    setInstant(fromKeyboard);
    setIndex(Math.max(0, Math.min(last, target)));
  }, [last]);

  useEffect(() => { window.scrollTo(0, 0); }, [index]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest("input, select, textarea, video, [contenteditable]")) return;
      if (event.key === "ArrowRight") go(index + 1, true);
      else if (event.key === "ArrowLeft") go(index - 1, true);
      else if (event.key === " " && !target?.closest("button, a, summary")) { event.preventDefault(); go(index + 1, true); }
      else if (event.key === "p") setPlaying(value => !value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  return (
    <main className="story" style={groundStyle(palette)} data-instant={instant}>
      <CellField cells={cells} palette={palette}>
        <nav className="story-progress" aria-label="Chapters">
          {chapters.map((item, i) => (
            <button key={item.name} type="button" aria-label={`Chapter ${i + 1}: ${item.name}`} aria-current={i === index ? "step" : undefined} onClick={() => go(i)}>
              <span>
                <b
                  key={i === index ? "current" : "idle"}
                  data-state={i < index || (i === index && i === last) ? "done" : i === index ? "current" : "todo"}
                  style={i === index && i !== last ? { animationDuration: `${item.seconds}s`, animationPlayState: playing ? "running" : "paused" } : undefined}
                  onAnimationEnd={() => go(index + 1)}
                />
              </span>
            </button>
          ))}
        </nav>
        <div className="story-bar">
          <Link href="/">GitHub Wrapped</Link>
          <p>{label}</p>
          <AudioPlayer />
          {index !== last && (
            <button type="button" className="btn btn-icon" aria-label={playing ? "Pause story" : "Play story"} onClick={() => setPlaying(value => !value)}>
              {playing ? <Pause size={20} aria-hidden /> : <Play size={20} aria-hidden />}
            </button>
          )}
        </div>
        <div className="story-stage">
          <section key={index} className="chapter" data-last={index === last ? "" : undefined} aria-label={chapter.name}>{chapter.body(() => go(index + 1))}</section>
        </div>
        <div className="story-nav">
          <button type="button" className="btn btn-icon" aria-label="Previous chapter" disabled={index === 0} onClick={() => go(index - 1)}><ArrowLeft size={22} aria-hidden /></button>
          <span aria-live="polite">{index + 1} of {chapters.length}: {chapter.name}</span>
          <button type="button" className="btn btn-icon" aria-label="Next chapter" disabled={index === last} onClick={() => go(index + 1)}><ArrowRight size={22} aria-hidden /></button>
        </div>
      </CellField>
    </main>
  );
}

export function StoryLoading({ target, year }: { target: string; year: number }) {
  return (
    <main className="status" style={groundStyle(greens)} role="status">
      <div className="graph" aria-hidden>{Array.from({ length: 371 }, (_, i) => <i key={i} data-level={(i * 37 + i % 7) % 5} style={{ animationDelay: `${Math.floor(i / 7) * 24}ms` }} />)}</div>
      <p className="lede">Counting {year} for {target}</p>
    </main>
  );
}

export function StoryError({ message }: { message: string }) {
  return (
    <main className="status" style={groundStyle(coral)}>
      <h1 className="display">That didn’t load</h1>
      <p className="lede">{message}</p>
      <Link className="btn btn-solid" href="/">Try another name</Link>
    </main>
  );
}
