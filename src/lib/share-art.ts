import { reelTagline } from "./share-metrics";

const integer = new Intl.NumberFormat("en");

export type StoryArt = {
  year: number; handle: string; kind: "developer" | "repository"; sample?: boolean; through?: string;
  daily?: number[]; monthly?: number[]; stats: [string, string][];
  hook: [string, string];
  rhythm?: { headline: string; detail: string; partial?: boolean };
  chapters: { title: string; metrics?: [string, string][]; bars?: [string, number][]; note?: string }[];
};
export type CardFormat = "square" | "portrait";
export const cardNames = ["overview", "activity", "impact", "highlights"];

export function drawCard(context: CanvasRenderingContext2D, data: StoryArt, format: CardFormat, index: number, reveal = 1) {
  const portrait = format === "portrait", w = 1080, h = portrait ? 1920 : 1080;
  const palettes = [
    ["#f3ebd8", "#f3ebd8", "#aa3b2f"], ["#12312f", "#152520", "#aee7c2"],
    ["#3f2a24", "#231815", "#f7c191"], ["#352d39", "#211b25", "#e7c8dd"],
  ];
  const [light, dark, accent] = palettes[index];
  const chapter = data.chapters[index - 2];
  const heading = index === 1 ? (data.kind === "developer" ? "Your rhythm" : "Commit rhythm") : (chapter?.title ?? "");
  const ctx = context;
  const gradient = ctx.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, light); gradient.addColorStop(1, dark);
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = accent + "7a"; ctx.lineWidth = 3; ctx.strokeRect(52, 52, w - 104, h - 104);
  const label = (text: string, x: number, y: number, max = 898, color = accent, size = 24) => {
    ctx.fillStyle = color; ctx.font = `600 ${size}px monospace`; ctx.fillText(text, x, y, max);
  };
  const type = (text: string, x: number, y: number, size: number, color = "#f6faf6", max = 898) => {
    ctx.fillStyle = color; ctx.font = `850 ${size}px system-ui`; ctx.fillText(text, x, y, max);
  };
  if (index === 0) {
    const paper = "#f3ebd8", ink = "#272d28", vermilion = "#aa3b2f";
    ctx.fillStyle = paper; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#272d2855"; ctx.lineWidth = 2; ctx.strokeRect(46, 46, 988, h - 92);
    label(`KUBESIMPLIFY / FIELD NOTES · ${data.year}`, 81, 111, 898, vermilion, 26);
    type("The shape of", 77, portrait ? 255 : 200, portrait ? 112 : 76, ink);
    type("your year.", 77, portrait ? 370 : 280, portrait ? 112 : 76, ink);
    const cx = 540, cy = portrait ? 847 : 557, radius = portrait ? 360 : 232;
    const points = data.daily?.length ? data.daily : (data.monthly ?? []).filter(v => v >= 0);
    ctx.strokeStyle = "#272d2833"; ctx.lineWidth = 1.5;
    for (const fraction of [0.42, 0.53, 0.68, 0.82, 0.99]) {
      ctx.beginPath(); ctx.arc(cx, cy, radius * fraction, 0, Math.PI * 2); ctx.stroke();
    }
    const max = Math.max(1, ...points);
    const steps = data.daily?.length ? 365 : 12;
    points.forEach((value, i) => {
      if (reveal < 1 && i >= Math.ceil(points.length * reveal)) return;
      const theta = (i / steps) * Math.PI * 2 - Math.PI / 2;
      const inner = radius * .46;
      const height = radius * (value === 0 ? .018 : (.1 + .42 * Math.sqrt(value / max)));
      ctx.strokeStyle = value === 0 ? "#797d68" : value > max * .70 ? vermilion : ink;
      ctx.lineWidth = steps === 12 ? (portrait ? 13 : 8) : (portrait ? 3.2 : 2.4);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(theta) * inner, cy + Math.sin(theta) * inner);
      ctx.lineTo(cx + Math.cos(theta) * (inner + height), cy + Math.sin(theta) * (inner + height));
      ctx.stroke();
    });
    ctx.textAlign = "center";
    type(String(data.year), cx, cy + (portrait ? 29 : 19), portrait ? 88 : 64, ink, 245);
    ctx.textAlign = "start";
    label(data.sample ? "SAMPLE DATA / ACTIVITY PRINT" : data.kind === "developer" ? "EACH MARK REPRESENTS A DAY" : "EACH MARK REPRESENTS A MONTH", 81, portrait ? 1268 : 837, 898, vermilion, 23);
    type(data.kind === "developer" ? "@"+data.handle : data.handle, 77, portrait ? 1390 : 908, portrait ? 92 : 55, ink);
    if (portrait) {
      type(data.hook[0], 77, 1545, 87, ink);
      label(data.hook[1].toUpperCase(), 81, 1630, 898, ink, 31);
    } else {
      label(data.hook[1].toUpperCase(), 81, 959, 898, vermilion, 24);
    }
    if (portrait) label(reelTagline(data.handle, data.year, data.hook), 81, 1732, 898, vermilion, 28);
    const footer = data.through ? `THROUGH ${data.through} UTC` : "FULL-YEAR EDITION";
    label(`${footer}  /  GITHUB WRAPPED`, 81, h - 73, 898, ink, 22);
    return;
  }
  label(`FIELD NOTES ${data.year} / ${data.sample ? "SAMPLE / " : ""}0${index + 1}`, 91, 132);
  type(heading, 85, portrait ? 440 : 344, 113, accent);
  type(data.kind === "developer" ? "@"+data.handle : data.handle, 91, portrait ? 550 : 454, portrait ? 62 : 53);
  if (index === 1) {
    const top = portrait ? 815 : 623;
    const colors = ["#ffffff14", "#ffffff32", accent+"66", accent+"aa", accent];
    if (data.daily?.length) {
      label("CONTRIBUTIONS BY DAY", 91, top - 48);
      const cell = Math.min(22, Math.floor(898 / Math.ceil(data.daily.length / 7)));
      const rowHeight = portrait ? 57 : cell;
      data.daily.forEach((value, i) => {
        if (reveal < 1 && i >= Math.ceil(data.daily!.length * reveal)) return;
        ctx.fillStyle = colors[value > 10 ? 4 : value > 5 ? 3 : value > 2 ? 2 : value > 0 ? 1 : 0];
        ctx.fillRect(91 + Math.floor(i / 7) * cell, top + (i % 7) * rowHeight, cell - 2, rowHeight - 3);
      });
      const active = data.daily.filter(value => value > 0).length;
      type(String(active).padStart(2, "0"), 91, portrait ? 1510 : 855, portrait ? 140 : 66, accent, 410);
      label("ACTIVE DAYS", portrait ? 91 : 278, portrait ? 1566 : 855, 550);

    } else if (data.monthly?.length) {
      label("DEFAULT-BRANCH COMMITS BY MONTH", 91, top - 48);
      const max = Math.max(1, ...data.monthly), graphHeight = portrait ? 490 : 223;
      data.monthly.forEach((value, i) => {
        if (value < 0) return;
        const bar = Math.max(3, Math.round(value / max * graphHeight * reveal));
        ctx.fillStyle = value === max ? accent : accent+"88";
        ctx.fillRect(91 + i * 75, top + graphHeight - bar, 58, bar);
        label("JFMAMJJASOND"[i], 108 + i * 75, top + graphHeight + 33);
      });
    } else {
      label("ACTIVITY CALENDAR UNAVAILABLE", 91, top);
    }
    if (data.rhythm) {
      const portraitMonth = data.kind === "repository";
      if (portrait) {
        type(data.rhythm.headline, 91, portraitMonth ? 1545 : 1680, portraitMonth ? 74 : 44, accent);
        label(data.rhythm.detail, 91, portraitMonth ? 1610 : 1735, 898, "#d6e3d9", 27);
      } else {
        label(data.rhythm.detail, 91, 935, 898, "#d6e3d9");
      }
    }
  } else if (chapter.bars) {
    const top = portrait ? 750 : 536, row = portrait ? 215 : 95;
    const maximum = Math.max(1, ...chapter.bars.map(([, n]) => n));
    chapter.bars.forEach(([name, count], i) => {
      const y = top + row * i;
      label(name.toUpperCase(), 91, y, 560, "#d6e3d9", portrait ? 33 : 25);
      ctx.textAlign = "right";
      type(integer.format(count), 989, y + 1, portrait ? 58 : 35, accent, 300);
      ctx.textAlign = "start";
      ctx.fillStyle = accent+"27"; ctx.fillRect(91, y + (portrait ? 26 : 13), 898, portrait ? 27 : 13);
      ctx.fillStyle = accent; ctx.fillRect(91, y + (portrait ? 26 : 13), 898 * (count / maximum) * reveal, portrait ? 27 : 13);
    });
    if (chapter.note) label(chapter.note, 91, portrait ? 1688 : 930, 898, "#d6e3d9", portrait ? 25 : 21);
  } else {
    const metrics = chapter.metrics ?? [];
    const first = metrics[0];
    const second = metrics[1];
    const rule = (y: number) => {
      ctx.strokeStyle = accent+"66"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(91,y); ctx.lineTo(989,y); ctx.stroke();
    };
    rule(portrait ? 691 : 530);
    if (first) {
      type(first[0], 81, portrait ? 1050 : 703, portrait ? 216 : 150, accent);
      label(first[1].toUpperCase(), 91, portrait ? 1125 : 745, 898, accent, portrait ? 34 : 26);
    }
    rule(portrait ? 1252 : 795);
    if (second) {
      type(second[0], 85, portrait ? 1490 : 885, portrait ? 107 : 61);
      label(second[1].toUpperCase(), 91, portrait ? 1555 : 915, 898, "#d6e3d9", portrait ? 31 : 23);
    }
    if (chapter.note) label(chapter.note, 91, portrait ? 1705 : 956, 898, "#d6e3d9", portrait ? 25 : 17);
  }
  label("BUILT BY KUBESIMPLIFY", 91, h - 90, 470, "#d6e3d9");
  if (data.through) {
    ctx.textAlign = "right";
    label(`THROUGH ${data.through} UTC`, w - 91, h - 90, 390, "#d6e3d9", 21);
    ctx.textAlign = "start";
  }
}

export function cardCanvas(data: StoryArt, format: CardFormat, index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080; canvas.height = format === "portrait" ? 1920 : 1080;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Card export isn’t available in this browser.");
  drawCard(context, data, format, index);
  return canvas;
}

export function encodePng(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG export failed.")), "image/png"));
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
