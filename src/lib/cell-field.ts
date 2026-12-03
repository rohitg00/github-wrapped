export type Cell = {
  date: string;
  count: number;
  level: number;
  month: number;
  day: number;
  weekday: number;
  week: number;
  ahead: boolean;
};
export type Box = { width: number; height: number };
export type Ramp = readonly string[];
export type Target = {
  x: number;
  y: number;
  size: number;
  color: string;
  alpha: number;
  tall?: number;
  order?: number;
  group?: number;
};
export type Block = { group: number; x: number; y: number; width: number; height: number; cellWidth: number; cellHeight: number };
type Slot = { x: number; y: number; width: number; height: number };

const DAY = 86_400_000;
const FILL = .86;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const range = (length: number) => Array.from({ length: Math.max(0, length) }, (_, i) => i);
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const positive = (value: number) => Number.isFinite(value) && value > 0 ? value : 0;

export const levelOf = (value: number) => value > 10 ? 4 : value > 5 ? 3 : value > 2 ? 2 : value > 0 ? 1 : 0;

export function dayCells(year: number, calendar: { date: string; count: number }[]): Cell[] {
  const counts = new Map(calendar.map(day => [day.date, positive(day.count)]));
  const through = calendar.reduce((latest, day) => day.date > latest ? day.date : latest, "");
  const first = Date.UTC(year, 0, 1), lead = new Date(first).getUTCDay();
  return range(Math.round((Date.UTC(year + 1, 0, 1) - first) / DAY)).map(i => {
    const time = new Date(first + i * DAY), date = time.toISOString().slice(0, 10), count = counts.get(date) ?? 0;
    return {
      date, count, level: levelOf(count), month: time.getUTCMonth(), day: time.getUTCDate(),
      weekday: time.getUTCDay(), week: Math.floor((i + lead) / 7), ahead: date > through,
    };
  });
}

export function monthCells(year: number, commits: number[], total = 240): Cell[] {
  const values = range(12).map(month => positive(commits[month] ?? 0)), peak = Math.max(0, ...values);
  const shares = peak ? allocate(values, total) : range(12).map(() => total / 12);
  return shares.flatMap((share, month) => range(share).map(day => ({ month, day: day + 1 }))).map(({ month, day }, i) => ({
    date: `${year}-${String(month + 1).padStart(2, "0")}`, count: values[month],
    level: peak ? clamp(Math.ceil(values[month] / peak * 4), 0, 4) : 0,
    month, day, weekday: i % 7, week: Math.floor(i / 7), ahead: false,
  }));
}

export function allocate(values: number[], total: number): number[] {
  const weights = values.map(positive), whole = sum(weights), active = weights.filter(Boolean).length;
  if (!whole || total <= 0) return weights.map(() => 0);
  const exact = weights.map(weight => weight / whole * total);
  const result = exact.map(Math.floor);
  const byRemainder = range(weights.length).sort((a, b) => (exact[b] - result[b]) - (exact[a] - result[a]) || a - b);
  for (let i = 0, left = total - sum(result); left > 0; i++, left--) result[byRemainder[i % byRemainder.length]]++;
  if (active <= total) {
    weights.forEach((weight, i) => {
      if (!weight || result[i]) return;
      const donor = result.indexOf(Math.max(...result));
      result[donor]--;
      result[i]++;
    });
  }
  return result;
}

export function longestRun(cells: Cell[]): number[] {
  let best: number[] = [], run: number[] = [];
  cells.forEach((cell, i) => {
    run = cell.count > 0 ? [...run, i] : [];
    if (run.length > best.length) best = run;
  });
  return best;
}

function lattice(count: number, box: Box) {
  let best = { columns: 1, rows: Math.max(1, count), score: -1 };
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns), x = box.width / columns, y = box.height / rows;
    const score = Math.min(x, y) / Math.max(x, y, 1e-6) * (count / (columns * rows)) ** (count > 100 ? 14 : 2);
    if (score > best.score) best = { columns, rows, score };
  }
  const { columns, rows } = best;
  return { columns, rows, x: box.width / columns, y: box.height / rows };
}

