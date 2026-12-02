"use client";

import { useState } from "react";
import { Copy, Download } from "lucide-react";

type Props = { year: number; handle: string; kind: "developer" | "repository"; sample?: boolean; through?: string; daily?: number[]; monthly?: number[]; stats: [string, string][] };

export default function ShareStudio({ year, handle, kind, sample, through, daily, monthly, stats }: Props) {
  const [format, setFormat] = useState("square");
  const [status, setStatus] = useState("");
  const [fallback, setFallback] = useState("");
  const title = kind === "developer" ? `@${handle}` : handle;
  async function copy() {
    const url = new URL(window.location.href);
    url.searchParams.set("year", String(year));
    url.hash = "";
    try {
      await navigator.clipboard.writeText(url.href);
      setFallback("");
      setStatus("Link copied");
    } catch {
      setFallback(url.href);
      setStatus("Copy the link below.");
    }
  }
  function download() {
    const portrait = format === "portrait";
    const canvas = document.createElement("canvas");
    const w = 1080, h = portrait ? 1920 : 1080;
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) { setStatus("PNG export isn’t available in this browser."); return; }
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, "#253e36");
    gradient.addColorStop(1, "#0f171a");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#bdfd6790"; ctx.lineWidth = 3; ctx.strokeRect(52, 52, w - 104, h - 104);
    ctx.fillStyle = "#befd67"; ctx.font = "600 27px monospace";
    ctx.fillText(`GITHUB WRAPPED / ${kind.toUpperCase()}${sample ? " / SAMPLE" : ""}`, 91, 132, w - 182);
    ctx.font = `850 ${portrait ? 270 : 215}px system-ui`; ctx.fillText(String(year), 78, portrait ? 440 : 342);
    ctx.fillStyle = "#edf7e9"; ctx.font = "750 59px system-ui"; ctx.fillText(title, 91, portrait ? 550 : 450, w - 182);
    const y = portrait ? 696 : 546, gap = portrait ? 196 : 145;
    stats.slice(0, 4).forEach(([value, label], i) => {
      const x = 91 + (i % 2) * 450, top = y + Math.floor(i / 2) * gap;
      ctx.fillStyle = "#ffffff17"; ctx.fillRect(x, top, 440, gap - 14);
      ctx.fillStyle = "#f4fbf0"; ctx.font = "800 58px system-ui"; ctx.fillText(value, x + 22, top + 66, 400);
      ctx.fillStyle = "#befd67"; ctx.font = "600 23px monospace"; ctx.fillText(label.toUpperCase(), x + 22, top + 106, 390);
    });
    const rhythmY = portrait ? 1330 : 870;
    const colors = ["#ffffff16", "#365848", "#56865d", "#87bb62", "#befd67"];
    if (daily?.length) {
      ctx.fillStyle = "#befd67"; ctx.font = "600 22px monospace";
      ctx.fillText("CONTRIBUTION RHYTHM", 91, rhythmY);
      const cols = Math.ceil(daily.length / 7);
      const cell = Math.min(19, Math.floor(898 / cols));
      daily.forEach((value, i) => {
        ctx.fillStyle = colors[value > 10 ? 4 : value > 5 ? 3 : value > 2 ? 2 : value > 0 ? 1 : 0];
        ctx.fillRect(91 + Math.floor(i / 7) * cell, rhythmY + 20 + (i % 7) * (portrait ? cell : 10), cell - 2, portrait ? cell - 2 : 8);
      });
    } else if (monthly?.some(value => value > 0)) {
      ctx.fillStyle = "#befd67"; ctx.font = "600 22px monospace";
      ctx.fillText("DEFAULT-BRANCH COMMIT RHYTHM", 91, rhythmY);
      const maximum = Math.max(1, ...monthly), graphHeight = portrait ? 170 : 72;
      monthly.forEach((value, i) => {
        const bar = Math.max(2, Math.round((value / maximum) * graphHeight));
        ctx.fillStyle = i === monthly.indexOf(maximum) ? "#befd67" : "#56865d";
        ctx.fillRect(91 + i * 75, rhythmY + graphHeight + 12 - bar, 58, bar);
      });
    }
    ctx.fillStyle = "#d6e3d9"; ctx.font = "600 26px monospace";
    ctx.fillText("BUILT BY KUBESIMPLIFY", 91, h - 90);
    if (through) {
      ctx.fillStyle = "#bececc"; ctx.font = "600 21px monospace";
      ctx.textAlign = "right";
      ctx.fillText(`THROUGH ${through} UTC`, w - 91, h - 90, 370);
    }
    canvas.toBlob(blob => {
      if (!blob) { setStatus("Couldn’t generate this card."); return; }
      const objectURL = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectURL; link.download = `github-wrapped-${year}-${handle.replace(/[^a-z0-9_.-]/gi, "-")}-${format}.png`;
      link.click(); setTimeout(() => URL.revokeObjectURL(objectURL), 1_000);
      setStatus(`${w} × ${h} PNG saved`);
    }, "image/png");
  }
  return (
    <div className="mt-4 w-full max-w-md rounded-xl bg-[#172621] border border-lime-300/30 px-3 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto font-mono text-xs text-lime-300">SHARE STUDIO</span>
        <select aria-label="Card format" value={format} onChange={e => setFormat(e.target.value)} className="bg-[#0b1512] rounded border border-white/20 p-2 text-xs"><option value="square">Square · 1:1</option><option value="portrait">Story · 9:16</option></select>
        <button type="button" onClick={download} className="inline-flex items-center gap-1 rounded bg-lime-300 px-2.5 py-2 text-xs font-bold text-black"><Download size={14} /> PNG</button>
        <button type="button" onClick={copy} className="inline-flex items-center gap-1 rounded border border-white/25 px-2 py-2 text-xs"><Copy size={14} /> Copy link</button>
      </div>
      <p role="status" className="mt-1 text-xs text-lime-200">{status}</p>
      {fallback && <input aria-label="Share link" className="w-full bg-black/30 rounded p-2 mt-1 text-xs" value={fallback} readOnly onFocus={e => e.target.select()} />}
    </div>
  );
}
