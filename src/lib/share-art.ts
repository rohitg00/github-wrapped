import type { Palette } from "./card-palettes";
import { levelOf } from "./cell-field";

const integer = new Intl.NumberFormat("en");

export type StoryArt = {
  year: number; handle: string; kind: "developer" | "repository"; sample?: boolean; through?: string;
  avatar?: string; name?: string;
  daily?: number[]; startDay?: number; monthly?: number[]; stats: [string, string][];
  headline: { lead: string; value: string; tail: string };
  facts: [string, string][];
  languages?: { name: string; percentage: number }[];
  hook: [string, string];
  rhythm?: { headline: string; detail: string; partial?: boolean };
  chapters: { title: string; metrics?: [string, string][]; bars?: [string, number][]; note?: string }[];
};
export type CardFormat = "square" | "portrait";
export type CardOptions = { palette: Palette; avatar?: HTMLImageElement; reveal?: number };
export const cardNames = ["grid", "headline", "calendar", "work"];

const family = `"Mona Sans", system-ui, sans-serif`;
const LEFT = 64, WIDTH = 952, GAP = 16, MIN = 30, CAP = .73;
const MONTHS = "JFMAMJJASOND";

type Face = "display" | "body";
type Box = { x: number; y: number; w: number; h: number };
type Line = { size?: number; face?: Face; color?: string; align?: CanvasTextAlign; max?: number };

const fontOf = (size: number, face: Face) => face === "display" ? `800 expanded ${size}px ${family}` : `600 ${size}px ${family}`;

export async function loadCardFonts() {
  await Promise.all([
    document.fonts.load(fontOf(100, "display")),
    document.fonts.load(fontOf(30, "body")),
  ]).catch(() => {});
}

export function loadAvatar(src?: string): Promise<HTMLImageElement | undefined> {
  if (!src) return Promise.resolve(undefined);
  return new Promise(resolve => {
    const image = new Image();
    const timer = window.setTimeout(() => resolve(undefined), 4000);
    const finish = (result?: HTMLImageElement) => { window.clearTimeout(timer); resolve(result); };
    image.crossOrigin = "anonymous";
    image.onload = () => finish(image);
    image.onerror = () => finish();
    image.src = src;
  });
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
}

export function contrast(a: string, b: string) {
  const first = luminance(a), second = luminance(b);
  return (Math.max(first, second) + .05) / (Math.min(first, second) + .05);
}

function visibleShade({ ramp, ground }: Palette) {
  const channels = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const from = channels(ramp[0]), to = channels(ramp[1]);
  for (let step = 0; step < 10; step++) {
    const shade = `#${from.map((value, i) => Math.round(value + (to[i] - value) * step / 10).toString(16).padStart(2, "0")).join("")}`;
    if (contrast(shade, ground) >= 1.6) return shade;
  }
  return ramp[1];
}

