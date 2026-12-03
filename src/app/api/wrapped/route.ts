import { NextRequest, NextResponse } from "next/server";

const GITHUB_GRAPHQL_API = "https://api.github.com/graphql";
import { editionWindow, parseEdition, validOwner } from "@/lib/edition";

// GraphQL query with commit contributions by repository
const DEVELOPER_QUERY = `
query DeveloperWrapped($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login
    name
    avatarUrl
    bio
    followers { totalCount }
    following { totalCount }
    
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      totalRepositoriesWithContributedCommits
      
      commitContributionsByRepository(maxRepositories: 30) {
        repository {
          name
          nameWithOwner
          owner { login }
          isPrivate
          primaryLanguage { name color }
        }
        contributions {
          totalCount
        }
      }
      
      pullRequestContributionsByRepository(maxRepositories: 10) {
        repository {
          name
          nameWithOwner
          isPrivate
        }
        contributions {
          totalCount
        }
      }
      
      issueContributionsByRepository(maxRepositories: 10) {
        repository {
          name
          nameWithOwner
          isPrivate
        }
        contributions {
          totalCount
        }
      }
      
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            weekday
          }
        }
      }
    }
    
    repositories(first: 20, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: { field: STARGAZERS, direction: DESC }) {
      totalCount
      nodes {
        name
        nameWithOwner
        description
        isPrivate
        stargazerCount
        forkCount
        primaryLanguage { name color }
      }
    }
  }
}
`;

async function graphql(query: string, variables: Record<string, any>, token: string) {
  const response = await fetch(GITHUB_GRAPHQL_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(8_000),
  });

  const data = await response.json();
  
  if (!response.ok || data.errors) {
    const errorMsg = data.errors?.[0]?.message || "GraphQL query failed";
    if (errorMsg.includes("Resource") || errorMsg.includes("limit") || errorMsg.includes("timeout")) {
      throw new Error("GitHub API resource limits exceeded. Please try again in a few minutes.");
    }
    throw new Error(errorMsg);
  }
  
  return data.data;
}

