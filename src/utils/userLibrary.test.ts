import { describe, it, expect } from 'vitest';
import {
  normalizeFavoriteIds,
  parseFavoriteIds,
  normalizeRecentList,
  parseRecentList,
  toggleId,
} from './userLibrary';

describe('favorites normalisation', () => {
  it('keeps unique non-empty strings in order', () => {
    expect(normalizeFavoriteIds(['A', 'B', 'A', '', 3, null, ' C '])).toEqual(['A', 'B', 'C']);
  });
  it('returns [] for non-arrays and bad JSON', () => {
    expect(normalizeFavoriteIds({ a: 1 })).toEqual([]);
    expect(parseFavoriteIds('not json')).toEqual([]);
    expect(parseFavoriteIds(null)).toEqual([]);
    expect(parseFavoriteIds('["X","X"]')).toEqual(['X']);
  });
  it('toggles ids', () => {
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b']);
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b']);
  });
});

describe('recent history normalisation', () => {
  const base = { name: 'GST', category: 'finance', slug: 'gst-calculator' };

  it('drops legacy rows without an id and malformed rows', () => {
    const list = normalizeRecentList([
      { ...base, type: 'Tool Used', timestamp: 'Just now', link: '/x' }, // legacy, no id
      'junk',
      null,
      { id: 'EMI', name: 'EMI', category: 'finance', slug: 'emi-calculator', lastVisited: 5 },
    ]);
    expect(list.map((r) => r.id)).toEqual(['EMI']);
  });

  it('sorts newest first, dedupes by id and slug, and caps length', () => {
    const list = normalizeRecentList(
      [
        { id: 'A', ...base, lastVisited: 1 },
        { id: 'A', ...base, lastVisited: 9 },
        { id: 'B', name: 'B', category: 'x', slug: 'b', lastVisited: 5 },
        { id: 'C', name: 'C', category: 'x', slug: 'c', lastVisited: 'later' },
      ],
      2,
    );
    expect(list.map((r) => [r.id, r.lastVisited])).toEqual([
      ['A', 9],
      ['B', 5],
    ]);
  });

  it('parses raw JSON safely', () => {
    expect(parseRecentList('{')).toEqual([]);
    expect(parseRecentList(JSON.stringify([{ id: 'A', ...base, lastVisited: 2 }]))[0].id).toBe('A');
  });
});
