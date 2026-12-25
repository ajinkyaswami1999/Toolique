/** Pure comparison helpers for Academy answer checking. */

export type ResultRow = Record<string, unknown>;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Set) && !(value instanceof Map);
}

/**
 * Structural equality that ignores object key order. Arrays are compared in
 * order; Sets and Maps by content. NaN equals NaN.
 */
export function valuesEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, i) => valuesEqual(item, b[i]));
  }
  if (a instanceof Set || b instanceof Set) {
    if (!(a instanceof Set) || !(b instanceof Set) || a.size !== b.size) return false;
    const rest = Array.from(b);
    return Array.from(a).every((item) => {
      const idx = rest.findIndex((other) => valuesEqual(item, other));
      if (idx === -1) return false;
      rest.splice(idx, 1);
      return true;
    });
  }
  if (a instanceof Map || b instanceof Map) {
    if (!(a instanceof Map) || !(b instanceof Map)) return false;
    return valuesEqual(Object.fromEntries(a), Object.fromEntries(b));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key) => Object.prototype.hasOwnProperty.call(b, key) && valuesEqual(a[key], b[key]));
  }
  return false;
}

/** Column names of a row, lower-cased and sorted, so column order and case don't matter. */
export function columnSet(row: ResultRow | undefined): string[] {
  return Object.keys(row ?? {}).map((c) => c.toLowerCase()).sort();
}

/** Re-key a row by lower-cased column name. */
export function normalizeRow(row: ResultRow): ResultRow {
  const out: ResultRow = {};
  for (const [key, value] of Object.entries(row)) out[key.toLowerCase()] = value;
  return out;
}

/** Stable string key for a normalized row (keys sorted) used to sort rows when order is ignored. */
function rowSortKey(row: ResultRow): string {
  return JSON.stringify(
    Object.keys(row)
      .sort()
      .map((k) => [k, row[k]]),
  );
}

/**
 * Compare two SQL result sets by column name (not position).
 * With ignoreOrder, rows are compared as a multiset.
 */
export function rowsMatch(userRows: ResultRow[], expectedRows: ResultRow[], ignoreOrder = false): boolean {
  if (userRows.length !== expectedRows.length) return false;
  let user = userRows.map(normalizeRow);
  let expected = expectedRows.map(normalizeRow);
  if (ignoreOrder) {
    user = [...user].sort((x, y) => rowSortKey(x).localeCompare(rowSortKey(y)));
    expected = [...expected].sort((x, y) => rowSortKey(x).localeCompare(rowSortKey(y)));
  }
  return user.every((row, i) => valuesEqual(row, expected[i]));
}