function pack(count: number, box: Box, top = 0): Slot[] {
  if (count < 1) return [];
  const grid = lattice(count, box), alongRows = box.width < box.height;
  return range(count).map(i => {
    const column = alongRows ? i % grid.columns : Math.floor(i / grid.rows);
    const row = alongRows ? Math.floor(i / grid.columns) : i % grid.rows;
    return { x: (column + .5) * grid.x, y: top + (row + .5) * grid.y, width: grid.x, height: grid.y };
  });
}

const gutter = (pitch: number) => Math.min(pitch * (1 - FILL), 7);
const place = (slot: Slot, color: string, alpha = 1): Target => ({
  x: slot.x, y: slot.y, size: Math.max(0, slot.width - gutter(slot.width)), tall: Math.max(0, slot.height - gutter(slot.height)), color, alpha,
});
const tone = (cell: Cell, ramp: Ramp, least = 0) => ramp[Math.max(least, cell.level)];

export function band(cells: Cell[], box: Box, ramp: Ramp): Target[] {
  return pack(cells.length, box).map((slot, i) => ({
    ...place(slot, tone(cells[i], ramp), cells[i].ahead ? .5 : 1), order: slot.x / Math.max(1, box.width),
  }));
}

const segments: Record<string, string> = {
  0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg",
};

function glyph(digit: string, width: number, height: number, stroke: number): boolean[][] {
  const on = new Set(segments[digit] ?? ""), middle = Math.floor((height - stroke) / 2);
  const has = (name: string) => on.has(name);
  const lit = (x: number, y: number) =>
    (has("a") && y < stroke) || (has("d") && y >= height - stroke) || (has("g") && y >= middle && y < middle + stroke) ||
    (has("f") && x < stroke && y < middle + stroke) || (has("b") && x >= width - stroke && y < middle + stroke) ||
    (has("e") && x < stroke && y >= middle) || (has("c") && x >= width - stroke && y >= middle);
  const grid = range(height).map(y => range(width).map(x => lit(x, y)));
  const right = width - 1, bottom = height - 1, under = middle + stroke - 1;
  if (stroke < 2) return grid;
  if (has("a") && has("f")) grid[0][0] = false;
  if (has("a") && has("b")) grid[0][right] = false;
  if (has("d") && has("e")) grid[bottom][0] = false;
  if (has("d") && has("c")) grid[bottom][right] = false;
  if (has("g") && has("f") && !has("e")) grid[under][0] = false;
  if (has("g") && has("e") && !has("f")) grid[middle][0] = false;
  if (has("g") && has("b") && !has("c")) grid[under][right] = false;
  if (has("g") && has("c") && !has("b")) grid[middle][right] = false;
  return grid;
}

function lettering(text: string, count: number, box: Box) {
  let best: { lit: [number, number][]; columns: number; rows: number; score: number } | undefined;
  for (const lines of [1, 2]) {
    const each = Math.ceil(text.length / lines);
    for (let stroke = 1; stroke <= 4; stroke++) {
      const gap = Math.max(1, stroke - 1);
      for (let width = stroke * 2 + 1; width <= stroke * 3 + 2; width++) {
        for (let height = stroke * 3 + Math.max(2, stroke * 2 - 2); height <= Math.min(width * 2, stroke * 5 + 4); height++) {
          const columns = each * width + (each - 1) * gap, rows = lines * height + (lines - 1) * gap;
          const pitch = Math.min(box.width / columns, box.height / rows);
          const lit = Array.from(text).flatMap((digit, i) => glyph(digit, width, height, stroke).flatMap((row, y) =>
            row.flatMap((value, x): [number, number][] => value ? [[(i % each) * (width + gap) + x, Math.floor(i / each) * (height + gap) + y]] : [])));
          if (lit.length > count) continue;
          const coverage = columns * rows * pitch * pitch / Math.max(1, box.width * box.height);
          const score = coverage * Math.sqrt(lit.length / count) * (1 - Math.abs(height / width - 1.35) * .18);
          if (!best || score > best.score) best = { lit, columns, rows, score };
        }
      }
    }
  }
  return best;
}

