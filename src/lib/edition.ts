export const CURRENT_YEAR = 2026;
export const EDITIONS = [CURRENT_YEAR, 2025] as const;

export function parseEdition(value: string | null) {
  return value === null ? CURRENT_YEAR : EDITIONS.find(year => String(year) === value);
}

export function editionWindow(year: number, now = new Date()) {
  const from = `${year}-01-01T00:00:00Z`;
  const end = new Date(Date.UTC(year + 1, 0, 1) - 1_000);
  const to = new Date(Math.min(now.getTime(), end.getTime())).toISOString();
  return { from, to, isYearToDate: now < end, through: to.slice(0, 10) };
}

export const validOwner = (value: string) => /^(?!-)[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(value);
export const validRepo = (value: string) => /^[a-z0-9_.-]{1,100}$/i.test(value) && value !== "." && value !== "..";

export function parseTarget(value: string, mode: "user" | "project") {
  let path = value.trim();
  if (/^(https?:\/\/|(?:www\.)?github\.com\/)/i.test(path)) {
    try {
      const url = new URL(/^https?:\/\//i.test(path) ? path : `https://${path}`);
      if (url.hostname !== "github.com" && url.hostname !== "www.github.com") return null;
      if (url.username || url.password || url.port) return null;
      path = url.pathname;
    } catch {
      return null;
    }
  }
  const [owner = "", repo = "", ...rest] = path.replace(/^\/+|\/+$/g, "").replace(/^@/, "").split("/");
  if (!validOwner(owner) || rest.length) return null;
  if (mode === "user") return repo ? null : owner;
  const name = repo.replace(/\.git$/i, "");
  return validRepo(name) ? `${owner}/${name}` : null;
}
