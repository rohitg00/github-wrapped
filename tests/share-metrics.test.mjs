import test from "node:test";
import assert from "node:assert/strict";
import {developerHook, developerRhythm, peakMonth, repositoryHook, rhythmLine} from "../src/lib/share-metrics.ts";

test("equal totals can tell different stories", () => {
  assert.notDeepEqual(developerHook({commits:10,reviews:0,pullRequests:0,issues:0},10),developerHook({commits:0,reviews:10,pullRequests:0,issues:0},10));
  assert.match(developerHook({commits:0,reviews:0,pullRequests:0,issues:0},0)[0],/quiet/);
  assert.match(developerHook({commits:0,reviews:0,pullRequests:0,issues:0},10)[1],/calendar/);
  assert.notDeepEqual(repositoryHook(3,7,false),repositoryHook(0,7,false));
});

test("rhythm uses calendar totals, handles quiet months, ties and incomplete history", () => {
  const data = developerRhythm([{date:"2026-03-28",count:2},{date:"2026-03-29",count:3},{date:"2026-04-01",count:5},{date:"2026-04-02",count:0}]);
  assert.equal(data.active,3);
  assert.deepEqual(data.peak,{name:"March", count:5, tied:true});
  assert.equal(peakMonth({"2026-02":0,"2026-99":99,"2026-04":-1}),undefined);
  assert.match(rhythmLine(data.peak,"commits",true),/sampled history/);
  assert.match(rhythmLine(undefined,"commits",true),/incomplete/);
});