export function digits(cells: Cell[], box: Box, ramp: Ramp, text: string): Target[] {
  const strip = clamp(box.height * .05, 8, 22), upper = { width: box.width, height: Math.max(1, box.height - strip * 2) };
  const active = cells.filter(cell => cell.count > 0).length;
  const art = lettering(text, Math.max(active, Math.floor(cells.length * .6)), upper);
  if (!art) return band(cells, box, ramp);
  const pitch = Math.min(upper.width / art.columns, upper.height / art.rows);
  const x = Math.min(upper.width / art.columns, pitch * 1.25), y = Math.min(upper.height / art.rows, pitch * 1.25);
  const left = (upper.width - art.columns * x) / 2, top = (upper.height - art.rows * y) / 2;
  const chosen = new Set(range(cells.length)
    .sort((a, b) => cells[b].count - cells[a].count || a - b).slice(0, art.lit.length));
  const spots = [...art.lit].sort(([ax, ay], [bx, by]) => ax - bx || ay - by);
  const rest = pack(cells.length - spots.length, { width: art.columns * x, height: strip }, top + art.rows * y + strip * .7);
  let written = 0, waiting = 0;
  return cells.map((cell, i) => {
    if (!chosen.has(i)) {
      const slot = rest[waiting++];
      return { ...place({ ...slot, x: slot.x + left }, tone(cell, ramp), cell.ahead ? .5 : 1), order: slot.x / Math.max(1, box.width) };
    }
    const [column, row] = spots[written++];
    return {
      ...place({ x: left + (column + .5) * x, y: top + (row + .5) * y, width: x, height: y }, ramp[cell.level ? Math.max(2, cell.level) : 1]),
      order: (column + row * .3) / (art.columns + art.rows * .3),
    };
  });
}

function monthGrid(box: Box) {
  const label = 20;
  const options = [2, 3, 4, 6].map(columns => {
    const rows = 12 / columns, gap = 14;
    const pitch = Math.min((box.width - (columns - 1) * gap) / (columns * 7), (box.height - rows * label - (rows - 1) * 6) / (rows * 6));
    const tall = Math.max(1, Math.min(pitch * 1.35, (box.height - rows * label - (rows - 1) * 10) / (rows * 6)));
    return { columns, rows, pitch: Math.max(1, pitch), tall: Math.max(tall, pitch) };
  });
  const best = options.reduce((a, b) => b.pitch > a.pitch ? b : a);
  const x = (box.width - best.pitch * 7) / Math.max(1, best.columns - 1);
  const y = (box.height - label - best.tall * 6) / Math.max(1, best.rows - 1);
  return { ...best, label, x, y };
}
const isStrip = (box: Box) => box.width / Math.max(1, box.height) > 4;

export function calendarMonths(cells: Cell[], box: Box): { month: number; x: number; y: number }[] {
  if (isStrip(box) || !cells.length) return [];
  const grid = monthGrid(box);
  return range(12).map(month => ({ month, x: (month % grid.columns) * grid.x, y: Math.floor(month / grid.columns) * grid.y }));
}

export function calendar(cells: Cell[], box: Box, ramp: Ramp, month?: number): Target[] {
  const weeks = Math.max(1, ...cells.map(cell => cell.week + 1));
  const strip = isStrip(box), grid = monthGrid(box);
  const pitch = strip ? Math.min(box.width / weeks, box.height / 7) : grid.pitch;
  const left = (box.width - pitch * weeks) / 2, top = (box.height - pitch * 7) / 2;
  return cells.map(cell => {
    const firstWeekday = (cell.weekday - (cell.day - 1) % 7 + 7) % 7;
    const x = strip ? left + (cell.week + .5) * pitch : (cell.month % grid.columns) * grid.x + (cell.weekday + .5) * pitch;
    const y = strip ? top + (cell.weekday + .5) * pitch
      : Math.floor(cell.month / grid.columns) * grid.y + grid.label + (Math.floor((firstWeekday + cell.day - 1) / 7) + .5) * grid.tall;
    const dim = month !== undefined && month !== cell.month;
    return { x, y, size: pitch * FILL, tall: (strip ? pitch : grid.tall) * FILL, color: tone(cell, ramp), alpha: dim ? .22 : cell.ahead ? .5 : 1, order: (cell.month * 31 + cell.day) / 372 };
  });
}

