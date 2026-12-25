/**
 * Shared detection and masking of Indian PII in free text.
 *
 * Detection runs in priority order and never lets two findings overlap, so a
 * 16-digit card number or Aadhaar VID is matched before the 12-digit Aadhaar
 * pattern can "half-mask" it.
 */

const VERHOEFF_D: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

const VERHOEFF_P: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

/** Verhoeff checksum (used by Aadhaar numbers and Aadhaar VIDs). */
export function verhoeffValid(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false;
  let c = 0;
  const arr = digits.split('').map(Number).reverse();
  for (let i = 0; i < arr.length; i++) c = VERHOEFF_D[c][VERHOEFF_P[i % 8][arr[i]]];
  return c === 0;
}

/** Luhn checksum (payment cards). */
export function luhnValid(digits: string): boolean {
  if (!/^\d{12,19}$/.test(digits)) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

/** Aadhaar number: 12 digits, first digit 2-9, valid Verhoeff checksum. */
export function isValidAadhaar(digits: string): boolean {
  return /^[2-9]\d{11}$/.test(digits) && verhoeffValid(digits);
}

export type PIIType = 'email' | 'card' | 'vid' | 'aadhaar' | 'pan' | 'passport' | 'voter' | 'phone';

export interface PIIMatch {
  type: PIIType;
  start: number;
  end: number;
  raw: string;
  /** Digits only, for numeric identifiers. */
  digits: string;
  /** Whether the checksum (Verhoeff / Luhn) validated, when applicable. */
  checksumValid?: boolean;
}

const NB = '(?<![\\dA-Za-z])'; // not preceded by an alphanumeric
const NA = '(?![\\dA-Za-z])'; // not followed by an alphanumeric
const SEP = '[\\s-]?';

const PATTERNS: { type: PIIType | 'sixteen' | 'longcard'; re: RegExp }[] = [
  { type: 'email', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  // 16 digits in 4 groups: card or Aadhaar VID
  { type: 'sixteen', re: new RegExp(`${NB}\\d{4}${SEP}\\d{4}${SEP}\\d{4}${SEP}\\d{4}(?![\\d])(?![\\s-]\\d)`, 'g') },
  // Other card lengths (13-19 contiguous digits), only if Luhn-valid
  { type: 'longcard', re: new RegExp(`${NB}\\d{13,19}(?!\\d)`, 'g') },
  { type: 'aadhaar', re: new RegExp(`${NB}(?<![\\d][\\s-])[2-9]\\d{3}${SEP}\\d{4}${SEP}\\d{4}(?!\\d)(?![\\s-]\\d)`, 'g') },
  { type: 'pan', re: new RegExp(`${NB}[A-Z]{5}\\d{4}[A-Z]${NA}`, 'g') },
  { type: 'voter', re: new RegExp(`${NB}[A-Z]{3}\\d{7}${NA}`, 'g') },
  { type: 'passport', re: new RegExp(`${NB}[A-PR-WY][1-9]\\d{6}${NA}`, 'g') },
  { type: 'phone', re: new RegExp(`(?<![\\d+])(?:\\+91${SEP}|0)?[6-9]\\d{4}${SEP}\\d{5}(?!\\d)`, 'g') },
];

/** Find non-overlapping PII matches in priority order, sorted by position. */
export function findIndianPII(text: string): PIIMatch[] {
  const accepted: PIIMatch[] = [];
  const overlaps = (s: number, e: number) => accepted.some((m) => s < m.end && e > m.start);

  for (const { type, re } of PATTERNS) {
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) {
      const start = m.index ?? 0;
      const end = start + m[0].length;
      if (overlaps(start, end)) continue;
      const digits = m[0].replace(/\D/g, '');
      let finalType: PIIType;
      let checksumValid: boolean | undefined;

      if (type === 'sixteen') {
        if (luhnValid(digits)) {
          finalType = 'card';
          checksumValid = true;
        } else if (verhoeffValid(digits)) {
          finalType = 'vid';
          checksumValid = true;
        } else {
          // Unknown 16-digit number: mask as a card number to be safe.
          finalType = 'card';
          checksumValid = false;
        }
      } else if (type === 'longcard') {
        if (!luhnValid(digits)) continue;
        finalType = 'card';
        checksumValid = true;
      } else if (type === 'aadhaar') {
        finalType = 'aadhaar';
        checksumValid = verhoeffValid(digits);
      } else {
        finalType = type;
      }

      accepted.push({ type: finalType, start, end, raw: m[0], digits, checksumValid });
    }
  }
  return accepted.sort((a, b) => a.start - b.start);
}

/** Replace each match using `mask`; text between matches is kept as-is. */
export function applyMasks(text: string, matches: PIIMatch[], mask: (m: PIIMatch) => string): string {
  let out = '';
  let pos = 0;
  for (const m of [...matches].sort((a, b) => a.start - b.start)) {
    out += text.slice(pos, m.start) + mask(m);
    pos = m.end;
  }
  return out + text.slice(pos);
}

/** Aadhaar display masking: only the last 4 digits remain (XXXX XXXX 1234). */
export function maskAadhaar(digits: string, ch = 'X', sep = ' '): string {
  return [ch.repeat(4), ch.repeat(4), digits.slice(-4)].join(sep);
}

/** VID / card masking: only the last 4 digits remain (XXXX XXXX XXXX 1234). */
export function maskSixteen(digits: string, ch = 'X', sep = ' '): string {
  const groups = Math.max(1, Math.ceil((digits.length - 4) / 4));
  return [...Array.from({ length: groups }, () => ch.repeat(4)), digits.slice(-4)].join(sep);
}

/** Default masking for any match type. */
export function defaultMask(m: PIIMatch): string {
  switch (m.type) {
    case 'aadhaar':
      return maskAadhaar(m.digits);
    case 'vid':
    case 'card':
      return maskSixteen(m.digits);
    case 'pan':
      return `${m.raw.slice(0, 2)}XXXXXX${m.raw.slice(-2)}`;
    case 'voter':
      return `${m.raw.slice(0, 3)}XXXXX${m.raw.slice(-2)}`;
    case 'passport':
      return `${m.raw.slice(0, 1)}XXXXX${m.raw.slice(-2)}`;
    case 'email': {
      const [user, domain] = m.raw.split('@');
      return `${user.length > 2 ? `${user[0]}***${user.slice(-1)}` : '***'}@${domain}`;
    }
    case 'phone':
      return `XXXXXX${m.digits.slice(-4)}`;
  }
}
