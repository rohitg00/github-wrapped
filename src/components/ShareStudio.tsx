"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download, Film, Images, Share2 } from "lucide-react";
import { cardCanvas, cardNames, drawCard, encodePng, saveBlob, type CardFormat, type StoryArt } from "@/lib/share-art";
import { reelTagline } from "@/lib/share-metrics";
import { shareZip } from "@/lib/share-pack";
import { makeReel, reelFormat, REEL_SECONDS } from "@/lib/share-reel";

const action = "min-h-10 rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-white/10 disabled:opacity-50";
const labels = ["Cover", "Activity", "Impact", "Highlights"];

export default function ShareStudio(data: StoryArt) {
  const [format, setFormat] = useState<CardFormat>("square");
  const [selected, setSelected] = useState(0);
  const [status, setStatus] = useState("");
  const [fallback, setFallback] = useState("");
  const [busy, setBusy] = useState<"pack"|"png"|"reel"|null>(null);
  const [progress, setProgress] = useState(0);
  const [sound, setSound] = useState(true);
  const [canSound, setCanSound] = useState(false);
  const [supported, setSupported] = useState(false);
  const [reel, setReel] = useState<{url: string; file: File; extension: string; nativeShare: boolean}>();
  const preview = useRef<HTMLCanvasElement>(null);
  const abort = useRef<AbortController | null>(null);
  const prefix = `github-wrapped-${data.year}-${data.handle.replace(/[^a-z0-9_.-]/gi, "-")}`;
  useEffect(() => {
    if (!preview.current) return;
    const canvas = preview.current, ctx = canvas.getContext("2d", {alpha:false});
    if (ctx) drawCard(ctx, data, format, selected);
  }, [data, format, selected]);
  useEffect(() => {
    const node = preview.current;
    setSupported(Boolean(node && reelFormat(node)));
    setCanSound(Boolean(node && typeof AudioContext !== "undefined" && reelFormat(node, true)));
    return () => abort.current?.abort();
  }, []);
  useEffect(() => () => { if (reel) URL.revokeObjectURL(reel.url); }, [reel]);

  function storyURL() {
    const url = new URL(window.location.href);
    url.searchParams.set("year", String(data.year));
    url.hash = "";
    return url.href;
  }
  function caption() {
    const [metric, label] = data.stats[0];
    return `${data.sample ? "Sample story · " : ""}${data.handle} · GitHub Wrapped ${data.year}: ${metric} ${label.toLowerCase()}.`;
  }
  async function copy() {
    const url = storyURL();
    try {
      await navigator.clipboard.writeText(url);
      setFallback(""); setStatus("Full story link copied.");
    } catch {
      setFallback(url); setStatus("Copy the full story link below.");
    }
  }
  async function share() {
    if (typeof navigator.share !== "function") { await copy(); return; }
    try {
      await navigator.share({ title: `${data.handle} · GitHub Wrapped ${data.year}`, text: caption(), url: storyURL() });
      setStatus("Full story shared.");
    } catch (error) {
      if ((error as Error).name !== "AbortError") await copy();
    }
  }
  async function exportCards(all: boolean) {
    setBusy(all ? "pack" : "png");
    setStatus("");
    try {
      const file = async (index: number) => ({
        name: `${String(index + 1).padStart(2, "0")}-${cardNames[index]}.png`,
        blob: await encodePng(cardCanvas(data, format, index)),
      });
      if (all) {
        const files = [];
        for (let i = 0; i < cardNames.length; i++) files.push(await file(i));
        files.push({name:"story-and-caption.txt",blob:new Blob([caption(), "\n", storyURL(), "\n"], {type:"text/plain"})});
        saveBlob(await shareZip(files), `${prefix}-${format}-carousel.zip`);
        setStatus("Carousel downloaded: 4 cards, caption, and story link.");
      } else {
        const image = await file(selected);
        saveBlob(image.blob, `${prefix}-${format}-${image.name}`);
        setStatus("PNG downloaded.");
      }
    } catch { setStatus("The download didn’t finish. Try again or copy the full story link."); }
    finally { setBusy(null); }
  }
  async function render() {
    const controller = new AbortController();
    abort.current = controller;
    setBusy("reel"); setProgress(0); setStatus(""); setReel(undefined);
    try {
      const frames = cardNames.map((_, index) => cardCanvas(data, "portrait", index));
      const clip = await makeReel(frames, data, controller.signal, setProgress, matchMedia("(prefers-reduced-motion: reduce)").matches, canSound && sound);
      const file = new File([clip.blob], `${prefix}-reel.${clip.extension}`, {type:clip.blob.type});
      let nativeShare = false;
      try {
        nativeShare = typeof navigator.share === "function" && navigator.canShare?.({files:[file]}) === true;
      } catch { /* Direct download remains available. */ }
      setReel({ url:URL.createObjectURL(file), file, extension:clip.extension, nativeShare });
      setStatus("Reel ready to preview and download.");
    } catch (error) {
      setStatus((error as Error).name === "AbortError" ? "Reel canceled. Keep this tab open while it renders." : (error as Error).message);
    } finally { setBusy(null); abort.current = null; }
  }
  async function shareVideo() {
    if (!reel?.nativeShare) return;
    // Call directly from the tap, with the already-generated file, to preserve browser activation.
    try {
      await navigator.share({files:[reel.file]});
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        setStatus("Couldn’t open the share sheet. Try Download file or Open video.");
      }
    }
  }
  return (
    <section aria-label="Share Studio" className="mt-4 w-full max-w-xl rounded-2xl border border-lime-300/30 bg-[#14231e] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-mono text-sm font-bold tracking-wide text-lime-300">SHARE STUDIO</h2>
        <div className="flex gap-1.5">
          <button type="button" onClick={share} className={action + " bg-lime-300 text-black hover:bg-lime-200"}><Share2 size={14}/> Share full story</button>
          <button type="button" onClick={copy} className={action} aria-label="Copy link"><Copy size={14}/></button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-start justify-start gap-3">
        <div className="w-24 flex-none">
          <canvas ref={preview} width={1080} height={format === "portrait" ? 1920 : 1080} role="img" aria-label={`${labels[selected]} card preview for ${data.handle}`} className="block h-auto w-full rounded border border-white/20" />
        </div>
        <div className="min-w-40 flex-1">
          <div className="flex flex-wrap gap-2">
            <select aria-label="Card to preview" value={selected} onChange={e => setSelected(Number(e.target.value))} className="rounded bg-[#0b1512] p-2 text-xs">{labels.map((label,index) => <option key={label} value={index}>{label}</option>)}</select>
            <select aria-label="Card format" value={format} onChange={e => setFormat(e.target.value as CardFormat)} className="rounded bg-[#0b1512] p-2 text-xs"><option value="square">Square · 1:1</option><option value="portrait">Story · 9:16</option></select>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button type="button" disabled={!!busy} onClick={() => exportCards(false)} className={action}><Download size={14}/> Save card</button>
            <button type="button" disabled={!!busy} onClick={() => exportCards(true)} className={action}><Images size={14}/> Download carousel</button>
            {supported && <button type="button" disabled={!!busy} onClick={render} className={action}><Film size={14}/> Make {REEL_SECONDS}s reel</button>}
          </div>
          {canSound && <label className="mt-2 flex items-center gap-2 text-xs text-white/85"><input type="checkbox" checked={sound} disabled={!!busy} onChange={e => setSound(e.target.checked)} /> Include original soundtrack</label>}
          <p className="mt-2 text-xs text-white/60">Four matching cards. The story link opens every chapter. The reel never records your screen or microphone.</p>
        </div>
      </div>
      <details className="mt-3 rounded-lg border border-white/10 px-3 py-2 text-xs text-white/80">
        <summary className="cursor-pointer font-semibold text-white/90">Read the metrics</summary>
        <p className="mt-2">{data.hook[0]}. {data.hook[1]}.</p>
        <p className="mt-1 italic">{reelTagline(data.handle, data.year, data.hook)}</p>
        {data.rhythm && <p className="mt-1">{data.rhythm.detail}</p>}
        <dl className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1">
          {data.chapters.flatMap(chapter => [
            ...(chapter.bars ?? []).map(([label, count]) => [count.toLocaleString("en"), label]),
            ...(chapter.metrics ?? []),
          ]).map(([value, label]) => (
            <div key={label} className="rounded border border-white/10 p-2">
              <dt className="text-white/65">{label}</dt><dd className="mt-1 break-words font-semibold text-white">{value}</dd>
            </div>
          ))}
        </dl>
        {data.chapters.map(chapter => chapter.note && <p key={chapter.title} className="mt-2 text-white/65">{chapter.note}</p>)}
      </details>
      {busy === "reel" && <div className="mt-2 flex flex-wrap items-center gap-2"><progress aria-label="Video render progress" max={100} value={progress} /><button type="button" className={action} onClick={() => abort.current?.abort()}>Cancel reel</button></div>}
      <p role="status" className="mt-2 text-xs text-lime-200">{status}</p>
      {fallback && <input aria-label="Share link" className="mt-1 w-full rounded bg-black/30 p-2 text-xs" value={fallback} readOnly onFocus={e => e.target.select()} />}
      {reel && <div className="mt-3 flex flex-wrap items-start gap-3">
        <video controls playsInline preload="metadata" src={reel.url} className="w-28 rounded-lg" aria-label="Reel preview" />
        <div className="min-w-36 flex-1">
          <div className="flex flex-wrap gap-1.5">
            {reel.nativeShare && <button type="button" className={action + " bg-lime-300 text-black hover:bg-lime-200"} onClick={shareVideo}><Share2 size={14}/> Share or save video</button>}
            <a className={action} href={reel.url} download={reel.file.name}><Download size={14}/> Download {reel.extension.toUpperCase()}</a>
            <a className={action} href={reel.url} target="_blank" rel="noopener noreferrer">Open video</a>
          </div>
          <p className="mt-2 text-xs text-white/70">{reel.nativeShare ? "On iPhone, choose Save Video if offered, or Save to Files." : "If your browser plays the file instead of downloading it, try Open video and use your browser’s Share menu."}</p>
        </div>
      </div>}
    </section>
  );
}