type Plot = { column: number; row: number };
function quarter(slots: Plot[], groups: { group: number; amount: number }[], x: number, y: number, out: Map<number, Plot[]>) {
  if (groups.length < 2) {
    if (groups.length) out.set(groups[0].group, slots);
    return;
  }
  const total = sum(groups.map(item => item.amount));
  let cut = 1, held = groups[0].amount;
  while (cut < groups.length - 1 && Math.abs(held + groups[cut].amount - total / 2) < Math.abs(held - total / 2)) held += groups[cut++].amount;
  const spread = (key: keyof Plot) => slots.length ? Math.max(...slots.map(slot => slot[key])) - Math.min(...slots.map(slot => slot[key])) + 1 : 0;
  const wide = spread("column") * x >= spread("row") * y;
  const sorted = [...slots].sort((a, b) => wide ? a.column - b.column || a.row - b.row : a.row - b.row || a.column - b.column);
  quarter(sorted.slice(0, held), groups.slice(0, cut), x, y, out);
  quarter(sorted.slice(held), groups.slice(cut), x, y, out);
}

function territory(count: number, box: Box, values: number[]) {
  const grid = lattice(count, box), shares = allocate(values, count);
  const slots = range(count).map(i => ({ column: i % grid.columns, row: Math.floor(i / grid.columns) }));
  const groups = shares.map((amount, group) => ({ group, amount })).filter(item => item.amount > 0)
    .sort((a, b) => b.amount - a.amount || a.group - b.group);
  const plots = new Map<number, Plot[]>();
  quarter(slots, groups, grid.x, grid.y, plots);
  const frames = new Map(Array.from(plots, ([group, list]) => {
    const columns = list.map(slot => slot.column), rows = list.map(slot => slot.row);
    const x0 = Math.min(...columns) * grid.x, x1 = (Math.max(...columns) + 1) * grid.x;
    const y0 = Math.min(...rows) * grid.y, y1 = (Math.max(...rows) + 1) * grid.y;
    const gap = groups.length > 1 ? 6 : 0;
    const squeeze = (from: number, to: number, edge: number) => {
      const near = from > .5 ? Math.min(gap / 2, (to - from) * .07) : 0, far = to < edge - .5 ? Math.min(gap / 2, (to - from) * .07) : 0;
      return { from, to: from + near, scale: (to - from - near - far) / (to - from) };
    };
    return [group, { x: squeeze(x0, x1, box.width), y: squeeze(y0, y1, box.height) }] as const;
  }));
  const shift = (group: number, x: number, y: number) => {
    const frame = frames.get(group);
    return frame ? { x: frame.x.to + (x - frame.x.from) * frame.x.scale, y: frame.y.to + (y - frame.y.from) * frame.y.scale } : { x, y };
  };
  return { grid, plots, shift };
}

const areaFor = (cells: Cell[], box: Box, units: number) => {
  const used = clamp(Math.round(units), 0, cells.length);
  const spare = cells.length - used, strip = spare ? Math.min(40, box.height * .14) : 0;
  return { used, strip, main: { width: box.width, height: box.height - (strip ? strip + 10 : 0) } };
};

