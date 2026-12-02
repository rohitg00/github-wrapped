import test from "node:test";
import assert from "node:assert/strict";
import { reelMusic } from "../src/lib/reel-music.ts";
import { reelTagline } from "../src/lib/share-metrics.ts";

test("soundtrack is exactly 16 seconds, deterministic, audible, and fades to silence", () => {
  const rate = 8000;
  const pcm = reelMusic(rate, 16);
  assert.equal(pcm.length, rate * 16);
  assert.deepEqual(pcm, reelMusic(rate, 16));
  assert.equal(Math.abs(pcm[0]), 0);
  const max = pcm.reduce((peak, v) => Math.max(peak, Math.abs(v)), 0);
  assert.ok(max > .1 && max < .95);
  assert.ok(Math.abs(pcm.at(-1)) < .001);
});

test("taglines are stable and a quiet year never gets the review or release joke", () => {
  const review = ["A year in review","12 PR reviews"];
  assert.equal(reelTagline("saiyam1814", 2026, review), reelTagline("SAIYAM1814", 2026, review));
  assert.notEqual(reelTagline("saiyam1814", 2026, review), reelTagline("saiyam1814", 2026, ["A quiet year on GitHub","No activity"]));
});
