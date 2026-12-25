// Pure helpers for the visitor's local library (favorites + recently used).
// Kept free of DOM/storage access so they can be unit-tested in node.

export const FAVORITES_STORAGE_KEY = 'toolique_favorites';
export const RECENT_STORAGE_KEY = 'toolique_recent_history';
export const MAX_RECENT_TOOLS = 30;

export interface RecentToolItem {
  id: string;
  name: string;
  category: string;
  slug: string;
  icon?: string;
  shortDescription?: string;
  lastVisited: number;
}

/** Unique, non-empty string ids, order preserved. Anything else → []. */
export function normalizeFavoriteIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const v of value) {
    if (typeof v !== 'string') continue;
    const id = v.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

export function parseFavoriteIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    return normalizeFavoriteIds(JSON.parse(raw));
  } catch {
    return [];
  }
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

/**
 * Validate a recent-history list: drops entries without id/slug/name/category
 * (e.g. legacy rows written without an id), coerces lastVisited to a number,
 * de-duplicates by id and slug (newest wins), sorts newest first and caps it.
 */
export function normalizeRecentList(value: unknown, max = MAX_RECENT_TOOLS): RecentToolItem[] {
  if (!Array.isArray(value)) return [];
  const items: RecentToolItem[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    if (!isNonEmptyString(r.id) || !isNonEmptyString(r.slug) || !isNonEmptyString(r.name) || !isNonEmptyString(r.category)) {
      continue;
    }
    const lastVisited = typeof r.lastVisited === 'number' && Number.isFinite(r.lastVisited) ? r.lastVisited : 0;
    items.push({
      id: r.id,
      name: r.name,
      category: r.category,
      slug: r.slug,
      icon: typeof r.icon === 'string' ? r.icon : undefined,
      shortDescription: typeof r.shortDescription === 'string' ? r.shortDescription : undefined,
      lastVisited,
    });
  }
  // Stable sort newest first, then keep the first occurrence of each id/slug.
  items.sort((a, b) => b.lastVisited - a.lastVisited);
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const out: RecentToolItem[] = [];
  for (const item of items) {
    if (seenIds.has(item.id) || seenSlugs.has(item.slug)) continue;
    seenIds.add(item.id);
    seenSlugs.add(item.slug);
    out.push(item);
    if (out.length >= max) break;
  }
  return out;
}

export function parseRecentList(raw: string | null): RecentToolItem[] {
  if (!raw) return [];
  try {
    return normalizeRecentList(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function toggleId(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}