export function shareBlocks(cells: Cell[], box: Box, values: number[], units = cells.length): Block[] {
  const { used, main } = areaFor(cells, box, units);
  if (!used || !values.some(positive)) return [];
  const { grid, plots, shift } = territory(used, main, values);
  return Array.from(plots, ([group, list]) => {
    const held = new Set(list.map(slot => slot.row * grid.columns + slot.column));
    let best = { column: 0, row: 0, columns: 0, rows: 0 };
    for (const { column, row } of list) {
      let limit = grid.columns - column;
      for (let rows = 1; row + rows <= grid.rows && limit > 0; rows++) {
        let columns = 0;
        while (columns < limit && held.has((row + rows - 1) * grid.columns + column + columns)) columns++;
        limit = columns;
        if (columns * rows > best.columns * best.rows) best = { column, row, columns, rows };
      }
    }
    const from = shift(group, best.column * grid.x, best.row * grid.y);
    const to = shift(group, (best.column + best.columns) * grid.x, (best.row + best.rows) * grid.y);
    return {
      group, x: from.x, y: from.y, width: to.x - from.x, height: to.y - from.y,
      cellWidth: (to.x - from.x) / best.columns, cellHeight: (to.y - from.y) / best.rows,
    };
  });
}

export function share(cells: Cell[], box: Box, ramp: Ramp, values: number[], colors: string[], units = cells.length): Target[] {
  const { used, strip, main } = areaFor(cells, box, units);
  if (!used || !values.some(positive)) return band(cells, box, ramp);
  const { grid, plots, shift } = territory(used, main, values);
  const dust = pack(cells.length - used, { width: box.width, height: strip }, box.height - strip);
  const active = Array.from(plots, ([group, list]) => list.map(slot => ({ group, slot }))).flat();
  return cells.map((_, i) => {
    if (i >= used) return place(dust[i - used], ramp[0], .7);
    const { group, slot } = active[i], centre = shift(group, (slot.column + .5) * grid.x, (slot.row + .5) * grid.y);
    return { ...place({ ...centre, width: grid.x, height: grid.y }, colors[group] ?? ramp[3]), group, order: centre.y / Math.max(1, box.height) };
  });
}

function snake(count: number, box: Box): Slot[] {
  let best = { across: 1, flipped: false, columns: 1, rows: 1, pitch: 0 };
  const at = (i: number, across: number) => {
    const turn = Math.floor(i / (across + 1)), step = i % (across + 1), back = turn % 2 === 1;
    const column = Math.min(step, across - 1);
    return { column: back ? across - 1 - column : column, row: turn * 2 + (step === across ? 1 : 0) };
  };
  for (let across = 1; across <= count; across++) {
    const rows = at(count - 1, across).row + 1;
    for (const flipped of [false, true]) {
      const [columns, lines] = flipped ? [rows, across] : [across, rows];
      const pitch = Math.min(box.width / columns, box.height / lines);
      if (pitch > best.pitch + 1e-6) best = { across, flipped, columns, rows: lines, pitch };
    }
  }
  const { across, flipped, columns, rows, pitch } = best;
  const left = (box.width - columns * pitch) / 2, top = (box.height - rows * pitch) / 2;
  return range(count).map(i => {
    const spot = at(i, across), [column, row] = flipped ? [spot.row, spot.column] : [spot.column, spot.row];
    return { x: left + (column + .5) * pitch, y: top + (row + .5) * pitch, width: pitch, height: pitch };
  });
}

export function run(cells: Cell[], box: Box, ramp: Ramp, picked: number[], gradient = false): Target[] {
  if (!picked.length) return calendar(cells, box, ramp);
  const weeks = Math.max(1, ...cells.map(cell => cell.week + 1));
  const pitch = picked.length < cells.length ? Math.min(box.width / weeks, box.height * .2 / 7) : 0;
  const floor = box.height - pitch * 7;
  const path = snake(picked.length, { width: box.width, height: floor - (pitch ? 14 : 0) });
  const position = new Map(picked.map((cell, i) => [cell, i]));
  return cells.map((cell, i) => {
    const step = position.get(i);
    if (step === undefined) {
      return {
        x: (box.width - weeks * pitch) / 2 + (cell.week + .5) * pitch, y: floor + (cell.weekday + .5) * pitch,
        size: pitch * .8, color: tone(cell, ramp), alpha: cell.ahead ? .35 : .6, order: cell.week / weeks,
      };
    }
    return { ...place(path[step], ramp[gradient ? 2 + Math.round(step / Math.max(1, picked.length - 1) * 2) : Math.max(2, cell.level)]), group: step, order: step / picked.length };
  });
}

