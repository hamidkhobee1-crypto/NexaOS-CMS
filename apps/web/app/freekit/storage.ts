// Client-side local storage for FreeKit personal features (recents + favorites).
// Data never leaves the browser.
const RECENTS_KEY = "fk_recent_tools";
const FAVORITES_KEY = "fk_favorites";
const MAX_RECENTS = 6;

function readList(key: string): string[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && /^[a-z0-9-]{2,64}$/.test(item)).slice(0, 24);
  } catch { return []; }
}

function writeList(key: string, items: string[]): void {
  if (typeof localStorage === "undefined") return;
  try { localStorage.setItem(key, JSON.stringify(items)); } catch { /* storage unavailable */ }
}

export function readRecentTools(): string[] {
  return readList(RECENTS_KEY).slice(0, MAX_RECENTS);
}

export function pushRecentTool(slug: string): void {
  if (!/^[a-z0-9-]{2,64}$/.test(slug)) return;
  const next = [slug, ...readList(RECENTS_KEY).filter((item) => item !== slug)].slice(0, MAX_RECENTS);
  writeList(RECENTS_KEY, next);
}

export function readFavorites(): string[] {
  return readList(FAVORITES_KEY);
}

export function isFavorite(slug: string): boolean {
  return readFavorites().includes(slug);
}

/** Toggles a favorite; returns the new state. */
export function toggleFavorite(slug: string): boolean {
  const current = readFavorites();
  const next = current.includes(slug) ? current.filter((item) => item !== slug) : [slug, ...current].slice(0, 24);
  writeList(FAVORITES_KEY, next);
  return next.includes(slug);
}

export function clearLocalData(): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(RECENTS_KEY);
    localStorage.removeItem(FAVORITES_KEY);
  } catch { /* storage unavailable */ }
}
