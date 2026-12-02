// Development-only upstream fixture. Never load this file in a deployment.
const original = globalThis.fetch;
const author = { login: "fixture-user", avatar_url: "" };
const publicRepo = { name: "year-in-code", nameWithOwner: "fixture-user/year-in-code", isPrivate: false, owner: { login: "fixture-user", avatarUrl: "" }, primaryLanguage: { name: "Go", color: "#00add8" }, createdAt: "2024-01-01T00:00:00Z", url: "https://github.com/fixture-user/year-in-code", stargazerCount: 2, forkCount: 2, languages: { edges: [], totalSize: 0 } };
const privateRepo = { ...publicRepo, name: "must-not-leak", nameWithOwner: "fixture-user/must-not-leak", isPrivate: true };
const years = ["2025", "2026"];
const asList = iso => years.map(year => ({ [iso]: `${year}-01-12T00:00:00Z` }));
const json = (data, status = 200) => Response.json(data, { status });

globalThis.fetch = async (input, init) => {
  let url;
  try { url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url); }
  catch { return original(input, init); }
  if (url.hostname !== "api.github.com") return original(input, init);
  if (url.pathname === "/graphql") {
    const { query, variables } = JSON.parse(init.body);
    if (query.includes("RepoWrapped")) return json({ data: { repository: variables.name === "private" ? privateRepo : publicRepo } });
    if (variables.login === "nonexistent") return json({ data: { user: null } });
    const year = variables.from.slice(0, 4);
    const calendar = { totalContributions: 12, weeks: [{ contributionDays: [
      { date: `${Number(year) - 1}-12-31`, contributionCount: 99, weekday: 4 },
      { date: `${year}-01-01`, contributionCount: 3, weekday: 4 },
      { date: `${year}-01-02`, contributionCount: 9, weekday: 5 },
      { date: `${Number(year) + 1}-01-01`, contributionCount: 99, weekday: 5 },
    ] }] };
    const item = repository => ({ repository, contributions: { totalCount: repository.isPrivate ? 90 : 3 } });
    return json({ data: { user: {
      login: variables.login, name: "Fixture User", avatarUrl: "", bio: "", followers: { totalCount: 1 }, following: { totalCount: 2 },
      repositories: { totalCount: 1, nodes: [publicRepo, privateRepo] },
      contributionsCollection: { totalCommitContributions: 8, totalPullRequestContributions: 1, totalIssueContributions: 1, totalPullRequestReviewContributions: 2,
        totalRepositoriesWithContributedCommits: 1, contributionCalendar: calendar,
        commitContributionsByRepository: [item(publicRepo), item(privateRepo)],
        pullRequestContributionsByRepository: [item(privateRepo)],
        issueContributionsByRepository: [item(privateRepo)],
      },
    } } });
  }
  if (url.pathname === "/search/issues") {
    const query = url.searchParams.get("q");
    return json({ total_count: query.includes("2025-") ? 5 : 6 });
  }
  if (url.pathname.endsWith("/releases")) return json(years.map(year => ({
    tag_name: `v${year}`, published_at: `${year}-01-12T00:00:00Z`, assets: [{ download_count: Number(year) }],
  })));
  if (url.pathname.endsWith("/stargazers")) return json(asList("starred_at"));
  if (url.pathname.endsWith("/forks")) return json(asList("created_at").reverse());
  if (url.pathname.endsWith("/commits")) {
    const year = url.searchParams.get("since").slice(0, 4);
    if (url.searchParams.get("until").slice(0, 4) !== year) return json({ error: "wrong edition" }, 400);
    return json([{ author, commit: { committer: { date: `${year}-01-12T00:00:00Z` } } }]);
  }
  throw Error(`Unexpected GitHub fixture request: ${url.pathname}`);
};