export function stackColumns(box: Box, totals: number[]): Block[] {
  const peak = Math.max(1, ...totals.map(positive)), gap = box.width / totals.length * .14;
  const width = (box.width - gap * (totals.length - 1)) / totals.length, top = 24, floor = box.height - 24;
  return totals.map((value, group) => {
    const height = Math.max(5, (floor - top) * positive(value) / peak);
    return { group, x: group * (width + gap), y: floor - height, width, height, cellWidth: width, cellHeight: height };
  });
}

export function stacks(cells: Cell[], box: Box, ramp: Ramp, by: "weekday" | "month", totals: number[], peak = -1): Target[] {
  const columns = stackColumns(box, totals), members = totals.map(() => [] as number[]);
  cells.forEach((cell, i) => members[clamp(cell[by], 0, totals.length - 1)].push(i));
  const most = Math.max(1, ...members.map(list => list.length));
  const full = box.height - 48, width = columns[0]?.width ?? 1;
  const across = range(8).map(i => i + 1).reduce((best, value) => {
    const skew = (count: number) => Math.abs(Math.log(width / count / (full / Math.ceil(most / count))));
    return skew(value) < skew(best) ? value : best;
  }, 1);
  const result: Target[] = new Array(cells.length);
  members.forEach((list, group) => {
    const column = columns[group], rows = Math.max(1, Math.ceil(list.length / across)), x = column.width / across, y = column.height / rows;
    [...list].sort((a, b) => cells[b].count - cells[a].count || a - b).forEach((cell, i) => {
      const row = Math.floor(i / across);
      result[cell] = {
        ...place({ x: column.x + (i % across + .5) * x, y: column.y + column.height - (row + .5) * y, width: x, height: y },
          ramp[peak < 0 || peak === group ? cells[cell].level : Math.min(3, Math.max(cells[cell].level - 1, Math.min(1, cells[cell].level)))]),
        group, order: row / rows * .7 + group / totals.length * .3,
      };
    });
  });
  return result;
}

export function star(cells: Cell[], box: Box, ramp: Ramp): Target[] {
  if (!cells.length) return [];
  const radius = Math.min(box.width / 1.903, box.height / 1.81), inner = radius * .5;
  const centreX = box.width / 2, centreY = (box.height - radius * 1.81) / 2 + radius;
  const edge = (x: number, y: number) => {
    const turn = Math.PI * 2 / 5, raw = Math.atan2(x, -y), angle = Math.abs(((raw % turn) + turn * 1.5) % turn - turn / 2);
    const half = turn / 2;
    return radius * inner * Math.sin(half) / (radius * Math.sin(angle) + inner * Math.sin(half - angle));
  };
  const points = (pitch: number) => {
    const reach = Math.ceil(radius / pitch) + 1, list: { x: number; y: number; depth: number; far: number }[] = [];
    for (let row = -reach; row <= reach; row++) {
      for (let column = -reach; column <= reach; column++) {
        const x = column * pitch, y = row * pitch, far = Math.hypot(x, y), depth = far / edge(x, y);
        const inside = Math.abs(x) + pitch / 2 <= box.width / 2 && centreY + y - pitch / 2 >= 0 && centreY + y + pitch / 2 <= box.height;
        if (inside && depth <= 1) list.push({ x, y, depth, far });
      }
    }
    return list;
  };
  let pitch = radius, slots = points(pitch);
  while (slots.length < cells.length && pitch > .2) { pitch *= .985; slots = points(pitch); }
  const kept = slots.sort((a, b) => a.depth - b.depth || a.far - b.far || a.x - b.x || a.y - b.y).slice(0, cells.length)
    .sort((a, b) => a.far - b.far || a.x - b.x || a.y - b.y);
  const result: Target[] = new Array(cells.length);
  range(cells.length).sort((a, b) => cells[b].count - cells[a].count || a - b).forEach((cell, i) => {
    const slot = kept[i] ?? { x: 0, y: 0, far: 0 };
    result[cell] = { x: centreX + slot.x, y: centreY + slot.y, size: pitch * FILL, color: tone(cells[cell], ramp, 2), alpha: 1, order: slot.far / radius };
  });
  return result;
}

