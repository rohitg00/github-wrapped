import type { Palette } from "@/lib/card-palettes";
import { band, calendar, calendarMonths, digits, people, register, run, share, shareBlocks, stackColumns, stacks, star, type Block, type Cell } from "@/lib/cell-field";
import { contrast } from "@/lib/share-art";
import { cornerOf, type Mark, type SceneSpec } from "./CellField";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const number = new Intl.NumberFormat("en"), compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const DARK = "#07130b", LIGHT = "#ffffff";

const inkOn = (ground: string) => contrast(DARK, ground) >= contrast(LIGHT, ground) ? DARK : LIGHT;
const width = (text: string, size: number) => text.length * size * .72;
const amount = (value: number, noun: string) => `${number.format(value)} ${noun}${value === 1 ? "" : "s"}`;

export function cellLabel(cell: Cell) {
  if (cell.date.length < 8) return `${months[cell.month]}: ${amount(cell.count, "commit")}`;
  const day = `${weekdays[cell.weekday]} ${months[cell.month]} ${cell.day}`;
  return cell.ahead ? `${day}: no data yet` : `${day}: ${amount(cell.count, "contribution")}`;
}

export const bandScene: SceneSpec = { arrange: (cells, box, { ramp }) => band(cells, box, ramp), label: cellLabel };
export const digitsScene = (text: string): SceneSpec => ({ arrange: (cells, box, { ramp }) => digits(cells, box, ramp, text), label: cellLabel });
export const starScene: SceneSpec = { arrange: (cells, box, { ramp }) => star(cells, box, ramp), label: cellLabel };

export function calendarScene(active: string[], chosen: string | undefined, choose: (month: string) => void, name: (month: string) => string): SceneSpec {
  const dimmed = chosen ? Number(chosen.slice(5)) - 1 : undefined;
  return {
    arrange: (cells, box, { ramp }) => calendar(cells, box, ramp, dimmed),
    marks: (cells, box) => {
      const spots = calendarMonths(cells, box), next = (month: number, key: "x" | "y") => spots.find(spot => spot[key] > spots[month][key])?.[key];
      return spots.map(({ month, x, y }) => {
        const value = active.find(item => Number(item.slice(5)) === month + 1);
        const width = Math.min((next(0, "x") ?? box.width) - 8, box.width - x), height = (next(0, "y") ?? box.height) - 4;
        return { x, y, text: months[month], width, height: Math.min(height, box.height - y), press: value ? { label: name(value), pressed: value === chosen, onPress: () => choose(value) } : undefined };
      });
    },
    label: cellLabel,
  };
}

export const registerScene: SceneSpec = {
  arrange: (cells, box, { ramp }) => register(cells, { width: box.width - 36, height: box.height }, ramp).map(target => ({ ...target, x: target.x + 36 })),
  marks: (_, box) => months.map((text, i) => ({ x: 0, y: (i + .5) * box.height / 12 - 8, text })),
  label: cellLabel,
};

export type Part = { name: string; value: number; text: string; color?: string };
const shades = ({ ramp }: Palette) => [ramp[4], ramp[3], ramp[2], ramp[1]];
export const partColor = (part: Part, index: number, palette: Palette) =>
  part.color && /^#[0-9a-f]{6}$/i.test(part.color) ? part.color.toLowerCase() : shades(palette)[index % 4];