function processUserData(user: any, year: number, period: ReturnType<typeof editionWindow>) {
  const contrib = user.contributionsCollection;
  const calendar = contrib.contributionCalendar;
  
  // Process calendar for streaks and activity
  const allDays: any[] = [];
  const weekdayDist: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const monthlyDist: Record<string, number> = {};
  
  calendar.weeks.forEach((week: any) => {
    week.contributionDays.forEach((day: any) => {
      if (!day.date.startsWith(`${year}-`) || day.date > period.through) return;
      allDays.push(day);
      weekdayDist[day.weekday] += day.contributionCount;
      const month = day.date.substring(0, 7);
      monthlyDist[month] = (monthlyDist[month] || 0) + day.contributionCount;
    });
  });

  // Calculate streaks
  let longestStreak = 0;
  let currentStreak = 0;
  let tempStreak = 0;
  
  allDays.forEach((day) => {
    if (day.contributionCount > 0) {
      tempStreak++;
      longestStreak = Math.max(longestStreak, tempStreak);
    } else {
      tempStreak = 0;
    }
  });

  // Current streak: count backwards from today
  // Sort days by date to ensure chronological order
  const sortedDays = [...allDays].sort((a, b) => a.date.localeCompare(b.date));
  const today = period.through;
  
  // Find the last day with actual data (today or before)
  let startIdx = sortedDays.length - 1;
  while (startIdx >= 0 && sortedDays[startIdx].date > today) {
    startIdx--;
  }
  
  // Skip today if it has 0 (might not be synced yet), start from yesterday
  if (startIdx >= 0 && sortedDays[startIdx].date === today && sortedDays[startIdx].contributionCount === 0) {
    startIdx--;
  }
  
  // Count consecutive days with contributions
  for (let i = startIdx; i >= 0; i--) {
    if (sortedDays[i].contributionCount > 0) {
      currentStreak++;
    } else {
      break; // First 0 contribution day ends the streak
    }
  }

  // Find busiest day
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  let busiestDayIdx = 0;
  let busiestDayCount = 0;
  Object.entries(weekdayDist).forEach(([day, count]) => {
    if (count > busiestDayCount) {
      busiestDayCount = count;
      busiestDayIdx = parseInt(day);
    }
  });

  // Find peak month
  let peakMonth = "";
  let peakMonthCount = 0;
  Object.entries(monthlyDist).forEach(([month, count]) => {
    if (count > peakMonthCount) {
      peakMonthCount = count;
      peakMonth = month;
    }
  });

  // Process languages from sampled contributed repos (not owned repos)
  // This estimates language mix from public repositories’ primary languages.
  const langMap = new Map<string, { commits: number; color: string; repoCount: number }>();
  
  const sampledCommitRepos = contrib.commitContributionsByRepository || [];
  sampledCommitRepos.forEach((item: any) => {
    const repo = item.repository;
    // Skip private repos
    if (repo.isPrivate) return;
    
    const primaryLang = repo.primaryLanguage;
    if (primaryLang) {
      const lang = primaryLang.name;
      const commits = item.contributions.totalCount;
      const existing = langMap.get(lang) || { commits: 0, color: primaryLang.color || "#6366f1", repoCount: 0 };
      existing.commits += commits;
      existing.repoCount++;
      langMap.set(lang, existing);
    }
  });

  const totalCommitsForLang = Array.from(langMap.values()).reduce((sum, l) => sum + l.commits, 0);
  const languages = Array.from(langMap.entries())
    .map(([name, data]) => ({
      name,
      color: data.color,
      size: data.commits, // Using commits as weight
      percentage: totalCommitsForLang > 0 ? ((data.commits / totalCommitsForLang) * 100).toFixed(1) : "0",
      repoCount: data.repoCount,
    }))
    .sort((a, b) => b.size - a.size)
    .slice(0, 8);

  const topLang = languages[0] || null;
  const isPolyglot = languages.filter(l => parseFloat(l.percentage) > 10).length >= 4;
  const isSpecialist = topLang && parseFloat(topLang.percentage) > 70;

  // Calculate impact
  const repos = (user.repositories.nodes || []).filter((repo: any) => !repo.isPrivate);
  const totalStars = repos.reduce((sum: number, r: any) => sum + (r.stargazerCount || 0), 0);
  const totalForks = repos.reduce((sum: number, r: any) => sum + (r.forkCount || 0), 0);
  const topRepo = repos[0];

  const activeDays = allDays.filter(d => d.contributionCount > 0).length;
  const reposContributedTo = contrib.totalRepositoriesWithContributedCommits || 0;

  // Find ACTUAL most contributed repository by combining commits, PRs, and issues
  const repoContribMap = new Map<string, {
    name: string;
    nameWithOwner: string;
    commits: number;
    prs: number;
    issues: number;
    isOwn: boolean;
  }>();

  // Add commit contributions
  const commitContribs = contrib.commitContributionsByRepository || [];
  commitContribs.forEach((item: any) => {
    if (item.repository.isPrivate) return;
    const key = item.repository.nameWithOwner;
    const isOwn = item.repository.owner?.login === user.login;
    const existing = repoContribMap.get(key) || {
      name: item.repository.name,
      nameWithOwner: key,
      commits: 0,
      prs: 0,
      issues: 0,
      isOwn,
    };
    existing.commits += item.contributions.totalCount;
    repoContribMap.set(key, existing);
  });

  // Add PR contributions
  const prContribs = contrib.pullRequestContributionsByRepository || [];
  prContribs.forEach((item: any) => {
    if (item.repository.isPrivate) return;
    const key = item.repository.nameWithOwner;
    const existing = repoContribMap.get(key) || {
      name: item.repository.name,
      nameWithOwner: key,
      commits: 0,
      prs: 0,
      issues: 0,
      isOwn: false,
    };
    existing.prs += item.contributions.totalCount;
    repoContribMap.set(key, existing);
  });

  // Add issue contributions
  const issueContribs = contrib.issueContributionsByRepository || [];
  issueContribs.forEach((item: any) => {
    if (item.repository.isPrivate) return;
    const key = item.repository.nameWithOwner;
    const existing = repoContribMap.get(key) || {
      name: item.repository.name,
      nameWithOwner: key,
      commits: 0,
      prs: 0,
      issues: 0,
      isOwn: false,
    };
    existing.issues += item.contributions.totalCount;
    repoContribMap.set(key, existing);
  });

  // Find the repo with most total contributions
  let mostContributedRepo = null;
  let maxContribs = 0;
  
  repoContribMap.forEach((repo) => {
    const total = repo.commits + repo.prs + repo.issues;
    if (total > maxContribs) {
      maxContribs = total;
      mostContributedRepo = {
        ...repo,
        total,
      };
    }
  });

  // Calculate OSS contributions (contributions to repos NOT owned by user)
  let ossRepoCount = 0;
  let ossTotalContribs = 0;
  repoContribMap.forEach((repo) => {
    if (!repo.isOwn) {
      ossRepoCount++;
      ossTotalContribs += repo.commits + repo.prs + repo.issues;
    }
  });

  // Determine personality
  const personality = classifyPersonality({
    streak: longestStreak,
    commits: contrib.totalCommitContributions,
    prs: contrib.totalPullRequestContributions,
    reviews: contrib.totalPullRequestReviewContributions,
    issues: contrib.totalIssueContributions,
    isPolyglot,
    isSpecialist,
    topLang: topLang?.name,
    stars: totalStars,
    reposContributed: reposContributedTo,
    activeDays,
  });

  return {
    type: "developer",
    year,
    period,
    user: {
      login: user.login,
      name: user.name || user.login,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      followers: user.followers.totalCount,
      following: user.following.totalCount,
    },
    contributions: {
      total: calendar.totalContributions,
      commits: contrib.totalCommitContributions,
      pullRequests: contrib.totalPullRequestContributions,
      issues: contrib.totalIssueContributions,
      reviews: contrib.totalPullRequestReviewContributions,
      reposContributedTo,
    },
    activity: {
      calendar: sortedDays.map(({ date, contributionCount }) => ({ date, count: contributionCount })),
      longestStreak,
      currentStreak,
      busiestDay: dayNames[busiestDayIdx],
      busiestDayCount,

      peakMonth,
      peakMonthCount,
      totalActiveDays: activeDays,
      totalDays: allDays.length,
      averagePerDay: activeDays > 0 ? (calendar.totalContributions / activeDays).toFixed(1) : "0",
      weekdayDistribution: weekdayDist,
    },
    languages: {
      all: languages,
      top: topLang ? { name: topLang.name, color: topLang.color, percentage: topLang.percentage } : null,
      count: languages.length,
      isPolyglot,
      isSpecialist: !!isSpecialist,
      topLanguagePercentage: topLang ? parseFloat(topLang.percentage) : 0,
    },
    impact: {
      totalStars,
      totalForks,
      repositoryCount: user.repositories.totalCount,
      mostStarredRepo: topRepo ? {
        name: topRepo.name,
        stars: topRepo.stargazerCount,
        description: topRepo.description,
      } : undefined,
      mostContributedRepo: mostContributedRepo || undefined,
      ossContributions: {
        repoCount: ossRepoCount,
        totalContributions: ossTotalContribs,
        prsToPopularRepos: 0,
      },
    },
    personality,
  };
}