export function register(cells: Cell[], box: Box, ramp: Ramp): Target[] {
  const x = box.width / 31, y = box.height / 12;
  return cells.map(cell => ({
    ...place({ x: (Math.min(cell.day, 31) - .5) * x, y: (cell.month + .5) * y, width: x, height: y }, tone(cell, ramp), cell.ahead ? .5 : 1),
    order: cell.month / 12 * .6 + cell.day / 31 * .4,
  }));
}

function treemap(items: { index: number; weight: number }[], x: number, y: number, box: Box): (Slot & { index: number })[] {
  if (!items.length) return [];
  if (items.length === 1) return [{ index: items[0].index, x: x + box.width / 2, y: y + box.height / 2, ...box }];
  const total = sum(items.map(item => item.weight));
  let cut = 1, held = items[0].weight;
  while (cut < items.length - 1 && Math.abs(held + items[cut].weight - total / 2) < Math.abs(held - total / 2)) held += items[cut++].weight;
  const part = held / total, wide = box.width >= box.height;
  const first = wide ? { width: box.width * part, height: box.height } : { width: box.width, height: box.height * part };
  const second = wide ? { width: box.width - first.width, height: box.height } : { width: box.width, height: box.height - first.height };
  return [...treemap(items.slice(0, cut), x, y, first), ...treemap(items.slice(cut), x + (wide ? first.width : 0), y + (wide ? 0 : first.height), second)];
}

function bricks(count: number, box: Box, top: number): Slot[] {
  const rows = range(count).map(i => i + 1).reduce((best, value) => {
    const skew = (lines: number) => Math.abs(Math.log(box.width / (count / lines) / (box.height / lines)));
    return skew(value) < skew(best) ? value : best;
  }, 1);
  const height = box.height / rows;
  return range(rows).flatMap(row => {
    const from = Math.round(row * count / rows), across = Math.round((row + 1) * count / rows) - from, width = box.width / across;
    return range(across).map(i => ({ x: (i + .5) * width, y: top + (row + .5) * height, width, height }));
  });
}

export function people(cells: Cell[], box: Box, ramp: Ramp, weights: number[], others: number): Target[] {
  const large = Math.min(weights.length, cells.length), small = clamp(others, 0, Math.min(90, cells.length - large));
  const rest = cells.length - large - small;
  if (!large && !small) return band(cells, box, ramp);
  const strip = rest ? Math.min(52, box.height * .14) : 0, upper = box.height - (strip ? strip + 12 : 0);
  const crowd = !small ? 0 : large ? upper * .2 : upper;
  const top = treemap(weights.slice(0, large).map((weight, index) => ({ index, weight: Math.max(1, positive(weight)) }))
    .sort((a, b) => b.weight - a.weight || a.index - b.index), 0, 0, { width: box.width, height: upper - (crowd ? crowd + (large ? 8 : 0) : 0) });
  const middle = !small ? [] : bricks(small, { width: box.width, height: crowd }, upper - crowd);
  const dust = pack(rest, { width: box.width, height: strip }, box.height - strip);
  const bySlot = new Map(top.map(slot => [slot.index, slot]));
  return cells.map((cell, i) => {
    const slot = bySlot.get(i);
    if (slot) return { ...place(slot, ramp[i ? 3 : 4]), group: i, order: i / Math.max(1, large + small) };
    if (i < large + small) return { ...place(middle[i - large], ramp[large ? 2 : 2 + (i * 7) % 3]), group: i, order: i / (large + small) };
    return { ...place(dust[i - large - small], tone(cell, ramp), .55), order: (i - large - small) / Math.max(1, rest) };
  });
}

export const spread = (count: number, total: number) => range(Math.min(count, total)).map(i => Math.floor((i + .5) * total / Math.min(count, total)));
