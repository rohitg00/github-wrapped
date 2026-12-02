// Run after npm run build against a Next server preloaded with github-fixture.cjs.
import assert from "node:assert/strict";
const origin = process.env.WRAPPED_TEST_ORIGIN ?? "http://127.0.0.1:4289";
const get = async (url, status = 200) => {
  const res = await fetch(origin + url);
  assert.equal(res.status, status, url);
  return res.json();
};
for (const year of [2025, 2026]) {
  const profile = await get(`/api/wrapped?username=fixture-user&year=${year}`);
  assert.equal(profile.year, year);
  assert.equal(profile.period.through.startsWith(String(year)), true);
  assert.deepEqual(profile.activity.calendar, [{ date: `${year}-01-01`, count: 3 }, { date: `${year}-01-02`, count: 9 }]);
  assert.equal(profile.activity.longestStreak, 2);
  assert.equal(profile.impact.mostContributedRepo.nameWithOwner, "fixture-user/year-in-code");
  assert.doesNotMatch(JSON.stringify(profile), /must-not-leak/);
  const project = await get(`/api/project?owner=fixture-user&name=year-in-code&year=${year}`);
  assert.equal(project.year, year);
  assert.equal(project.stats.stars.gainedInYear, 1);
  assert.equal(project.stats.forks.gainedInYear, 1);
  assert.equal(project.stats.commits.totalInYear, 1);
  assert.deepEqual(project.stats.commits.monthly, { [`${year}-01`]: 1 });
  assert.equal(project.stats.pullRequests.mergedInYear, year === 2025 ? 5 : 6);
  assert.equal(project.releases.assetDownloadsForYearReleases, year);
}
const denied = await get("/api/project?owner=fixture-user&name=private", 404);
assert.doesNotMatch(JSON.stringify(denied), /must-not-leak/);
await get("/api/wrapped?username=nonexistent", 404);
await get("/api/wrapped?username=invalid%2Fsegment", 400);
await get("/api/project?owner=fixture-user&name=year-in-code&year=2027", 400);
console.log("Production API: both editions, calendar boundaries, repo history, private filtering, missing and malformed inputs passed");
