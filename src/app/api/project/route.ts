import { NextRequest, NextResponse } from "next/server";

const GITHUB_GRAPHQL_API = "https://api.github.com/graphql";
const GITHUB_REST_API = "https://api.github.com";
import { editionWindow, parseEdition, validOwner, validRepo } from "@/lib/edition";

// Minimal GraphQL query for basic repo info only
const REPOSITORY_QUERY = `
query RepoWrapped($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    name
    nameWithOwner
    description
    url
    createdAt
    isPrivate
    
    stargazerCount
    forkCount
    watchers { totalCount }
    
    primaryLanguage { name color }
    
    languages(first: 5, orderBy: { field: SIZE, direction: DESC }) {
      edges {
        size
        node { name color }
      }
      totalSize
    }
    
    licenseInfo { name }
    
    repositoryTopics(first: 5) {
      nodes {
        topic { name }
      }
    }
    
    owner {
      login
      avatarUrl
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
    throw new Error(errorMsg);
  }
  
  return data.data;
}

async function fetchREST(endpoint: string, token: string, customHeaders?: Record<string, string>): Promise<any> {
  try {
    const response = await fetch(`${GITHUB_REST_API}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
        ...customHeaders,
      },
      signal: AbortSignal.timeout(5_000),
    });
    
    if (response.status === 202) return null;
    
    if (!response.ok) {
      return null;
    }
    
    return response.json();
  } catch {
    return null;
  }
}

// This counts currently visible stars/forks created in the edition, not net growth.
async function getStarsGained(owner: string, name: string, token: string, total: number, createdAt: string, year: number) {
  if (!total || new Date(createdAt).getUTCFullYear() > year) return 0;
  if (new Date(createdAt).getUTCFullYear() === year && editionWindow(year).isYearToDate) return total;
  const lastPage = Math.ceil(total / 100);
  if (lastPage > 400) return -1;
  let count = 0;
  for (let page = lastPage; page >= Math.max(1, lastPage - 11); page--) {
    const stars = await fetchREST(`/repos/${owner}/${name}/stargazers?per_page=100&page=${page}`, token, { Accept: "application/vnd.github.star+json" });
    if (!Array.isArray(stars) || !stars.length) return -1;
    if (stars.some(star => typeof star.starred_at !== "string")) return -1;
    count += stars.filter(star => star.starred_at.startsWith(`${year}-`)).length;
    if (page === 1 || stars.some(star => star.starred_at.slice(0, 4) < String(year))) return count;
  }
  return -1;
}

async function getForksGained(owner: string, name: string, token: string, total: number, createdAt: string, year: number) {
  if (!total || new Date(createdAt).getUTCFullYear() > year) return 0;
  if (new Date(createdAt).getUTCFullYear() === year && editionWindow(year).isYearToDate) return total;
  let count = 0;
  for (let page = 1; page <= 12; page++) {
    const forks = await fetchREST(`/repos/${owner}/${name}/forks?sort=newest&per_page=100&page=${page}`, token);
    if (!Array.isArray(forks) || forks.some(fork => typeof fork.created_at !== "string")) return -1;
    count += forks.filter(fork => fork.created_at.startsWith(`${year}-`)).length;
    if (forks.length < 100 || forks.some(fork => fork.created_at.slice(0, 4) < String(year))) return count;
  }
  return -1;
}

