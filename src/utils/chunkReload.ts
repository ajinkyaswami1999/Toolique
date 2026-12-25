// Recovery for stale lazy chunks after a deploy.
//
// When a new build is deployed, tabs that still run the previous build ask for
// hashed chunk files that no longer exist, so dynamic import() rejects. A single
// full reload fetches the new index.html and fixes it. A sessionStorage
// timestamp guards against reload loops: if the error comes back within the
// guard window we stop reloading and show an error UI instead.

export const CHUNK_RELOAD_KEY = 'toolique_chunk_reload_at';
export const CHUNK_RELOAD_GUARD_MS = 60_000;

const CHUNK_ERROR_PATTERNS = [
  /Failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /Importing a module script failed/i,
  /Loading (CSS )?chunk [\w-]+ failed/i,
  /Unable to preload CSS/i,
  /'text\/html' is not a valid JavaScript MIME type/i,
];

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const err = error as { name?: unknown; message?: unknown };
  if (err.name === 'ChunkLoadError') return true;
  const message = typeof err.message === 'string' ? err.message : typeof error === 'string' ? error : '';
  return CHUNK_ERROR_PATTERNS.some((re) => re.test(message));
}

export interface ReloadDeps {
  storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  now: () => number;
  reload: () => void;
}

/**
 * Reload once for a chunk error. Returns true if a reload was triggered, false
 * if we already reloaded recently (caller should render an error UI).
 */
export function reloadOnceForChunkError(deps: ReloadDeps): boolean {
  const { storage, now, reload } = deps;
  if (!storage) return false; // can't guard against loops without storage
  let last: number;
  try {
    last = Number(storage.getItem(CHUNK_RELOAD_KEY)) || 0;
  } catch {
    return false;
  }
  const t = now();
  if (last && t - last < CHUNK_RELOAD_GUARD_MS) return false;
  try {
    storage.setItem(CHUNK_RELOAD_KEY, String(t));
  } catch {
    return false;
  }
  reload();
  return true;
}

function browserSessionStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

/** Browser wiring for reloadOnceForChunkError. */
export function tryReloadForChunkError(): boolean {
  if (typeof window === 'undefined') return false;
  return reloadOnceForChunkError({
    storage: browserSessionStorage(),
    now: () => Date.now(),
    reload: () => window.location.reload(),
  });
}
