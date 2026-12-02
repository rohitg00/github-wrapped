import { CURRENT_YEAR, editionWindow } from "@/lib/edition";

// Types
export interface DeveloperData {
  type: string;
  year: number;
  period?: ReturnType<typeof editionWindow>;
  sample?: boolean;
  user: {
    login: string;
    name: string;
    avatarUrl: string;
    bio?: string;
    followers: number;
    following: number;
    createdAt?: string;
  };
  contributions: {
    total: number;
    commits: number;
    pullRequests: number;
    issues: number;
    reviews: number;
    reposContributedTo: number;
  };
  activity: {
    longestStreak: number;
    longestStreakStart?: string;
    longestStreakEnd?: string;
    currentStreak: number;
    busiestDay: string;
    busiestDayCount: number;
    calendar?: Array<{ date: string; count: number }>;
    peakMonth: string;
    peakMonthCount: number;
    totalActiveDays: number;
    totalDays: number;
    averagePerDay: string;
    weekdayDistribution: Record<number, number>;
    monthlyDistribution?: Record<string, number>;
  };
  languages: {
    all: Array<{
      name: string;
      color: string;
      percentage: string;
      repoCount: number;
    }>;
    top: { name: string; color: string; percentage: string } | null;
    count: number;
    isPolyglot: boolean;
    isSpecialist: boolean;
    topLanguagePercentage: number;
  };
  impact: {
    totalStars: number;
    totalForks: number;
    repositoryCount: number;
    mostStarredRepo?: {
      name: string;
      stars: number;
      description?: string;
    };
    mostContributedRepo?: {
      name: string;
      nameWithOwner: string;
      commits: number;
      prs: number;
      issues: number;
      total: number;
      isOwn: boolean;
    };
    ossContributions?: {
      repoCount: number;
      totalContributions: number;
      prsToPopularRepos: number;
    };
  };
  personality: {
    archetype: string;
    title: string;
    emoji: string;
    tagline: string;
    description: string;
    traits: Array<{
      name: string;
      description: string;
      score: number;
      icon: string;
    }>;
    badges: string[];
  };
}

export function generateDemoData(year: number = CURRENT_YEAR): DeveloperData {
  const period = editionWindow(year);
  let random = year * 1009 + 17;
  const calendar = Array.from({ length: (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000 }, (_, i) => {
    const day = new Date(Date.UTC(year, 0, i + 1));
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    const activity = random / 0x100000000;
    const weekday = day.getUTCDay();
    const threshold = weekday === 0 || weekday === 6 ? 0.58 : 0.22;
    const wave = 1 + 0.35 * Math.sin(i / 38) + 0.25 * Math.cos(i / 17);
    return { date: day.toISOString().slice(0, 10), count: activity < threshold ? 0 : Math.max(1, Math.floor(activity ** 2 * wave * 37)) };
  }).filter(day => day.date <= period.through);
  const weekdays: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const months: Record<string, number> = {};
  let longest = 0, streak = 0, total = 0, active = 0;
  for (const day of calendar) {
    const month = day.date.slice(0,7);
    months[month] = (months[month] ?? 0) + day.count;
    weekdays[new Date(day.date).getUTCDay()] += day.count;
    streak = day.count ? streak + 1 : 0;
    longest = Math.max(longest, streak);
    active += Number(day.count > 0); total += day.count;
  }
  const [peakMonth, peakMonthCount] = Object.entries(months).sort((a,b) => b[1]-a[1])[0] ?? [`${year}-01`, 0];
  const [peakDay, busiestDayCount] = Object.entries(weekdays).sort((a,b) => b[1]-a[1])[0];
  const prs = Math.floor(total * 0.13), issues = Math.floor(total * 0.05), reviews = Math.floor(total * 0.16);

  return {
    type: "developer",
    year,
    period,
    sample: true,
    user: {
      login: "octocat",
      name: "The Octocat",
      avatarUrl: "https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png",
      bio: "Building the future, one commit at a time",
      followers: 12500,
      following: 42,
    },
    contributions: {
      total,
      commits: total - prs - issues - reviews,
      pullRequests: prs,
      issues,
      reviews,
      reposContributedTo: 47,
    },
    activity: {
      longestStreak: longest,
      currentStreak: streak,
      busiestDay: ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][Number(peakDay)],
      busiestDayCount,
      calendar,
      peakMonth,
      peakMonthCount,
      totalActiveDays: active,
      totalDays: calendar.length,
      averagePerDay: active ? (total / active).toFixed(1) : "0",
      weekdayDistribution: weekdays,
      monthlyDistribution: months,
    },
    languages: {
      all: [
        { name: "TypeScript", color: "#3178c6", percentage: "42.1", repoCount: 12 },
        { name: "Python", color: "#3572a5", percentage: "28.1", repoCount: 8 },
        { name: "Go", color: "#00add8", percentage: "16.0", repoCount: 5 },
        { name: "Rust", color: "#dea584", percentage: "8.1", repoCount: 3 },
        { name: "JavaScript", color: "#f1e05a", percentage: "5.7", repoCount: 4 },
      ],
      top: { name: "TypeScript", color: "#3178c6", percentage: "42.1" },
      count: 5,
      isPolyglot: true,
      isSpecialist: false,
      topLanguagePercentage: 42.1,
    },
    impact: {
      totalStars: 8934,
      totalForks: 1247,
      repositoryCount: 32,
      mostStarredRepo: {
        name: "awesome-project",
        stars: 4521,
        description: "An awesome open source project",
      },
      mostContributedRepo: {
        name: "awesome-project",
        nameWithOwner: "octocat/awesome-project",
        commits: 847,
        prs: 23,
        issues: 12,
        total: 882,
        isOwn: true,
      },
      ossContributions: {
        repoCount: 15,
        totalContributions: 234,
        prsToPopularRepos: 8,
      },
    },
    personality: {
      archetype: "polyglot-wizard",
      title: "The Polyglot Wizard",
      emoji: "🧙‍♂️",
      tagline: "Master of the coding multiverse",
      description: "You speak fluent code in multiple languages. Barriers? You don't see any.",
      traits: [
        { name: "Language Wizard", description: "5+ languages", score: 92, icon: "🧙" },
        { name: "Streak Demon", description: `${longest} day streak`, score: 85, icon: "🔥" },
        { name: "Superstar", description: "8.9k stars", score: 90, icon: "🌟" },
        { name: "OSS Warrior", description: "15 repos", score: 88, icon: "⚔️" },
      ],
      badges: ["🧙 Polyglot Wizard", "👹 Streak Demon", "🌟 Superstar", "⚔️ OSS Warrior", "🚀 Prolific Shipper"],
    },
  };
}
