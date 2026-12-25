/**
 * Shared calendar-date helpers. All functions work on plain calendar dates
 * (no time-of-day), so results do not shift with the visitor's timezone or DST.
 */

export interface CalendarDate {
  year: number;
  month: number; // 1-12
  day: number;
}

export interface YmdDiff {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  /** true when `to` is earlier than `from` (the parts are then absolute values). */
  negative: boolean;
}

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseISODate(iso: string): CalendarDate | null {
  const m = ISO_RE.exec(iso.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function formatISODate(d: CalendarDate): string {
  return `${String(d.year).padStart(4, '0')}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Days since 1970-01-01 for a calendar date (UTC arithmetic, DST-proof). */
export function toDayNumber(d: CalendarDate): number {
  return Math.round(Date.UTC(d.year, d.month - 1, d.day) / 86_400_000);
}

export function fromDayNumber(n: number): CalendarDate {
  const dt = new Date(n * 86_400_000);
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1, day: dt.getUTCDate() };
}

/** Today's calendar date in a given IANA timezone (default India Standard Time). */
export function todayInTimeZone(timeZone = 'Asia/Kolkata', now: Date = new Date()): CalendarDate {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

/** Today's date as YYYY-MM-DD in IST (or another timezone). */
export function todayISO(timeZone = 'Asia/Kolkata', now: Date = new Date()): string {
  return formatISODate(todayInTimeZone(timeZone, now));
}

function compare(a: CalendarDate, b: CalendarDate): number {
  return toDayNumber(a) - toDayNumber(b);
}

/**
 * Difference between two calendar dates in years, months and days.
 * Never returns negative parts: if `to` < `from` the dates are swapped and
 * `negative` is set. Month-end anchoring: Jan 31 + 1 month = Feb 28/29, so Jan 31 -> Feb 28 (2023) is 1 month 0 days.
 * `inclusive` adds one day (counts both the start and end date).
 */
export function diffYMD(from: CalendarDate, to: CalendarDate, inclusive = false): YmdDiff {
  const negative = compare(to, from) < 0;
  const start = negative ? to : from;
  let end = negative ? from : to;
  if (inclusive) end = fromDayNumber(toDayNumber(end) + 1);

  // Anchor: add whole months to the start (clamped to month length), then count leftover days.
  let totalMonths = (end.year - start.year) * 12 + (end.month - start.month);
  if (compare(addMonths(start, totalMonths), end) > 0) totalMonths -= 1;
  const days = toDayNumber(end) - toDayNumber(addMonths(start, totalMonths));
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  return {
    years,
    months,
    days,
    totalDays: toDayNumber(end) - toDayNumber(start),
    negative,
  };
}

/** Add days to a calendar date. */
export function addDays(d: CalendarDate, days: number): CalendarDate {
  return fromDayNumber(toDayNumber(d) + days);
}

/** Add months, clamping the day to the target month's length (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(d: CalendarDate, months: number): CalendarDate {
  const index = d.year * 12 + (d.month - 1) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return { year, month, day: Math.min(d.day, daysInMonth(year, month)) };
}
