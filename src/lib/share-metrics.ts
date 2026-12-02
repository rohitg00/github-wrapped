const monthFormat = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" });
export const numbers = new Intl.NumberFormat("en");

export function peakMonth(months: Record<string, number>) {
  const first = Object.entries(months)
    .filter(([month, count]) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && Number.isFinite(count) && count > 0)
    .sort(([dateA, a],[dateB, b]) => b - a || dateA.localeCompare(dateB));
  if (!first.length) return undefined;
  const [month, count] = first[0];
  const tied = first[1]?.[1] === count;
  return { name: monthFormat.format(new Date(`${month}-01T00:00:00Z`)), count, tied };
}
export function developerRhythm(calendar: {date: string; count: number}[]) {
  const months: Record<string, number> = {};
  for (const {date, count} of calendar) {
    const key = date.slice(0, 7); months[key] = (months[key] || 0) + count;
  }
  const peak = peakMonth(months);
  return { peak, active: calendar.filter(d => d.count > 0).length };
}
export function rhythmLine(peak: ReturnType<typeof peakMonth>, noun: string, partial = false) {
  if (!peak) return partial ? "Commit history is incomplete." : "No activity recorded in this edition.";
  const count = numbers.format(peak.count);
  return `${peak.name} · ${count} ${peak.count === 1 ? noun.replace(/s$/, "") : noun}${partial ? " in sampled history" : peak.tied ? " (joint busiest month)" : ""}`;
}

// Editorial copy is based only on visible counts; it isn't a rank or a personality score.
export function developerHook(work: {commits: number; pullRequests: number; reviews: number; issues: number}, total: number): [string, string] {
  const {commits, pullRequests, reviews, issues} = work;
  if (reviews > 0 && reviews > pullRequests && reviews >= issues) return ["A year in review", `${numbers.format(reviews)} PR reviews`];
  if (pullRequests > 0 && pullRequests >= issues) return ["A year of pull requests", `${numbers.format(pullRequests)} PRs opened`];
  if (issues > 0) return ["A year of raising issues", `${numbers.format(issues)} issues opened`];
  if (commits > 0) return ["One commit at a time", `${numbers.format(commits)} commit contributions`];
  if (total > 0) return ["A year on GitHub", `${numbers.format(total)} calendar contributions`];
  return ["A quiet year on GitHub", "No activity visible in this edition"];
}

export function repositoryHook(releases: number, merged: number, sampled: boolean): [string,string] {
  if (releases > 0) return ["A year of releases", `${numbers.format(releases)} releases`];
  if (merged > 0) return ["Built together", `${numbers.format(merged)} PRs merged`];
  return ["The repository in review", sampled ? "Partial commit history" : "No releases or merges visible"];
}

export function reelTagline(handle: string, year: number, story: [string, string]) {
  const lines = {
    review: ["LGTM was not a rubber stamp.", "No diff left behind."],
    pull: ["Small diffs, big feelings.", "Opened a PR. Then another."],
    issues: ["Found the bug. Left a note.", "Filed under: not a feature."],
    commit: ["One more commit, then bed.", "The save button was Git."],
    releases: ["The changelog has receipts.", "Another tag, another tiny victory."],
    together: ["It took a village and a merge button.", "Many hands, fewer TODOs."],
    quiet: ["A quiet year is still a year.", "The contribution graph took a breath."],
    other: ["There is more to a year than the dots.", "The graph has its own handwriting."],
  };
  const title = story[0].toLowerCase();
  const key = title.includes("quiet") ? "quiet" : title.includes("in review") ? "review" :
    title.includes("pull requests") ? "pull" : title.includes("issues") ? "issues" :
    title.includes("commit") ? "commit" : title.includes("releases") ? "releases" :
    title.includes("together") ? "together" : "other";
  let seed = year;
  for (const ch of handle.toLowerCase()) seed = Math.imul(seed, 31) + ch.charCodeAt(0);
  return lines[key][(seed >>> 0) % lines[key].length];
}
