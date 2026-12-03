import test from "node:test";
import assert from "node:assert/strict";
import { allocate, band, calendar, dayCells, digits, longestRun, monthCells, people, register, run, share, shareBlocks, spread, stacks, star } from "../src/lib/cell-field.ts";

const ramp = ["#111111", "#333333", "#555555", "#888888", "#cccccc"];
const boxes = [{ width: 340, height: 420 }, { width: 1100, height: 420 }, { width: 720, height: 560 }, { width: 340, height: 48 }];
const pad = value => String(value).padStart(2, "0");
const year = (number, count) => dayCells(number, Array.from({ length: 337 }, (_, i) => {
  const date = new Date(Date.UTC(number, 0, i + 1));
  return { date: `${number}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`, count: count(i) };
}));
const busy = year(2026, i => i % 6 ? (i * 7) % 23 : 0);
const quiet = year(2026, () => 0);
const repo = monthCells(2026, [25, 32, 41, 23, 20, 38, 44, 62, 54, 61, 71, 14]);
const layouts = {
  digits: (cells, box) => digits(cells, box, ramp, "2026"),
  calendar: (cells, box) => calendar(cells, box, ramp),
  month: (cells, box) => calendar(cells, box, ramp, 4),
  share: (cells, box) => share(cells, box, ramp, [2584, 508, 626, 195], ramp),
  fewUnits: (cells, box) => share(cells, box, ramp, [8, 1, 2, 1], ramp, 12),
  emptyShare: (cells, box) => share(cells, box, ramp, [0, 0], ramp),
  run: (cells, box) => run(cells, box, ramp, longestRun(cells)),
  releases: (cells, box) => run(cells, box, ramp, spread(40, cells.length)),
  everyDay: (cells, box) => run(cells, box, ramp, cells.map((_, i) => i)),
  weekdays: (cells, box) => stacks(cells, box, ramp, "weekday", [653, 644, 527, 439, 573, 583, 0], 0),
  months: (cells, box) => stacks(cells, box, ramp, "month", Array(12).fill(0)),
  star: (cells, box) => star(cells, box, ramp),
  register: (cells, box) => register(cells, box, ramp),
  people: (cells, box) => people(cells, box, ramp, [40, 12, 3, 1], 17),
  crowd: (cells, box) => people(cells, box, ramp, [], 21),
  band: (cells, box) => band(cells, box, ramp),
};

for (const [name, layout] of Object.entries(layouts)) {
  test(`${name} gives every cell a place inside the box`, () => {
    for (const cells of [busy, quiet, repo, busy.slice(0, 1), []]) {
      for (const box of boxes) {
        const targets = layout(cells, box);
        assert.equal(targets.length, cells.length);
        for (const target of targets) {
          const halfWidth = target.size / 2, halfHeight = (target.tall ?? target.size) / 2;
          assert.ok([target.x, target.y, target.size, target.alpha].every(Number.isFinite), `${name} ${JSON.stringify(target)}`);
          assert.ok(target.x - halfWidth >= -.01 && target.x + halfWidth <= box.width + .01, `${name} x ${JSON.stringify(target)}`);
          assert.ok(target.y - halfHeight >= -.01 && target.y + halfHeight <= box.height + .01, `${name} y ${JSON.stringify(target)}`);
          assert.match(target.color, /^#[0-9a-f]{6}$/);
        }
        assert.deepEqual(layout(cells, box), targets);
      }
    }
  });
}

test("share totals are exact and small groups keep a cell", () => {
  assert.deepEqual(allocate([1, 1, 1], 10), [4, 3, 3]);
  assert.equal(allocate([2584, 508, 626, 195], 365).reduce((a, b) => a + b), 365);
  assert.ok(allocate([100000, 1, 0, 1], 365).every((value, i) => i === 2 ? value === 0 : value >= 1));
  assert.deepEqual(allocate([0, 0], 365), [0, 0]);
  assert.deepEqual(allocate([8, 1, 2, 1], 12), [8, 1, 2, 1]);
  const values = [42.1, 28.1, 16, 8.1, 5.7], expected = allocate(values, busy.length);
  const groups = values.map(() => 0);
  for (const target of share(busy, boxes[0], ramp, values, ramp)) groups[target.group]++;
  assert.deepEqual(groups, expected);
  for (const block of shareBlocks(busy, boxes[0], values)) assert.ok(block.width > 0 && block.height > 0);
});

test("cells are real days, and repository cells follow the commits", () => {
  assert.equal(busy.length, 365);
  assert.equal(dayCells(2024, []).length, 366);
  assert.equal(busy.filter(cell => !cell.ahead).length, 337);
  assert.equal(repo.length, 240);
  assert.equal(monthCells(2026, []).length, 240);
  const november = repo.filter(cell => cell.month === 10).length, may = repo.filter(cell => cell.month === 4).length;
  assert.ok(november > may * 3);
  assert.deepEqual(longestRun(quiet), []);
  assert.equal(longestRun(busy).length, 5);
});

test("targets do not overlap in the solid arrangements", () => {
  for (const name of ["digits", "calendar", "share", "run", "star", "register"]) {
    const list = layouts[name](busy, boxes[0]);
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
      const x = Math.abs(list[a].x - list[b].x) - (list[a].size + list[b].size) / 2;
      const y = Math.abs(list[a].y - list[b].y) - ((list[a].tall ?? list[a].size) + (list[b].tall ?? list[b].size)) / 2;
      assert.ok(Math.max(x, y) >= -.5, `${name} ${a} ${b}`);
    }
  }
});
