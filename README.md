# GitHub Wrapped 2026

A year in public GitHub activity, told as a chapter-by-chapter story. Built by Saiyam Pathak and Kubesimplify. This is an independent project, not an official GitHub product.

- Choose a **developer** or a **repository**, then paste a handle, repo slug, or direct GitHub URL.
- The **2026 edition** shows activity through the current UTC date. The **2025 archive** uses the full calendar year.
- The story is drawn with one set of squares that rearranges for every chapter. For a developer each square is a day of the year; for a repository the squares are shared between months in proportion to commits. Hover or tap a square for its details. With reduced motion the squares crossfade instead of flying.
- Open the share studio in the final chapter. Share the full story or save a square (1080 × 1080) or portrait (1080 × 1920) card in one of four layouts (Grid, Headline, Calendar, Work) and five colours. The caption carries the rule-based hook and tagline chosen from each story’s own activity. Partial commit history is labeled, and nothing claims a rank or percentile. No AI services, model calls, or external music assets are used.
- The carousel ZIP includes four numbered PNGs, a caption, and the story link. Supported browsers can render a 16-second vertical reel with an optional original synth soundtrack directly in the tab, with no screen sharing, microphone, or upload. Keep the tab active while it renders. Soundtrack exports use H.264/AAC MP4 where supported and WebM otherwise; switch off music to try the browser’s silent MP4 path. On browsers that support file sharing, choose Share or save video to open the device’s share sheet. A direct download and an open-video link remain available.
- The explicitly labeled samples work without a GitHub token. Octocat’s real recap is not replaced by sample data.

The interface and exports use [Mona Sans](https://github.com/github/mona-sans), self-hosted under the SIL Open Font License (`public/fonts/MONA-SANS-LICENSE.txt`).

## Run locally

Use Node.js 24 LTS.

```sh
git clone https://github.com/saiyam1814/github-wrapped.git
cd github-wrapped
npm ci
npm run dev
```

To fetch live data, set `GITHUB_TOKEN` in `.env.local` or the hosting environment. Use a dedicated server-side token with public, read-only access and no private repository or organization access. For a classic token, leave the `repo` scope unchecked. Never put the token in a browser or a `NEXT_PUBLIC_` variable. The samples require no token.
Set `SITE_URL` to the production origin for correct shared link previews; Vercel preview builds can use `VERCEL_URL` automatically.

```sh
npm test
npm run build
npm run test:routes
```

## What the data means

- GitHub contribution dates use UTC. The public profile calendar can include anonymized private counts a profile owner has configured GitHub to show. Private repo identities are never rendered by the app. A language label describes the dominant public repositories sampled, not individual changed files.
- Repository commit activity is for the default branch. Monthly bars and contributor lists use up to 1,200 commits; the chart labels partial coverage. Star and fork counts in a year describe currently visible records and are marked unavailable when the scan cannot establish a complete count. These are not net growth.
- Release asset download counts are cumulative for assets attached to releases published in the selected year, not downloads during that year. External package registries are not counted.
- Real results need the server-side GitHub token and are subject to GitHub availability and rate limits. No GitHub login is required for visitors.

## Next releases

Before promoting the app to a wide audience, test live data against a small profile, a quiet repo, and a popular repo with bounded scans. Set request throttling and daily GitHub rate-limit budgets in the deployment. Prioritize a fair same-date 2025-versus-2026 comparison next, followed by credible first-time milestones and maintainer thank-you cards. Add time-based claims only when their source can actually support them.