export function shareScene(parts: Part[], units?: number): SceneSpec {
  const values = parts.map(part => part.value);
  const plate = (block: Block, palette: Palette): Mark[] => {
    const part = parts[block.group], background = partColor(part, block.group, palette);
    const size = Math.min(44, Math.max(20, Math.sqrt(block.width * block.height) / 7.5)), color = inkOn(background);
    const fitted = (wide: number, high: number) => {
      const snap = (need: number, cell: number, limit: number) => Math.min(limit, Math.ceil(need / cell) * cell);
      const gapX = Math.min(block.cellWidth * .14, 7), gapY = Math.min(block.cellHeight * .14, 7);
      return {
        x: block.x + gapX / 2, y: block.y + gapY / 2, width: snap(wide, block.cellWidth, block.width) - gapX, height: snap(high, block.cellHeight, block.height) - gapY,
        corner: cornerOf(block.cellWidth, block.cellHeight), background, color,
      };
    };
    const wide = Math.max(width(part.text, size), part.name.length * 7.6) + 20, high = size * 1.05 + 34;
    if (block.cellWidth > 60 && wide > block.cellWidth) return [{ x: block.x + 12, y: block.y + 14, text: part.text, size, color, strong: true }];
    if (wide <= block.width && high <= block.height) return [{ ...fitted(wide, high), text: part.text, sub: part.name, size, strong: true }];
    const line = `${part.name} ${part.text}`, single = line.length * 8 + 18;
    if (single <= block.width && block.height >= 26) return [{ ...fitted(single, 26), text: line, size: 14 }];
    return [];
  };
  return {
    arrange: (cells, box, palette) => share(cells, box, palette.ramp, values, parts.map((part, i) => partColor(part, i, palette)), units),
    marks: (cells, box, palette) => shareBlocks(cells, box, values, units).flatMap(block => plate(block, palette)),
    label: (_, target) => target.group === undefined ? undefined : `${parts[target.group].name}: ${parts[target.group].text}`,
  };
}

export function stackScene(by: "weekday" | "month", totals: number[]): SceneSpec {
  const most = Math.max(...totals), peak = most > 0 ? totals.indexOf(most) : -1, names = by === "weekday" ? weekdays : months;
  return {
    arrange: (cells, box, { ramp }) => stacks(cells, box, ramp, by, totals, peak),
    marks: (_, box) => stackColumns(box, totals).flatMap((column, i): Mark[] => {
      const x = column.x + column.width / 2, small = column.width < 34, strong = i === peak;
      return [
        { x, y: column.y - 22, text: (small ? compact : number).format(totals[i]), anchor: "middle", size: small ? 12 : 15, strong },
        { x, y: box.height - 19, text: names[i], anchor: "middle", size: small ? 12 : 14, strong },
      ];
    }),
    label: cellLabel,
  };
}

export function pathScene(pick: (cells: Cell[]) => number[], describe: (cell: Cell, step: number) => { text: string; sub: string; label?: string }, gradient = false): SceneSpec {
  return {
    arrange: (cells, box, { ramp }) => {
      const picked = pick(cells);
      return picked.length ? run(cells, box, ramp, picked, gradient) : band(cells, box, ramp);
    },
    marks: (cells, box, { ramp }) => {
      const picked = pick(cells);
      if (!picked.length) return [];
      const targets = run(cells, box, ramp, picked, gradient);
      return picked.flatMap((cell, step): Mark[] => {
        const target = targets[cell], note = describe(cells[cell], step);
        if (!note.text || target.size < 50) return [];
        const size = Math.min(54, target.size * .34, (target.size - 14) / Math.max(1, note.text.length * .74));
        const sub = note.sub.length * 7.4 <= target.size - 14 ? note.sub : undefined;
        return [{ x: target.x, y: target.y, text: note.text, sub, size, anchor: "middle", strong: true, color: inkOn(target.color), width: target.size }];
      });
    },
    label: (cell, target) => (target.group === undefined ? undefined : describe(cell, target.group).label) ?? cellLabel(cell),
  };
}

export function peopleScene(top: { login: string; avatarUrl: string; contributions: number }[], others: number): SceneSpec {
  const weights = top.map(person => person.contributions);
  return {
    arrange: (cells, box, { ramp }) => people(cells, box, ramp, weights, others),
    marks: (cells, box, { ramp }) => people(cells, box, ramp, weights, others).slice(0, top.length).flatMap((target, i): Mark[] => {
      const tall = target.tall ?? target.size, person = top[i], left = target.x - target.size / 2 + 8, upper = target.y - tall / 2 + 8;
      if (target.size < 44 || tall < 44) return [];
      const room = target.size - 16, named = tall >= 76 && person.login.length * 8.6 <= room;
      return [{ x: left, y: upper, text: named ? person.login : "", sub: named && tall >= 96 ? amount(person.contributions, "commit") : undefined, image: person.avatarUrl, size: 15, color: inkOn(target.color), width: room }];
    }),
    label: (cell, target) => {
      if (target.group === undefined) return cellLabel(cell);
      const person = top[target.group];
      return person ? `${person.login}: ${amount(person.contributions, "commit")}` : "One contributor";
    },
  };
}
