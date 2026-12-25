// Local persistence for notes, favorites and recently used tools.
//
// Favorites and recent history have ONE source of truth: localStorage (sync,
// shared across tabs, readable during render). IndexedDB is only a write-through
// mirror (and a one-time migration source when localStorage is empty). Every
// change goes through the functions below, which notify same-tab listeners via
// custom events; other tabs are notified through the native `storage` event,
// which we re-broadcast as the same custom events.
import {
  FAVORITES_STORAGE_KEY,
  RECENT_STORAGE_KEY,
  MAX_RECENT_TOOLS,
  normalizeFavoriteIds,
  normalizeRecentList,
  parseFavoriteIds,
  parseRecentList,
  toggleId,
  type RecentToolItem,
} from './userLibrary';

export type { RecentToolItem };

const DB_NAME = 'toolique_local_db';
const DB_VERSION = 2;
const STORE_NOTES = 'notes';
const STORE_FAVORITES = 'favorites';
const STORE_RECENT = 'recent_tools';

/** Fired (window) whenever the favorites list changes. detail: string[] */
export const FAVORITES_EVENT = 'toolique_favorites_updated';
/** Legacy event name still listened to by some widgets. */
const LEGACY_FAVORITE_EVENT = 'toolique_favorite_toggle';
/** Fired (window) whenever recent history changes. detail: RecentToolItem[] */
export const RECENT_EVENT = 'toolique_recent_updated';
/** Legacy event name still listened to by some widgets. */
const LEGACY_RECENT_EVENT = 'toolique_tool_used';

// Cached Singleton DB Promise for connection pooling
let dbPromise: Promise<IDBDatabase> | null = null;

// Open IndexedDB safely with connection caching
function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      dbPromise = null;
      reject(new Error('IndexedDB not supported in this environment'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NOTES)) {
        db.createObjectStore(STORE_NOTES, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_FAVORITES)) {
        db.createObjectStore(STORE_FAVORITES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_RECENT)) {
        db.createObjectStore(STORE_RECENT, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onclose = () => {
        dbPromise = null;
      };
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

function safeGetItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked (privacy mode / sandboxed iframe)
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // quota exceeded or storage blocked: in-memory state still updates
  }
}

function emit(name: string, detail?: unknown): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

/** Replace the full contents of an object store (best effort, async). */
async function mirrorToStore<T>(storeName: string, rows: T[]): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      rows.forEach((row) => store.put(row));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // IndexedDB unavailable: localStorage remains the source of truth
  }
}

async function readStore<T>(storeName: string): Promise<T[]> {
  try {
    const db = await openDB();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

// ----------------------------------------------------
// NOTES STORAGE (IndexedDB with localStorage Fallback)
// ----------------------------------------------------

export async function saveNoteToDB(key: string, content: string): Promise<void> {
  // Always backup to localStorage for instant synchronous fallback
  safeSetItem(`toolique_note_${key}`, content);

  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NOTES, 'readwrite');
      const store = tx.objectStore(STORE_NOTES);
      store.put({ key, content, updatedAt: Date.now() });

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Graceful fallback to localStorage already handled
  }
}

export async function getNoteFromDB(key: string): Promise<string | null> {
  try {
    const db = await openDB();
    const result = await new Promise<{ key: string; content: string } | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NOTES, 'readonly');
      const store = tx.objectStore(STORE_NOTES);
      const req = store.get(key);

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    if (result && typeof result.content === 'string') {
      return result.content;
    }
  } catch {
    // fall through to localStorage
  }

  return safeGetItem(`toolique_note_${key}`);
}

// ----------------------------------------------------
// FAVORITES (single source of truth)
// ----------------------------------------------------

const EMPTY_IDS: string[] = [];
let favRawCache: string | null | undefined;
let favCache: string[] = EMPTY_IDS;

/** Current favorite tool ids (stable reference until the list changes). */
export function getFavoriteIds(): string[] {
  const raw = safeGetItem(FAVORITES_STORAGE_KEY);
  if (raw !== favRawCache) {
    favRawCache = raw;
    favCache = parseFavoriteIds(raw);
  }
  return favCache;
}

export function getServerFavoriteIds(): string[] {
  return EMPTY_IDS;
}

export function isFavoriteId(id: string): boolean {
  return getFavoriteIds().includes(id);
}

/** Replace the favorites list. Notifies every listener in this and other tabs. */
export function setFavoriteIds(ids: unknown): string[] {
  const unique = normalizeFavoriteIds(ids);
  const raw = JSON.stringify(unique);
  safeSetItem(FAVORITES_STORAGE_KEY, raw);
  favRawCache = safeGetItem(FAVORITES_STORAGE_KEY) ?? raw;
  favCache = unique;
  emit(FAVORITES_EVENT, unique);
  emit(LEGACY_FAVORITE_EVENT, unique);
  void mirrorToStore(STORE_FAVORITES, unique.map((id) => ({ id, addedAt: Date.now() })));
  return unique;
}