export function drawCard(ctx: CanvasRenderingContext2D, data: StoryArt, format: CardFormat, index: number, options: CardOptions) {
  const { palette, avatar, reveal = 1 } = options;
  const portrait = format === "portrait", w = 1080, h = portrait ? 1920 : 1080;
  const pick = (tall: number, square: number) => portrait ? tall : square;
  const handle = data.kind === "developer" ? `@${data.handle}` : data.handle;
  const bottom = pick(1725, 958);

  const measure = (value: string, size: number, face: Face) => {
    ctx.font = fontOf(size, face);
    return ctx.measureText(value).width;
  };
  const fit = (value: string, largest: number, face: Face, max: number) => {
    const size = Math.max(MIN, largest);
    return Math.max(MIN, Math.min(size, Math.floor(size * max / Math.max(1, measure(value, size, face)))));
  };
  const descent = (value: string) => /[,gjpqy]/.test(value) ? .19 : 0;
  const clip = (value: string, size: number, face: Face, max: number) => {
    if (measure(value, size, face) <= max) return value;
    const letters = Array.from(value);
    while (letters.length > 1 && measure(`${letters.join("").trimEnd()}…`, size, face) > max) letters.pop();
    return `${letters.join("").trimEnd()}…`;
  };
  const write = (value: string, x: number, y: number, line: Line = {}) => {
    const { size = MIN, face = "body", color = palette.text, align = "left", max = WIDTH } = line;
    const fitted = fit(value, size, face, max), text = clip(value, fitted, face, max);
    ctx.font = fontOf(fitted, face);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    ctx.textAlign = "left";
    return ctx.measureText(text).width;
  };
  const wrap = (value: string, size: number, face: Face, max: number, limit: number) => {
    const lines: string[] = [];
    for (const word of value.split(" ")) {
      const last = lines[lines.length - 1];
      if (last !== undefined && (lines.length === limit || measure(`${last} ${word}`, size, face) <= max)) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    if (lines.length !== 2) return lines;
    const words = value.split(" ");
    const widest = (pair: string[]) => Math.max(...pair.map(line => measure(line, size, face)));
    return words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")])
      .reduce((best, pair) => widest(pair) < widest(best) ? pair : best, lines);
  };
  const block = (x: number, y: number, width: number, height: number, radius: number, color: string) => {
    if (width <= 0 || height <= 0) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, Math.min(radius, width / 2, height / 2));
    ctx.fill();
  };

  const identity = () => {
    const side = pick(132, 100), x = LEFT + side + 24;
    const radius = side * .24;
    if (avatar?.naturalWidth) {
      const crop = Math.min(avatar.naturalWidth, avatar.naturalHeight);
      block(LEFT, LEFT, side, side, radius, "#ffffff");
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(LEFT, LEFT, side, side, radius);
      ctx.clip();
      ctx.drawImage(avatar, (avatar.naturalWidth - crop) / 2, (avatar.naturalHeight - crop) / 2, crop, crop, LEFT, LEFT, side, side);
      ctx.restore();
    } else {
      block(LEFT, LEFT, side, side, radius, palette.accent);
      write(data.handle.slice(0, 1).toUpperCase(), LEFT + side / 2, LEFT + side / 2 + side * .58 * CAP / 2, { size: side * .58, face: "display", color: palette.onAccent, align: "center", max: side });
    }
    write(handle, x, LEFT + side * .46, { size: pick(62, 50), face: "display", max: LEFT + WIDTH - x });
    write(`${data.year} on GitHub`, x, LEFT + side * .86, { size: pick(36, 31), color: palette.muted, max: 420 });
    if (data.sample) write("Sample data", LEFT + WIDTH, LEFT + side * .86, { size: pick(36, 31), color: palette.muted, align: "right", max: 260 });
    return LEFT + side + pick(36, 28);
  };

  const tile = (box: Box, label: string, value: string, emphasis = false) => {
    const pad = box.h < 140 ? 20 : 30;
    const labelSize = Math.min(38, Math.max(MIN, box.h * .17));
    const front = emphasis ? palette.onAccent : palette.text;
    block(box.x, box.y, box.w, box.h, 28, emphasis ? palette.accent : palette.tile);
    if (box.h < 92) {
      const room = Math.max(box.w * .3, box.w - pad * 2 - 14 - measure(label, MIN, "body"));
      const size = fit(value, Math.min(44, box.h * .6), "display", room), base = box.y + (box.h + MIN * CAP) / 2;
      const used = write(value, box.x + box.w - pad, box.y + (box.h + size * CAP) / 2, { size, face: "display", color: front, align: "right", max: room });
      write(label, box.x + pad, base, { color: emphasis ? front : palette.muted, max: box.w - pad * 2 - used - 14 });
      return;
    }
    const room = box.h - pad * 2 - labelSize * CAP - 16;
    write(label, box.x + pad, box.y + pad + labelSize * CAP, { size: labelSize, color: emphasis ? front : palette.muted, max: box.w - pad * 2 });
    write(value, box.x + pad, box.y + box.h - pad, { size: Math.min(112, room / CAP), face: "display", color: front, max: box.w - pad * 2 });
  };
  const split = (row: [string, string][], width: number, size: number) => {
    const inner = width - GAP * (row.length - 1);
    const needs = row.map(([label, value]) => 60 + Math.max(measure(label, 32, "body"), measure(value, size, "display")));
    if (row.length < 2) return [inner];
    const share = Math.min(.62, Math.max(.38, needs[0] / (needs[0] + needs[1])));
    return [inner * share, inner * (1 - share)];
  };
  const tiles = (items: [string, string][], area: Box, columns = 2) => {
    const rows = Math.ceil(items.length / columns);
    const height = (area.h - GAP * (rows - 1)) / Math.max(1, rows);
    for (let r = 0; r < rows; r++) {
      const row = items.slice(r * columns, (r + 1) * columns);
      const widths = split(row, area.w, Math.min(80, height * .42));
      let x = area.x;
      row.forEach(([label, value], i) => {
        tile({ x, y: area.y + r * (height + GAP), w: widths[i], h: height }, label, value);
        x += widths[i] + GAP;
      });
    }
  };

  const days = data.daily ?? [], lead = data.startDay ?? 0;
  const yearDays = Math.max(days.length, Math.round((Date.UTC(data.year + 1, 0, 1) - Date.UTC(data.year, 0, 1)) / 86_400_000));
  const weeks = Math.ceil((yearDays + lead) / 7);
  const weekOf = (month: number) => Math.floor(((Date.UTC(data.year, month, 1) - Date.UTC(data.year, 0, 1)) / 86_400_000 + lead) / 7);
  const cells = (x: number, y: number, pitch: number, vertical: boolean) => {
    const side = pitch * .84, shown = Math.ceil(days.length * reveal);
    for (let i = 0; i < yearDays; i++) {
      const slot = i + lead, week = Math.floor(slot / 7), weekday = slot % 7;
      ctx.globalAlpha = i < days.length ? 1 : .5;
      block(x + (vertical ? weekday : week) * pitch, y + (vertical ? week : weekday) * pitch, side, side, side * .22, palette.ramp[i < shown ? levelOf(days[i]) : 0]);
    }
    ctx.globalAlpha = 1;
  };
  const months = data.monthly ?? [], peak = Math.max(1, ...months);
  const columns = (area: Box) => {
    const step = (area.w + GAP) / 12, wide = step - GAP, floor = area.y + area.h - 42;
    for (let i = 0; i < 12; i++) {
      const value = months[i] ?? -1, x = area.x + i * step;
      ctx.globalAlpha = value < 0 ? .5 : 1;
      block(x, area.y, wide, floor - area.y, 14, palette.ramp[0]);
      ctx.globalAlpha = 1;
      if (value > 0) {
        const tall = Math.max(16, (floor - area.y) * value / peak * reveal);
        block(x, floor - tall, wide, tall, 14, palette.ramp[value === peak ? 4 : 3]);
      }
      write(MONTHS[i], x + wide / 2, area.y + area.h, { color: palette.muted, align: "center", max: step });
    }
  };
  const gridHeight = WIDTH / (weeks - .16) * 6.84;
  const yearHeight = (flexible: number) => days.length ? gridHeight + pick(44, 0) : months.length ? flexible : 0;
  const year = (y: number, height: number) => {
    if (days.length) {
      const pitch = WIDTH / (weeks - .16);
      cells(LEFT, y, pitch, false);
      if (portrait) for (let m = 0; m < 12; m++) write(MONTHS[m], LEFT + (weekOf(m) + (m ? 1 : 0)) * pitch, y + height, { color: palette.muted });
    } else if (months.length) columns({ x: LEFT, y, w: WIDTH, h: height });
  };

  const languages = (data.languages ?? []).filter(item => item.percentage > 0);
  const shades = [palette.ramp[4], palette.ramp[3], palette.ramp[2], palette.ramp[1], visibleShade(palette)];
  const legendSize = pick(34, MIN), legendStep = pick(50, 40), strip = pick(44, 28);
  const legend = () => {
    const placed: { text: string; x: number; row: number; color: string }[] = [];
    let x = 0, row = 0;
    languages.forEach((item, i) => {
      const text = clip(`${item.name} ${item.percentage < 1 ? "<1" : Math.round(item.percentage)}%`, legendSize, "body", WIDTH - 40);
      const width = 38 + measure(text, legendSize, "body");
      if (x > 0 && x + width > WIDTH) { x = 0; row++; }
      if (row < 2) placed.push({ text, x, row, color: shades[i % shades.length] });
      x += width + 34;
    });
    return placed;
  };
  const languageBar = (y: number, entries: ReturnType<typeof legend>) => {
    const total = Math.max(100, languages.reduce((sum, item) => sum + item.percentage, 0));
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(LEFT, y, WIDTH, strip, strip * .36);
    ctx.clip();
    ctx.fillStyle = palette.tile;
    ctx.fillRect(LEFT, y, WIDTH, strip);
    let x = LEFT;
    languages.forEach((item, i) => {
      const width = WIDTH * item.percentage / total;
      ctx.fillStyle = shades[i % shades.length];
      ctx.fillRect(x, y, Math.max(2, width - 4), strip);
      x += width;
    });
    ctx.restore();
    for (const entry of entries) {
      const base = y + strip + 16 + legendSize * CAP + entry.row * legendStep;
      block(LEFT + entry.x, base - legendSize * CAP, 26, 26, 6, entry.color);
      write(entry.text, LEFT + entry.x + 38, base, { size: legendSize });
    }
  };

  const sentence = (area: Box, accent: string, share: number, largest: number) => {
    const { lead: opening, value, tail } = data.headline;
    const valueSize = fit(value, area.h * share / CAP, "display", area.w), drop = valueSize * descent(value);
    let size = largest, before: string[] = [], after: string[] = [], used = 0;
    for (; size >= MIN; size -= 2) {
      before = wrap(opening, size, "display", area.w, 2);
      after = wrap(tail, size, "display", area.w, 2);
      used = size * CAP + (before.length - 1 + after.length - 1) * size * 1.08 + size * .42 + Math.max(size * .42, drop + 14) + valueSize * CAP + size * CAP;
      if (used <= area.h && [...before, ...after].every(line => measure(line, size, "display") <= area.w)) break;
    }
    size = Math.max(MIN, size);
    let y = area.y + size * CAP;
    before.forEach((line, i) => write(line, area.x, y + i * size * 1.08, { size, face: "display", max: area.w }));
    y += (before.length - 1) * size * 1.08 + size * .42 + valueSize * CAP;
    write(value, area.x, y, { size: valueSize, face: "display", color: accent, max: area.w });
    y += Math.max(size * .42, drop + 14) + size * CAP;
    after.forEach((line, i) => write(line, area.x, y + i * size * 1.08, { size, face: "display", max: area.w }));
    return y + (after.length - 1) * size * 1.08 + size * .22;
  };
  const valueColor = contrast(palette.accent, palette.ground) >= 3 ? palette.accent : palette.text;

  const drawGrid = (top: number) => {
    const entries = legend(), space = pick(36, 26);
    const languageHeight = entries.length ? strip + 16 + legendSize * CAP + entries[entries.length - 1].row * legendStep + 8 : 0;
    const calendarHeight = yearHeight(pick(420, 190));
    let floor = bottom;
    if (calendarHeight) { floor -= calendarHeight; year(floor, calendarHeight); floor -= space; }
    if (languageHeight) { floor -= languageHeight; languageBar(floor, entries); floor -= space; }
    const area = floor - top, facts = data.facts.slice(0, 6);
    const beside = portrait ? [] : facts.slice(0, 2), below = portrait ? facts : facts.slice(2);
    const rows = Math.ceil(below.length / 2), unit = (area - GAP * (rows + 1)) / (rows + 2);
    const big: Box = { x: LEFT, y: top, w: beside.length ? 560 : WIDTH, h: rows ? unit * 2 + GAP : area };
    const pad = pick(40, 30), label = pick(46, 34), inner = big.w - pad * 2;
    block(big.x, big.y, big.w, big.h, 28, palette.accent);
    if (portrait) write(data.headline.lead, big.x + pad, big.y + pad + label * CAP, { size: label, color: palette.onAccent, max: inner });
    write(data.headline.tail, big.x + pad, big.y + big.h - pad - 6, { size: label, color: palette.onAccent, max: inner });
    const ceiling = big.y + pad + (portrait ? label * CAP + 34 : 0), base = big.y + big.h - pad - 6 - label * CAP - pick(34, 24);
    const drop = descent(data.headline.value), size = fit(data.headline.value, (base - ceiling) / (CAP + drop), "display", inner);
    write(data.headline.value, big.x + pad, (ceiling + base + size * (CAP - drop)) / 2, { size, face: "display", color: palette.onAccent, max: inner });
    if (beside.length) tiles(beside, { x: LEFT + 560 + GAP, y: top, w: WIDTH - 560 - GAP, h: big.h }, 1);
    if (below.length) tiles(below, { x: LEFT, y: top + big.h + GAP, w: WIDTH, h: area - big.h - GAP });
  };

  const drawHeadline = (top: number) => {
    const calendarHeight = yearHeight(pick(380, 164)), facts = data.facts.slice(0, 4), rows = Math.ceil(facts.length / 2);
    const space = pick(52, 28), floor = bottom - (calendarHeight ? calendarHeight + space : 0);
    if (calendarHeight) year(bottom - calendarHeight, calendarHeight);
    const least = rows ? rows * pick(170, 118) + GAP * (rows - 1) : 0;
    const start = top + pick(20, 4);
    const end = sentence({ x: LEFT, y: start, w: WIDTH, h: floor - least - space - start }, valueColor, pick(.4, .46), pick(124, 84));
    if (facts.length) tiles(facts, { x: LEFT, y: end + space, w: WIDTH, h: floor - end - space });
  };

  const drawCalendar = (top: number) => {
    const height = bottom - top;
    let width = 0;
    if (days.length) {
      const pitch = height / (weeks - .16);
      cells(LEFT, top, pitch, true);
      width = pitch * 7 + 12;
      for (let m = 0; m < 12; m++) write(MONTHS[m], LEFT + width + 14, top + (weekOf(m) + (m ? 1 : 0)) * pitch + 22, { color: palette.muted, align: "center" });
      width += 32 + pick(40, 36);
    } else if (months.length) {
      const step = (height + 14) / 12, thick = step - 14, track = pick(380, 240);
      for (let i = 0; i < 12; i++) {
        const value = months[i] ?? -1, y = top + i * step;
        write(MONTHS[i], LEFT + 14, y + thick / 2 + 11, { color: palette.muted, align: "center" });
        ctx.globalAlpha = value < 0 ? .5 : 1;
        block(LEFT + 44, y, track, thick, 16, palette.ramp[0]);
        ctx.globalAlpha = 1;
        if (value > 0) block(LEFT + 44, y, Math.max(16, track * value / peak * reveal), thick, 16, palette.ramp[value === peak ? 4 : 3]);
      }
      width = 44 + track + pick(40, 36);
    }
    const x = LEFT + width, wide = WIDTH - width, facts = data.facts.slice(0, 6), paired = !portrait && wide > 700;
    const rows = Math.ceil(facts.length / (paired ? 2 : 1));
    const least = rows ? rows * pick(146, paired ? 118 : 62) + GAP * (rows - 1) : 0, space = pick(44, 26);
    const end = sentence({ x, y: top, w: wide, h: Math.max(pick(380, 180), height - least - space) }, valueColor, .5, pick(76, 56));
    if (facts.length) tiles(facts, { x, y: end + space, w: wide, h: bottom - end - space }, paired ? 2 : 1);
  };

  const drawWork = (top: number) => {
    const work = data.chapters.find(chapter => chapter.bars?.length), rest = data.chapters.find(chapter => chapter.metrics?.length);
    const notes = [work?.note, rest?.note].filter((note): note is string => Boolean(note));
    const noteSize = pick(34, MIN), noteStep = noteSize * 1.24;
    const noteLines = notes.flatMap(note => wrap(note, noteSize, "body", WIDTH, 2));
    let floor = bottom;
    if (noteLines.length) {
      floor -= noteSize * CAP + (noteLines.length - 1) * noteStep + 6;
      noteLines.forEach((line, i) => write(line, LEFT, floor + noteSize * CAP + i * noteStep, { size: noteSize, color: palette.muted }));
      floor -= pick(32, 22);
    }
    const metrics = (rest?.metrics ?? []).slice(0, 2);
    if (metrics.length) {
      const height = pick(204, 174), labelSize = pick(36, MIN);
      const share = Math.min(.66, Math.max(.34, measure(metrics[0][0], 60, "display") / metrics.reduce((sum, [value]) => sum + measure(value, 60, "display"), 0)));
      const stacked = portrait || metrics.length < 2;
      floor -= stacked ? height * metrics.length + GAP * (metrics.length - 1) : height;
      metrics.forEach(([value, label], i) => {
        const inner = WIDTH - GAP;
        const box: Box = stacked
          ? { x: LEFT, y: floor + i * (height + GAP), w: WIDTH, h: height }
          : { x: LEFT + (i ? inner * share + GAP : 0), y: floor, w: inner * (i ? 1 - share : share), h: height };
        const max = box.w - 56, lines = wrap(label, labelSize, "body", max, 2), front = i ? palette.text : palette.onAccent;
        block(box.x, box.y, box.w, box.h, 28, i ? palette.tile : palette.accent);
        const labelTop = box.y + box.h - 28 - (lines.length - 1) * labelSize * 1.14;
        lines.forEach((line, n) => write(line, box.x + 28, labelTop + n * labelSize * 1.14, { size: labelSize, color: i ? palette.muted : front, max }));
        const room = labelTop - labelSize * CAP - 22 - box.y - 26, size = fit(value, Math.min(pick(120, 84), room / CAP), "display", max);
        write(value, box.x + 28, box.y + 26 + (room + size * CAP) / 2, { size, face: "display", color: front, max });
      });
      floor -= pick(28, 22);
      if (portrait && rest) {
        write(rest.title, LEFT, floor, { size: 64, face: "display" });
        floor -= 64 * CAP + 48;
      }
    }
    if (!work?.bars) return;
    const titleSize = fit(work.title, pick(104, 70), "display", WIDTH);
    write(work.title, LEFT, top + titleSize * CAP, { size: titleSize, face: "display" });
    const start = top + titleSize * CAP + pick(48, 26), space = pick(34, 16), count = work.bars.length;
    const row = (floor - start - space * (count - 1)) / count, number = Math.min(pick(62, 44), row * .5);
    const thick = row - number * CAP - pick(18, 12), max = Math.max(1, ...work.bars.map(([, value]) => value));
    work.bars.forEach(([name, value], i) => {
      const y = start + i * (row + space), base = y + number * CAP;
      write(name, LEFT, base, { size: pick(44, 34), max: 560 });
      write(integer.format(value), LEFT + WIDTH, base, { size: number, face: "display", align: "right", max: 360 });
      block(LEFT, y + row - thick, WIDTH, thick, 18, palette.ramp[0]);
      if (value > 0) block(LEFT, y + row - thick, Math.max(24, WIDTH * value / max * reveal), thick, 18, palette.ramp[3]);
    });
  };

  ctx.fillStyle = palette.ground;
  ctx.fillRect(0, 0, w, h);
  const top = identity();
  write("GitHub Wrapped by Kubesimplify", LEFT, h - LEFT, { size: pick(32, MIN), color: palette.muted, max: 520 });
  write(data.through ? `Through ${data.through} UTC` : "Full year", LEFT + WIDTH, h - LEFT, { size: pick(32, MIN), color: palette.muted, align: "right", max: 410 });
  [drawGrid, drawHeadline, drawCalendar, drawWork][index](top);
}

export function cardCanvas(data: StoryArt, format: CardFormat, index: number, options: CardOptions) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080; canvas.height = format === "portrait" ? 1920 : 1080;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Card export isn’t available in this browser.");
  drawCard(context, data, format, index, options);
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
