import { describe, expect, it } from 'vitest';
import { columnSet, rowsMatch, valuesEqual } from './resultCompare';

describe('valuesEqual', () => {
  it('ignores object key order', () => {
    expect(valuesEqual({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1 })).toBe(true);
    expect(valuesEqual({ a: 1 }, { a: 1, b: undefined })).toBe(false);
  });

  it('keeps array order and compares sets by content', () => {
    expect(valuesEqual([1, 2], [2, 1])).toBe(false);
    expect(valuesEqual(new Set([1, 2]), new Set([2, 1]))).toBe(true);
    expect(valuesEqual(NaN, NaN)).toBe(true);
    expect(valuesEqual(1, '1')).toBe(false);
  });
});

describe('rowsMatch', () => {
  const expected = [
    { id: 1, name: 'Asha' },
    { id: 2, name: 'Ravi' },
  ];

  it('matches regardless of column order and column-name case', () => {
    expect(rowsMatch([{ name: 'Asha', id: 1 }, { NAME: 'Ravi', ID: 2 }], expected)).toBe(true);
  });

  it('respects row order unless ignoreOrder is set', () => {
    const swapped = [expected[1], expected[0]];
    expect(rowsMatch(swapped, expected)).toBe(false);
    expect(rowsMatch(swapped, expected, true)).toBe(true);
  });

  it('detects value and length differences', () => {
    expect(rowsMatch([{ id: 1, name: 'Asha' }], expected)).toBe(false);
    expect(rowsMatch([{ id: 1, name: 'Asha' }, { id: 2, name: 'Ravii' }], expected, true)).toBe(false);
  });

  it('builds case-insensitive column sets', () => {
    expect(columnSet({ Name: 1, id: 2 })).toEqual(['id', 'name']);
  });
});
