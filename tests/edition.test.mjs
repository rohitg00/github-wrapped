import assert from "node:assert/strict";
import test from "node:test";
import { editionWindow, parseEdition, parseTarget, validOwner, validRepo } from "../src/lib/edition.ts";

test("defaults to 2026 and accepts only known editions", () => {
  assert.equal(parseEdition(null), 2026);
  assert.equal(parseEdition("2025"), 2025);
  for (const input of ["2027", "2026/../2025", " 2026 ", "", "02026"]) assert.equal(parseEdition(input), undefined);
});

test("year-to-date uses UTC and never asks GitHub for future activity", () => {
  assert.deepEqual(editionWindow(2026, new Date("2026-12-02T00:01:00+05:30")), {
    from: "2026-01-01T00:00:00Z", to: "2026-12-01T18:31:00.000Z", isYearToDate: true, through: "2026-12-01",
  });
});

test("archive uses the full selected year", () => {
  assert.deepEqual(editionWindow(2025, new Date("2026-12-02T11:02:00Z")), {
    from: "2025-01-01T00:00:00Z", to: "2025-12-31T23:59:59.000Z", isYearToDate: false, through: "2025-12-31",
  });
});

test("developer accepts a handle or direct GitHub profile", () => {
  for (const value of [" saiYam1814 ", "@saiYam1814", "https://github.com/saiYam1814/?tab=repositories", "www.github.com/saiYam1814"]) {
    assert.equal(parseTarget(value, "user"), "saiYam1814");
  }
  assert.equal(parseTarget("saiyam1814/kiac", "user"), null);
});

test("repository accepts slug and direct URL, including clone suffix", () => {
  for (const value of ["saiyam1814/kiac", "https://github.com/saiyam1814/kiac.git", "github.com/saiyam1814/kiac#readme"]) {
    assert.equal(parseTarget(value, "project"), "saiyam1814/kiac");
  }
});

test("ambiguous URL, route segments and invalid slugs do not get sent to GitHub", () => {
  for (const value of ["https://github.com.example.org/u/r", "https://u@github.com/u/r", "https://github.com:8443/u/r", "u/r/issues", "u/..", "u/a%2Fb", "https://gitlab.com/u/r", "u/!"]) {
    assert.equal(parseTarget(value, "project"), null);
  }
  assert.equal(validOwner("-john"), false);
  assert.equal(validOwner("john-"), false);
  assert.equal(validRepo(".."), false);
});
