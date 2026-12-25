/**
 * Date-of-birth comparison for KYC name/DOB matching.
 * Accepted formats: DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, or YYYY (year of birth only).
 */
export interface ParsedDob {
  year: number;
  month?: number;
  day?: number;
}

export type DobMatchKind = 'match' | 'partial' | 'possible_swap' | 'mismatch' | 'invalid';

export interface DobMatchResult {
  kind: DobMatchKind;
  score: number;
  diagnosis: string;
}

function validDay(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1) return false;
  return d <= new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function parseDob(input: string): ParsedDob | null {
  const s = input.trim();
  let m: RegExpExecArray | null;
  if ((m = /^(\d{4})$/.exec(s))) return { year: Number(m[1]) };
  if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s))) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    return validDay(y, mo, d) ? { year: y, month: mo, day: d } : null;
  }
  if ((m = /^(\d{2})[-/](\d{2})[-/](\d{4})$/.exec(s))) {
    const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
    return validDay(y, mo, d) ? { year: y, month: mo, day: d } : null;
  }
  return null;
}

export function compareDob(a: string, b: string): DobMatchResult {
  const p1 = parseDob(a);
  const p2 = parseDob(b);
  if (!p1 || !p2) {
    return { kind: 'invalid', score: 0, diagnosis: 'Unrecognised or invalid date (use DD-MM-YYYY, YYYY-MM-DD or YYYY)' };
  }
  if (p1.year !== p2.year) {
    return { kind: 'mismatch', score: 0, diagnosis: 'Year of birth differs' };
  }
  const full1 = p1.month !== undefined;
  const full2 = p2.month !== undefined;
  if (!full1 || !full2) {
    if (!full1 && !full2) {
      return { kind: 'partial', score: 60, diagnosis: 'Only year of birth available on both records - partial match, verify full DOB' };
    }
    return { kind: 'partial', score: 60, diagnosis: 'One record has year of birth only - partial match, verify full DOB' };
  }
  if (p1.month === p2.month && p1.day === p2.day) {
    return { kind: 'match', score: 100, diagnosis: 'Exact date match' };
  }
  if (p1.month === p2.day && p1.day === p2.month) {
    return { kind: 'possible_swap', score: 40, diagnosis: 'Day and month appear swapped - possible data entry error, needs manual review' };
  }
  return { kind: 'mismatch', score: 0, diagnosis: 'Same year but different day/month - mismatch' };
}
