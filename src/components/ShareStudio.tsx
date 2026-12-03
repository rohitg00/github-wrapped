"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download, Film, Images, Share2 } from "lucide-react";
import { palettes } from "@/lib/card-palettes";
import { cardCanvas, cardNames, drawCard, encodePng, loadAvatar, loadCardFonts, saveBlob, type CardFormat, type StoryArt } from "@/lib/share-art";
import { shareZip } from "@/lib/share-pack";
import { reelTagline } from "@/lib/share-metrics";
import { makeReel, reelFormat, REEL_SECONDS } from "@/lib/share-reel";

const labels = ["Grid", "Headline", "Calendar", "Work"];

export default function ShareStudio(data: StoryArt) {
  const [format, setFormat] = useState<CardFormat>("portrait");
  const [selected, setSelected] = useState(0);
  const [color, setColor] = useState(0);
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
  const assets = useRef<Promise<HTMLImageElement | undefined>>(undefined);
  const palette = palettes[color];
  const prefix = `github-wrapped-${data.year}-${data.handle.replace(/[^a-z0-9_.-]/gi, "-")}`;
  useEffect(() => {
    assets.current = Promise.all([loadAvatar(data.avatar), loadCardFonts()]).then(([avatar]) => avatar);
  }, [data.avatar]);
  useEffect(() => {
    let stale = false;
    void assets.current?.then(avatar => {
      const ctx = preview.current?.getContext("2d", {alpha:false});
      if (ctx && !stale) drawCard(ctx, data, format, selected, { palette, avatar });
    });
    return () => { stale = true; };
  }, [data, format, selected, palette]);
  useEffect(() => {
    const node = preview.current;
    setSupported(Boolean(node && reelFormat(node)));
    setCanSound(Boolean(node && typeof AudioContext !== "undefined" && reelFormat(node, true)));
    return () => abort.current?.abort();
  }, []);
  useEffect(() => () => { if (reel) URL.revokeObjectURL(reel.url); }, [reel]);

  const story = `${data.hook[0]}: ${data.hook[1]}. ${reelTagline(data.handle, data.year, data.hook)}`;

  function storyURL() {
    const url = new URL(window.location.href);
    url.searchParams.set("year", String(data.year));
    url.hash = "";
    return url.href;
  }
  function caption() {
    const [metric, label] = data.stats[0];
    return `${data.sample ? "Sample story: " : ""}${data.handle}, GitHub Wrapped ${data.year}: ${metric} ${label.toLowerCase()}. ${story}`;
  }
  async function copy() {
    const url = storyURL();
    try {
      await navigator.clipboard.writeText(url);
      setFallback(""); setStatus("Link copied.");
    } catch {
      setFallback(url); setStatus("Copy the link below.");
    }
  }
  async function share() {
    if (typeof navigator.share !== "function") { await copy(); return; }
    try {
      await navigator.share({ title: `${data.handle}, GitHub Wrapped ${data.year}`, text: caption(), url: storyURL() });
      setStatus("Story shared.");
    } catch (error) {
      if ((error as Error).name !== "AbortError") await copy();
    }
  }
  async function exportCards(all: boolean) {
    setBusy(all ? "pack" : "png");
    setStatus("");
    try {
      const avatar = await assets.current;
      const file = async (index: number) => ({
        name: `${String(index + 1).padStart(2, "0")}-${cardNames[index]}.png`,
        blob: await encodePng(cardCanvas(data, format, index, { palette, avatar })),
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
    } catch { setStatus("The download didn’t finish. Try again or copy the link."); }
    finally { setBusy(null); }
  }
  async function render() {
    const controller = new AbortController();
    abort.current = controller;
    setBusy("reel"); setProgress(0); setStatus(""); setReel(undefined);
    try {
      const avatar = await assets.current;
      const frames = cardNames.map((_, index) => cardCanvas(data, "portrait", index, { palette, avatar }));
      const clip = await makeReel(frames, data, controller.signal, setProgress, matchMedia("(prefers-reduced-motion: reduce)").matches, canSound && sound, { palette, avatar });
      const file = new File([clip.blob], `${prefix}-reel.${clip.extension}`, {type:clip.blob.type});
      let nativeShare = false;
      try {
        nativeShare = typeof navigator.share === "function" && navigator.canShare?.({files:[file]}) === true;
      } catch {}
      setReel({ url:URL.createObjectURL(file), file, extension:clip.extension, nativeShare });
      setStatus("Reel ready to preview and download.");
    } catch (error) {
      setStatus((error as Error).name === "AbortError" ? "Reel canceled. Keep this tab open while it renders." : (error as Error).message);
    } finally { setBusy(null); abort.current = null; }
  }
  function recolor(index: number) {
    if (index === color) return;
    setColor(index);
    if (reel) { setReel(undefined); setStatus(""); }
  }
  async function shareVideo() {
    if (!reel?.nativeShare) return;
    try {
      await navigator.share({files:[reel.file]});
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        setStatus("Couldn’t open the share sheet. Try Download file or Open video.");
      }
    }
  }
  return (
    <section aria-label="Share your story" className="studio">
      <div className="studio-preview">
        <canvas ref={preview} width={1080} height={format === "portrait" ? 1920 : 1080} role="img" aria-label={`${labels[selected]} card preview for ${data.name ? `${data.name}, ${data.handle}` : data.handle}`} />
      </div>
      <div className="studio-controls">
        <div className="studio-group" role="group" aria-label="Card to preview">
          {labels.map((label, index) => <button key={label} type="button" className="btn" aria-pressed={index === selected} onClick={() => setSelected(index)}>{label}</button>)}
        </div>
        <div className="studio-group" role="group" aria-label="Card colour">
          {palettes.map((item, index) => <button key={item.name} type="button" className="studio-swatch" aria-label={item.name} aria-pressed={index === color} disabled={busy === "reel"} style={{ background: item.ground }} onClick={() => recolor(index)}><span style={{ background: item.accent }} /></button>)}
        </div>
        <div className="studio-group" role="group" aria-label="Card format">
          <button type="button" className="btn" aria-pressed={format === "square"} onClick={() => setFormat("square")}>Square 1:1</button>
          <button type="button" className="btn" aria-pressed={format === "portrait"} onClick={() => setFormat("portrait")}>Story 9:16</button>
        </div>
        <div className="studio-group">
          <button type="button" onClick={share} className="btn btn-solid"><Share2 size={17} aria-hidden /> Share story</button>
          <button type="button" onClick={copy} className="btn"><Copy size={17} aria-hidden /> Copy link</button>
        </div>
        <div className="studio-group">
          <button type="button" disabled={!!busy} onClick={() => exportCards(false)} className="btn"><Download size={17} aria-hidden /> Save card</button>
          <button type="button" disabled={!!busy} onClick={() => exportCards(true)} className="btn"><Images size={17} aria-hidden /> Save all 4</button>
          {supported && <button type="button" disabled={!!busy} onClick={render} className="btn"><Film size={17} aria-hidden /> Make {REEL_SECONDS}s reel</button>}
        </div>
        {canSound && <label className="note"><input type="checkbox" checked={sound} disabled={!!busy} onChange={e => setSound(e.target.checked)} /> Add the soundtrack to the reel</label>}
        {busy === "reel" && <div className="studio-group" style={{ alignItems: "center" }}><progress aria-label="Video render progress" max={100} value={progress} /><button type="button" className="btn" onClick={() => abort.current?.abort()}>Cancel reel</button><span className="note">Keep this tab open.</span></div>}
        <p role="status" className="note">{status}</p>
        {fallback && <input aria-label="Share link" className="select" value={fallback} readOnly onFocus={e => e.target.select()} />}
        {reel && <div className="studio-group">
          <video controls playsInline preload="metadata" src={reel.url} aria-label="Reel preview" />
          <div className="studio-group" style={{ flex: 1, alignContent: "flex-start", minWidth: 180 }}>
            {reel.nativeShare && <button type="button" className="btn btn-solid" onClick={shareVideo}><Share2 size={17} aria-hidden /> Share or save video</button>}
            <a className="btn" href={reel.url} download={reel.file.name}><Download size={17} aria-hidden /> Download {reel.extension.toUpperCase()}</a>
            <a className="btn" href={reel.url} target="_blank" rel="noopener noreferrer">Open video</a>
            <p className="note">{reel.nativeShare ? "On iPhone, choose Save Video if offered, or Save to Files." : "If the file plays instead of downloading, try Open video and use your browser’s Share menu."}</p>
          </div>
        </div>}
        <details>
          <summary>What the cards say</summary>
          <p className="mt-2">{data.headline.lead} {data.headline.value} {data.headline.tail}.</p>
          <p className="mt-2">{story}</p>
          {data.rhythm && <p className="mt-2">{data.rhythm.headline}: {data.rhythm.detail}</p>}
          <ul className="rows mt-3">
            {data.facts.map(([label, value]) => <li key={label}><span>{label}</span><strong>{value}</strong></li>)}
            {data.languages?.map(item => <li key={item.name}><span>{item.name}</span><strong>{item.percentage}%</strong></li>)}
          </ul>
          <ul className="rows mt-3">
            {data.chapters.flatMap(chapter => [
              ...(chapter.bars ?? []).map(([label, count]) => [count.toLocaleString("en"), label]),
              ...(chapter.metrics ?? []),
            ]).map(([value, label]) => <li key={label}><span>{label}</span><strong>{value}</strong></li>)}
          </ul>
          {data.chapters.map(chapter => chapter.note && <p key={chapter.title} className="note mt-2">{chapter.note}</p>)}
        </details>
      </div>
    </section>
  );
}
