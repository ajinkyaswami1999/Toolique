import { describe, expect, it } from 'vitest';
import { addMonths, diffYMD, parseISODate, todayISO } from './dates';
import { escapeHtml } from './escapeHtml';

const d = (s: string) => {
  const p = parseISODate(s);
  if (!p) throw new Error(`bad date ${s}`);
  return p;
};

describe('dates', () => {
  it('rejects invalid dates', () => {
    expect(parseISODate('2025-02-29')).toBeNull();
    expect(parseISODate('2024-02-29')).not.toBeNull();
    expect(parseISODate('2024-13-01')).toBeNull();
  });

  it('computes y/m/d without negative days', () => {
    expect(diffYMD(d('2024-01-31'), d('2024-03-01'))).toMatchObject({ years: 0, months: 1, days: 1, totalDays: 30 });
    expect(diffYMD(d('2020-05-15'), d('2025-05-14'))).toMatchObject({ years: 4, months: 11, days: 29 });
    expect(diffYMD(d('2023-01-31'), d('2023-02-28'))).toMatchObject({ years: 0, months: 1, days: 0 });
  });

  it('handles reversed ranges and inclusive counting', () => {
    const r = diffYMD(d('2025-03-10'), d('2025-03-01'));
    expect(r.negative).toBe(true);
    expect(r.days).toBe(9);
    expect(diffYMD(d('2025-01-01'), d('2025-12-31'), true)).toMatchObject({ years: 1, months: 0, days: 0, totalDays: 365 });
  });

  it('clamps month addition', () => {
    expect(addMonths(d('2024-01-31'), 1)).toEqual({ year: 2024, month: 2, day: 29 });
    expect(addMonths(d('2024-11-30'), 3)).toEqual({ year: 2025, month: 2, day: 28 });
  });

  it('gives today in IST', () => {
    // 2026-12-24T20:00Z is already 25 Dec in India.
    expect(todayISO('Asia/Kolkata', new Date('2026-12-24T20:00:00Z'))).toBe('2026-12-25');
  });
});

describe('escapeHtml', () => {
  it('escapes markup characters', () => {
    expect(escapeHtml('<img src=x onerror="a">&\'')).toBe('&lt;img src=x onerror=&quot;a&quot;&gt;&amp;&#39;');
    expect(escapeHtml(null)).toBe('');
  });
});