// Contributors active in the selected year - fetch commits and count unique authors
// This matches: curl commits?since=the selected year... | jq '.[] | .author.login' | sort -u | wc -l
async function getYearContributors(owner: string, name: string, token: string, year: number) {
  try {
    const monthly: Record<string, number> = {};
    const contributorMap = new Map<string, { login: string; avatarUrl: string; contributions: number }>();
    let page = 1;
    const maxPages = 12; // Sample up to 1,200 default-branch commits.
    let complete = false;
    
    while (page <= maxPages) {
      const response = await fetch(
        `${GITHUB_REST_API}/repos/${owner}/${name}/commits?since=${year}-01-01T00:00:00Z&until=${editionWindow(year).to}&per_page=100&page=${page}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github.v3+json",
          },
        }
      );
      
      if (!response.ok) break;
      
      const commits = await response.json();
      if (!Array.isArray(commits)) break;
      if (commits.length === 0) { complete = true; break; }
      
      for (const commit of commits) {
        const month = commit.commit?.committer?.date?.slice(0, 7);
        if (month?.startsWith(`${year}-`)) monthly[month] = (monthly[month] ?? 0) + 1;
        // Count GitHub identities only, not unlinked Git commit names.
        const authorLogin = commit.author?.login;
        if (!authorLogin) continue;
        const avatarUrl = commit.author?.avatar_url || "https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png";
        
        const existing = contributorMap.get(authorLogin);
        if (existing) {
          existing.contributions++;
        } else {
          contributorMap.set(authorLogin, {
            login: authorLogin,
            avatarUrl,
            contributions: 1,
          });
        }
      }
      
      if (commits.length < 100) { complete = true; break; }
      page++;
      
      // Small delay to avoid rate limiting
      await new Promise(r => setTimeout(r, 50));
    }
    
    // Sort by contributions (commits) descending
    const sortedContributors = Array.from(contributorMap.values())
      .sort((a, b) => b.contributions - a.contributions);
    
    return {
      complete,
      monthly,
      totalActive: contributorMap.size,
      top: sortedContributors.slice(0, 10),
    };
  } catch (e) {
    console.error("Error fetching the selected year contributors:", e);
    return { complete: false, monthly: {} as Record<string, number>, totalActive: 0, top: [] as Array<{ login: string; avatarUrl: string; contributions: number }> };
  }
}


// Fetch ALL releases and filter for the selected year, calculate total downloads
async function fetchYearReleases(owner: string, name: string, token: string, year: number) {
  const yearReleases: any[] = [];
  let totalDownloads = 0;
  let page = 1;
  const maxPages = 10;
  
  try {
    while (page <= maxPages) {
      const data = await fetchREST(
        `/repos/${owner}/${name}/releases?per_page=100&page=${page}`,
        token
      );
      
      if (!Array.isArray(data) || data.length === 0) break;
      
      for (const release of data) {
        let releaseDownloads = 0;
        if (release.assets && Array.isArray(release.assets)) {
          for (const asset of release.assets) {
            releaseDownloads += asset.download_count || 0;
          }
        }
        
        if (release.published_at) {
          const publishedYear = new Date(release.published_at).getUTCFullYear();
          
          if (publishedYear === year) {
            if (release.prerelease || release.draft) continue;
            
            const tagLower = (release.tag_name || "").toLowerCase();
            const nameLower = (release.name || "").toLowerCase();
            if (
              tagLower.includes("alpha") || 
              tagLower.includes("beta") || 
              tagLower.includes("-rc") || 
              tagLower.includes("preview") ||
              nameLower.includes("alpha") || 
              nameLower.includes("beta") ||
              nameLower.includes("preview")
            ) {
              continue;
            }
            
            totalDownloads += releaseDownloads;
            
            yearReleases.push({
              name: release.name || release.tag_name,
              tagName: release.tag_name,
              publishedAt: release.published_at,
              downloads: releaseDownloads,
            });
          }
        }
      }
      
      if (data.length < 100) break;
      page++;
    }
  } catch (e) {
    console.error("Error fetching releases:", e);
  }
  
  yearReleases.sort((a, b) => b.downloads - a.downloads);
  
  return {
    count: yearReleases.length,
    totalDownloads,
    releases: yearReleases.slice(0, 10),
  };
}

// A missing or incomplete search response must never be presented as zero.
async function getYearSearchCount(owner: string, name: string, token: string, year: number, filter: string, dateField: "created" | "merged") {
  const query = `repo:${owner}/${name} ${filter} ${dateField}:${year}-01-01..${editionWindow(year).through}`;
  const data = await fetchREST(`/search/issues?q=${encodeURIComponent(query)}&per_page=1`, token);
  if (!data || data.incomplete_results === true || !Number.isSafeInteger(data.total_count) || data.total_count < 0) {
    throw new Error("GitHub search totals are unavailable");
  }
  return data.total_count as number;
}

// Get commit count for the selected year
async function getCommits(owner: string, name: string, token: string, year: number) {
  try {
    const response = await fetch(
      `${GITHUB_REST_API}/repos/${owner}/${name}/commits?since=${year}-01-01T00:00:00Z&until=${editionWindow(year).to}&per_page=1`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github.v3+json",
        },
        signal: AbortSignal.timeout(5_000),
      }
    );
    
    if (response.status === 409) return 0; // Empty repository.
    if (!response.ok) return null;
    
    const linkHeader = response.headers.get("Link");
    if (linkHeader) {
      const match = linkHeader.match(/page=(\d+)>; rel="last"/);
      if (match) {
        return parseInt(match[1], 10);
      }
    }
    
    const data = await response.json();
    return Array.isArray(data) ? data.length : null;
  } catch {
    return null;
  }
}

function classifyProjectPersonality(data: any) {
  const { stars, forks, contributors, releases, commits, prs, starsGained, forksGained } = data;
  
  let archetype = "growing-project";
  const traits: any[] = [];
  
  // Consider the selected year growth for personality
  if (starsGained >= 5000) {
    archetype = "viral-sensation";
    traits.push({ name: "Viral Growth", description: `+${(starsGained/1000).toFixed(1)}k stars this year!`, icon: "🔥" });
  } else if (stars >= 10000) {
    archetype = "community-powerhouse";
    traits.push({ name: "Massively Popular", description: `${(stars/1000).toFixed(1)}k stars`, icon: "🌟" });
  } else if (stars >= 1000) {
    archetype = "rising-project";
    traits.push({ name: "Rising Star", description: `${stars.toLocaleString()} stars`, icon: "⭐" });
  }
  
  if (contributors >= 100) {
    traits.push({ name: "Community Driven", description: `${contributors}+ contributors`, icon: "👥" });
  }
  
  if (releases >= 10) {
    traits.push({ name: "Active Releaser", description: `${releases} releases`, icon: "📦" });
  }
  
  if (commits >= 500) {
    traits.push({ name: "Highly Active", description: `${commits}+ commits`, icon: "⚡" });
  }
  
  if (prs >= 200) {
    traits.push({ name: "PR Magnet", description: `${prs}+ PRs`, icon: "🔄" });
  }
  
  if (forksGained >= 500) {
    traits.push({ name: "Fork Explosion", description: `+${forksGained} forks in this edition`, icon: "🍴" });
  }
  
  if (traits.length === 0) {
    traits.push({ name: "Growing Project", description: "Building momentum", icon: "🌱" });
  }
  
  const archetypeDetails: Record<string, any> = {
    "viral-sensation": {
      title: "Viral Sensation",
      emoji: "🔥",
      tagline: "The internet can't stop talking about you",
      description: "Explosive growth that's turning heads everywhere.",
    },
    "community-powerhouse": {
      title: "Community Powerhouse",
      emoji: "🏛️",
      tagline: "A pillar of the open source community",
      description: "Massive adoption, active community, continuous improvements.",
    },
    "rising-project": {
      title: "Rising Star Project",
      emoji: "🚀",
      tagline: "On the path to greatness",
      description: "Strong growth and momentum that can't be ignored.",
    },
    "growing-project": {
      title: "Growing Project",
      emoji: "🌱",
      tagline: "Every great project started somewhere",
      description: "Building momentum and laying the foundation.",
    },
  };
  
  return {
    archetype,
    ...(archetypeDetails[archetype] || archetypeDetails["growing-project"]),
    traits: traits.slice(0, 4),
  };
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const owner = searchParams.get("owner");
  const name = searchParams.get("name");
  
  const year = parseEdition(searchParams.get("year"));
  if (!year || !owner || !name || !validOwner(owner) || !validRepo(name)) {
    return NextResponse.json({ error: "Enter a valid public repository and edition" }, { status: 400 });
  }

  const token = process.env.GITHUB_TOKEN;
  
  if (!token) {
    return NextResponse.json({ 
      error: "Server configuration error: GitHub token not configured" 
    }, { status: 500 });
  }

  try {
    // Fetch basic repo data via GraphQL
    const graphqlData = await graphql(REPOSITORY_QUERY, { owner, name }, token);
    
    if (!graphqlData.repository || graphqlData.repository.isPrivate) {
      return NextResponse.json({ error: `Repository "${owner}/${name}" not found` }, { status: 404 });
    }
    
    const repo = graphqlData.repository;
    const totalStars = repo.stargazerCount || 0;
    const canonicalOwner = repo.owner.login;
    const canonicalName = repo.name;
    
    // Fetch all the selected year stats in parallel via REST API
    const [
      releaseData,
      prsCreated,
      prsMerged,
      issuesCreated,
      yearCommits,
      yearContributors,
      yearStars,
      yearForks,
    ] = await Promise.all([
      fetchYearReleases(canonicalOwner, canonicalName, token, year),
      getYearSearchCount(canonicalOwner, canonicalName, token, year, "is:pr", "created"),
      getYearSearchCount(canonicalOwner, canonicalName, token, year, "is:pr is:merged", "merged"),
      getYearSearchCount(canonicalOwner, canonicalName, token, year, "is:issue", "created"),
      getCommits(canonicalOwner, canonicalName, token, year),
      getYearContributors(canonicalOwner, canonicalName, token, year),  // the selected year-active contributors
      getStarsGained(canonicalOwner, canonicalName, token, totalStars, repo.createdAt, year),
      getForksGained(canonicalOwner, canonicalName, token, repo.forkCount || 0, repo.createdAt, year),
    ]);
    
    const monthlyCommits = yearContributors.monthly;
    // Process languages
    const languages = (repo.languages?.edges || []).map((edge: any) => ({
      name: edge.node.name,
      color: edge.node.color,
      percentage: repo.languages.totalSize > 0 
        ? ((edge.size / repo.languages.totalSize) * 100).toFixed(1) 
        : "0",
    }));
    
    // Calculate total commits from monthly if direct count failed
    const monthlyTotal = Object.values(monthlyCommits).reduce((a: number, b: any) => a + (b || 0), 0);
    const finalCommits = yearCommits ?? monthlyTotal;
    
    // Calculate project personality with the selected year growth data
    const personality = classifyProjectPersonality({
      stars: totalStars,
      forks: repo.forkCount,
      contributors: yearContributors.totalActive,
      releases: releaseData.count,
      commits: finalCommits,
      prs: prsCreated,
      starsGained: yearStars,
      forksGained: yearForks,
    });
    
    // Build response
    const wrappedData = {
      type: "project",
      year,
      period: editionWindow(year),
      repository: {
        name: repo.name,
        nameWithOwner: repo.nameWithOwner,
        description: repo.description || "",
        url: repo.url,
        createdAt: repo.createdAt,
        owner: {
          login: repo.owner.login,
          avatarUrl: repo.owner.avatarUrl,
          name: repo.owner.login,
        },
        primaryLanguage: repo.primaryLanguage,
        languages,
        topics: (repo.repositoryTopics?.nodes || []).map((t: any) => t.topic.name),
        license: repo.licenseInfo?.name || null,
      },
      stats: {
        stars: {
          total: totalStars,
          gainedInYear: yearStars,
        },
        forks: {
          total: repo.forkCount || 0,
          gainedInYear: yearForks,
        },
        watchers: repo.watchers?.totalCount || 0,
        issues: {
          total: 0,
          open: 0,
          closed: 0,
          createdInYear: issuesCreated,
        },
        pullRequests: {
          total: 0,
          open: 0,
          merged: 0,
          createdInYear: prsCreated,
          mergedInYear: prsMerged,
        },
        commits: {
          totalInYear: finalCommits || 0,
          monthly: monthlyCommits,
          sampleComplete: yearContributors.complete,
          weekly: [],
        },
        contributors: {
          total: yearContributors.totalActive,
          totalInYear: yearContributors.totalActive,
          top: yearContributors.top,
        },
      },
      releases: {
        countInYear: releaseData.count || 0,
        assetDownloadsForYearReleases: releaseData.totalDownloads || 0,
        releases: releaseData.releases || [],
      },
      activity: {
        monthlyCommits,
        weeklyCommits: [],
      },
      personality,
    };
    
    return NextResponse.json(wrappedData);
  } catch {
    return NextResponse.json({ error: "GitHub data is temporarily unavailable. Try again shortly." }, { status: 502 });
  }
}