interface PersonalityInput {
  streak: number;
  commits: number;
  prs: number;
  reviews: number;
  issues: number;
  isPolyglot: boolean;
  isSpecialist: boolean;
  topLang: string | undefined;
  stars: number;
  reposContributed: number;
  activeDays: number;
}

function classifyPersonality(input: PersonalityInput) {
  const { streak, commits, prs, reviews, issues, isPolyglot, isSpecialist, topLang, stars, reposContributed } = input;
  const n = (value: number) => value.toLocaleString("en");

  const matches = [
    { when: streak >= 30, score: streak >= 100 ? 100 : streak >= 50 ? 70 : 40, archetype: "regular", title: "You show up", trait: "Regular", fact: `${n(streak)}-day streak` },
    { when: isPolyglot, score: 80, archetype: "polyglot", title: "You switch languages", trait: "Polyglot", fact: "4 or more main languages" },
    { when: isSpecialist, score: 85, archetype: "specialist", title: `You write ${topLang}`, trait: "Specialist", fact: `Mostly ${topLang} repos` },
    { when: commits >= 500, score: commits >= 2000 ? 100 : commits >= 1000 ? 80 : 60, archetype: "shipper", title: "You ship", trait: "Shipper", fact: `${n(commits)} commit contributions` },
    { when: reviews >= 50, score: reviews >= 200 ? 90 : 60, archetype: "reviewer", title: "You read the diff", trait: "Reviewer", fact: `${n(reviews)} PR reviews` },
    { when: issues >= 100, score: 70, archetype: "reporter", title: "You file the issue", trait: "Issue writer", fact: `${n(issues)} issues opened` },
    { when: stars >= 1000, score: stars >= 10000 ? 100 : 70, archetype: "maintainer", title: "People use your work", trait: "Starred", fact: `${n(stars)} stars on sampled repos` },
    { when: reposContributed >= 30, score: 70, archetype: "explorer", title: "You get around", trait: "Gets around", fact: `${n(reposContributed)} repos with commits` },
    { when: prs >= 100, score: 70, archetype: "contributor", title: "You open the PR", trait: "Pull requests", fact: `${n(prs)} opened` },
  ].filter(match => match.when).sort((x, y) => y.score - x.score);

  const [best, ...rest] = matches;
  if (!best) {
    return { archetype: "builder", title: "You built at your own pace", description: `${n(input.activeDays)} active days this year.`, traits: [] };
  }
  return {
    archetype: best.archetype,
    title: best.title,
    description: `${best.fact}.`,
    traits: rest.slice(0, 4).map(({ trait, fact }) => ({ name: trait, description: fact })),
  };
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const username = searchParams.get("username");
  
  const year = parseEdition(searchParams.get("year"));
  if (!year || !username || !validOwner(username)) {
    return NextResponse.json({ error: "Enter a valid GitHub username and edition" }, { status: 400 });
  }

  const token = process.env.GITHUB_TOKEN;
  
  if (!token) {
    return NextResponse.json({ 
      error: "Server configuration error: GitHub token not configured" 
    }, { status: 500 });
  }

  try {
    const period = editionWindow(year);
    const { from, to } = period;

    // Main query
    const data = await graphql(DEVELOPER_QUERY, { login: username, from, to }, token);
    
    if (!data.user) {
      return NextResponse.json({ error: `User "${username}" not found` }, { status: 404 });
    }

    const wrappedData = processUserData(data.user, year, period);

    return NextResponse.json(wrappedData);
  } catch {
    return NextResponse.json({ error: "GitHub data is temporarily unavailable. Try again shortly." }, { status: 502 });
  }
}
