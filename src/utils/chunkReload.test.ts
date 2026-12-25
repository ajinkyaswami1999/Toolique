import { describe, it, expect, vi } from 'vitest';
import { isChunkLoadError, reloadOnceForChunkError, CHUNK_RELOAD_KEY, CHUNK_RELOAD_GUARD_MS } from './chunkReload';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
    data,
  };
}

describe('isChunkLoadError', () => {
  it('recognises browser dynamic-import failures', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://x/assets/a.js'))).toBe(true);
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module'))).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError({ name: 'ChunkLoadError', message: '' })).toBe(true);
    expect(isChunkLoadError(new Error('Unable to preload CSS for /assets/x.css'))).toBe(true);
  });
  it('ignores ordinary errors', () => {
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });
});

describe('reloadOnceForChunkError', () => {
  it('reloads the first time and records the timestamp', () => {
    const storage = memoryStorage();
    const reload = vi.fn();
    expect(reloadOnceForChunkError({ storage, now: () => 1000, reload })).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
    expect(storage.data[CHUNK_RELOAD_KEY]).toBe('1000');
  });
  it('does not reload again inside the guard window', () => {
    const storage = memoryStorage({ [CHUNK_RELOAD_KEY]: '1000' });
    const reload = vi.fn();
    expect(reloadOnceForChunkError({ storage, now: () => 1000 + CHUNK_RELOAD_GUARD_MS - 1, reload })).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
  it('allows a new reload after the guard window (e.g. a later deploy)', () => {
    const storage = memoryStorage({ [CHUNK_RELOAD_KEY]: '1000' });
    const reload = vi.fn();
    expect(reloadOnceForChunkError({ storage, now: () => 1000 + CHUNK_RELOAD_GUARD_MS + 1, reload })).toBe(true);
  });
  it('never reloads without storage (cannot guard loops)', () => {
    const reload = vi.fn();
    expect(reloadOnceForChunkError({ storage: null, now: () => 1, reload })).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
