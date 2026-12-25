/**
 * Password entropy helpers.
 *
 * - Generated secrets: entropy is exact for the generator's settings,
 *   bits = length * log2(charset size) (log2(charset^length)), with
 *   adjustments for constraints that remove choices.
 * - Typed passwords (audit tab): a conservative zxcvbn-style heuristic.
 *   A human-chosen password has far less entropy than its character
 *   classes suggest, so repeats, sequences, keyboard walks, years and
 *   common words are discounted.
 */

/** Cryptographically secure, unbiased integer in [min, max) via rejection sampling. */
export function secureRandomInt(min: number, max: number): number {
  const range = max - min;
  if (range <= 0) return min;
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Secure random generator (crypto.getRandomValues) is not available in this browser.');
  }
  // Largest multiple of `range` that fits in 2^32; values at or above it are rejected (no modulo bias).
  const limit = Math.floor(0x100000000 / range) * range;
  const buf = new Uint32Array(1);
  let n: number;
  do {
    cryptoObj.getRandomValues(buf);
    n = buf[0];
  } while (n >= limit);
  return min + (n % range);
}

export interface GeneratedPasswordSpec {
  length: number;
  charsetSize: number;
  noConsecutiveDuplicates?: boolean;
  /** Size of the letter pool if the first character is forced to be a letter. */
  firstCharPoolSize?: number;
}

export function generatedPasswordBits(spec: GeneratedPasswordSpec): number {
  const { length, charsetSize } = spec;
  if (length <= 0 || charsetSize <= 1) return 0;
  const per = Math.log2(charsetSize);
  const perNoRepeat = spec.noConsecutiveDuplicates ? Math.log2(charsetSize - 1) : per;
  let bits = per + (length - 1) * perNoRepeat;
  if (spec.firstCharPoolSize && spec.firstCharPoolSize < charsetSize) {
    bits += Math.log2(spec.firstCharPoolSize) - per;
  }
  return Math.max(0, bits);
}

export interface PassphraseSpec {
  wordCount: number;
  wordlistSize: number;
  randomCase?: boolean;
  appendedNumberChoices?: number;
  appendedSymbolChoices?: number;
}

export function passphraseBits(spec: PassphraseSpec): number {
  if (spec.wordCount <= 0 || spec.wordlistSize <= 1) return 0;
  let bits = spec.wordCount * Math.log2(spec.wordlistSize);
  if (spec.randomCase) bits += spec.wordCount; // 1 bit per word (upper/lower)
  if (spec.appendedNumberChoices && spec.appendedNumberChoices > 1) bits += Math.log2(spec.appendedNumberChoices);
  if (spec.appendedSymbolChoices && spec.appendedSymbolChoices > 1) bits += Math.log2(spec.appendedSymbolChoices);
  return bits;
}

export function pinBits(length: number, excludedPerDigit = 0): number {
  if (length <= 0) return 0;
  return Math.log2(10) + (length - 1) * Math.log2(Math.max(2, 10 - excludedPerDigit));
}

const COMMON_PASSWORDS = [
  'password', '123456', '12345678', '123456789', 'qwerty', 'abc123', '111111', '1234567', 'iloveyou', 'admin',
  'welcome', 'monkey', 'dragon', 'letmein', 'football', 'baseball', 'sunshine', 'princess', 'master', 'shadow',
  'trustno1', 'superman', 'qwertyuiop', '1q2w3e4r', 'passw0rd', 'p@ssword', 'p@ssw0rd', 'india123', 'login', 'starwars',
];

const COMMON_WORDS = [
  'password', 'pass', 'admin', 'login', 'welcome', 'qwerty', 'asdf', 'zxcv', 'love', 'india', 'secret', 'dragon',
  'monkey', 'master', 'shadow', 'sunshine', 'princess', 'football', 'cricket', 'summer', 'winter', 'hello', 'user',
  'test', 'root', 'god', 'king', 'queen', 'baby', 'angel', 'star', 'super', 'iloveyou', 'computer', 'internet',
];

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890'];

/** Leet-speak normalisation used for dictionary checks. */
function unleet(s: string): string {
  return s
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/3/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/0/g, 'o')
    .replace(/[$5]/g, 's')
    .replace(/7/g, 't');
}

function poolFor(pwd: string): number {
  let pool = 0;
  if (/[a-z]/.test(pwd)) pool += 26;
  if (/[A-Z]/.test(pwd)) pool += 26;
  if (/[0-9]/.test(pwd)) pool += 10;
  if (/[!-/:-@[-`{-~ ]/.test(pwd)) pool += 33;
  if (/[^\x20-\x7e]/.test(pwd)) pool += 100;
  return Math.max(pool, 10);
}

/** Heuristic entropy estimate (bits) for a password typed by a person. */
export function estimateTypedPasswordBits(pwd: string): number {
  if (!pwd) return 0;
  const lower = pwd.toLowerCase();
  const plain = unleet(pwd);
  const commonIdx = COMMON_PASSWORDS.findIndex((p) => p === lower || p === plain);
  if (commonIdx !== -1) return Math.log2(commonIdx + 2); // among the first guesses an attacker tries

  const chars = Array.from(pwd);
  const perChar = Math.log2(poolFor(pwd));
  const covered = new Array(chars.length).fill(false);
  let bits = 0;

  // Dictionary words (incl. leet-speak): ~10 bits for the word instead of per-character entropy.
  for (const word of COMMON_WORDS) {
    let from = 0;
    let idx: number;
    while ((idx = plain.indexOf(word, from)) !== -1) {
      if (!covered.slice(idx, idx + word.length).some(Boolean)) {
        for (let k = idx; k < idx + word.length; k++) covered[k] = true;
        bits += 10;
      }
      from = idx + 1;
    }
  }

  // Years 1900-2099: ~7.6 bits each.
  for (const m of pwd.matchAll(/(19|20)\d\d/g)) {
    const idx = m.index ?? 0;
    if (!covered.slice(idx, idx + 4).some(Boolean)) {
      for (let k = idx; k < idx + 4; k++) covered[k] = true;
      bits += Math.log2(200);
    }
  }

  const seen = new Set<string>();
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (covered[i]) {
      seen.add(c);
      continue;
    }
    const prev = i > 0 ? chars[i - 1] : '';
    const prevLower = prev.toLowerCase();
    const cl = c.toLowerCase();
    const isRepeat = prev !== '' && cl === prevLower;
    const isSequence =
      prev !== '' && Math.abs(cl.charCodeAt(0) - prevLower.charCodeAt(0)) === 1 && /[a-z0-9]/.test(cl) && /[a-z0-9]/.test(prevLower);
    const isKeyboardWalk = prev !== '' && KEYBOARD_ROWS.some((row) => row.includes(prevLower + cl));
    if (isRepeat || isSequence || isKeyboardWalk) {
      bits += 1; // predictable continuation
    } else if (seen.has(c)) {
      bits += perChar / 2; // reused character
    } else {
      bits += perChar;
    }
    seen.add(c);
  }
  return bits;
}

export interface StrengthRating {
  score: 1 | 2 | 3 | 4 | 5;
  label: string;
}

/** Map entropy bits to a rating. Thresholds follow common guidance for offline-attack resistance. */
export function rateBits(bits: number): StrengthRating {
  if (bits >= 100) return { score: 5, label: 'Excellent' };
  if (bits >= 72) return { score: 4, label: 'Very Strong' };
  if (bits >= 50) return { score: 3, label: 'Moderate' };
  if (bits >= 30) return { score: 2, label: 'Weak' };
  return { score: 1, label: 'Very Weak' };
}