export function toggleFavorite(id: string): string[] {
  return setFavoriteIds(toggleId(getFavoriteIds(), id));
}

/** Subscribe to favorites changes (same tab + cross-tab). Returns unsubscribe. */
export function subscribeFavorites(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(FAVORITES_EVENT, callback);
  return () => window.removeEventListener(FAVORITES_EVENT, callback);
}

/** Async accessor kept for existing callers; migrates legacy IndexedDB data once. */
export async function getFavoritesFromDB(): Promise<string[]> {
  if (safeGetItem(FAVORITES_STORAGE_KEY) === null) {
    const rows = await readStore<{ id: string }>(STORE_FAVORITES);
    const migrated = normalizeFavoriteIds(rows.map((r) => r?.id));
    if (migrated.length > 0) return setFavoriteIds(migrated);
  }
  return getFavoriteIds();
}

export async function saveFavoritesToDB(ids: string[]): Promise<void> {
  setFavoriteIds(ids);
}

export async function toggleFavoriteInDB(id: string): Promise<string[]> {
  return toggleFavorite(id);
}

// ----------------------------------------------------
// RECENTLY USED TOOLS (single source of truth)
// ----------------------------------------------------

const EMPTY_RECENT: RecentToolItem[] = [];
let recentRawCache: string | null | undefined;
let recentCache: RecentToolItem[] = EMPTY_RECENT;

export function getRecentTools(): RecentToolItem[] {
  const raw = safeGetItem(RECENT_STORAGE_KEY);
  if (raw !== recentRawCache) {
    recentRawCache = raw;
    recentCache = parseRecentList(raw);
  }
  return recentCache;
}

export function getServerRecentTools(): RecentToolItem[] {
  return EMPTY_RECENT;
}

/** Replace the full recent-history list (validated). */
export function setRecentTools(list: unknown): RecentToolItem[] {
  const clean = normalizeRecentList(list, MAX_RECENT_TOOLS);
  const raw = JSON.stringify(clean);
  safeSetItem(RECENT_STORAGE_KEY, raw);
  recentRawCache = safeGetItem(RECENT_STORAGE_KEY) ?? raw;
  recentCache = clean;
  emit(RECENT_EVENT, clean);
  emit(LEGACY_RECENT_EVENT, clean);
  void mirrorToStore(STORE_RECENT, clean);
  return clean;
}

export function subscribeRecentTools(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(RECENT_EVENT, callback);
  return () => window.removeEventListener(RECENT_EVENT, callback);
}

export async function saveRecentlyUsedTool(tool: {
  id: string;
  name: string;
  category: string;
  slug: string;
  icon?: string;
  shortDescription?: string;
}): Promise<void> {
  if (!tool || !tool.id) return;

  const item: RecentToolItem = {
    id: tool.id,
    name: tool.name,
    category: tool.category,
    slug: tool.slug,
    icon: tool.icon,
    shortDescription: tool.shortDescription,
    lastVisited: Date.now(),
  };
  setRecentTools([item, ...getRecentTools()]);
}

export async function getRecentlyUsedToolsFromDB(): Promise<RecentToolItem[]> {
  if (safeGetItem(RECENT_STORAGE_KEY) === null) {
    const rows = await readStore<RecentToolItem>(STORE_RECENT);
    const migrated = normalizeRecentList(rows);
    if (migrated.length > 0) return setRecentTools(migrated);
  }
  return getRecentTools();
}

export async function clearRecentlyUsedToolsFromDB(): Promise<void> {
  setRecentTools([]);
}

// ----------------------------------------------------
// CROSS-TAB SYNC
// ----------------------------------------------------

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event: StorageEvent) => {
    // key === null means localStorage.clear() in another tab
    if (event.key === FAVORITES_STORAGE_KEY || event.key === null) {
      const ids = getFavoriteIds();
      emit(FAVORITES_EVENT, ids);
      emit(LEGACY_FAVORITE_EVENT, ids);
    }
    if (event.key === RECENT_STORAGE_KEY || event.key === null) {
      const list = getRecentTools();
      emit(RECENT_EVENT, list);
      emit(LEGACY_RECENT_EVENT, list);
    }
  });
}

export function formatRelativeTime(timestamp: number): string {
  if (!timestamp) return 'Recently';
  const now = Date.now();
  const diffMs = now - timestamp;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSec < 45) return 'Just now';
  if (diffMin < 60) return `${diffMin} min ago`;
  if (diffHours === 1) return '1 hour ago';
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return new Date(timestamp).toLocaleDateString();
}
