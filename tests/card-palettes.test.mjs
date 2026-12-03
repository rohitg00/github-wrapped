import test from "node:test";
import assert from "node:assert/strict";
import {palettes} from "../src/lib/card-palettes.ts";

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
}
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + .05) / (dark + .05);
}

test("there are five palettes in a fixed order", () => {
  assert.deepEqual(palettes.map(p => p.name), ["Greens", "Paper", "Blue", "Coral", "Violet"]);
});

for (const palette of palettes) {
  test(`${palette.name} text is readable`, () => {
    for (const [front, back] of [["text", "ground"], ["text", "tile"], ["muted", "ground"], ["muted", "tile"], ["onAccent", "accent"]]) {
      const ratio = contrast(palette[front], palette[back]);
      assert.ok(ratio >= 4.5, `${front} on ${back} is ${ratio.toFixed(2)}`);
    }
  });

  test(`${palette.name} ramp has five distinct steps that show on the ground`, () => {
    assert.equal(new Set(palette.ramp).size, 5);
    assert.ok(palette.ramp.every(step => /^#[0-9a-f]{6}$/.test(step)));
    assert.ok(contrast(palette.ramp[0], palette.ground) >= 1.2);
    const steps = palette.ramp.map(step => contrast(step, palette.ground));
    assert.deepEqual(steps, [...steps].sort((a, b) => a - b));
  });
}
