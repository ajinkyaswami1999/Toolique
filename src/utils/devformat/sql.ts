/**
 * String- and comment-aware SQL tokenizer + minifier.
 *
 * Quoted strings ('...' with '' or backslash escapes), quoted identifiers
 * ("...", `...`, [...]) and PostgreSQL dollar-quoted bodies ($tag$...$tag$) are
 * copied verbatim. Comments (--, /* *\/ and optionally MySQL #) are removed,
 * except optimizer hints (/*+ ... *\/) and MySQL executable comments (/*! ... *\/).
 */

export type SqlTokenType = 'string' | 'ident' | 'comment' | 'hint' | 'space' | 'word' | 'op' | 'punct';

export interface SqlToken {
  type: SqlTokenType;
  raw: string;
}

export interface SqlTokenizeOptions {
  /** Treat '#' as a line comment (MySQL). Off by default because '#temp' is a table name in SQL Server. */
  hashComments?: boolean;
  /** Allow backslash escapes inside '...' strings (MySQL default). */
  backslashEscapes?: boolean;
}

export interface SqlTokenizeResult {
  tokens: SqlToken[];
  errors: string[];
}

const WORD_RE = /[A-Za-z0-9_$@#.\u0080-\uFFFF]/;
const OP_RE = /[+\-*/<>=!|&%^~:?]/;

function scanQuoted(src: string, start: number, close: string, doubling: boolean, backslash: boolean): number {
  let i = start + 1;
  while (i < src.length) {
    const ch = src[i];
    if (backslash && ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === close) {
      if (doubling && src[i + 1] === close) {
        i += 2;
        continue;
      }
      return i + 1;
    }
    i++;
  }
  return -1;
}

export function tokenizeSql(src: string, opts: SqlTokenizeOptions = {}): SqlTokenizeResult {
  const { hashComments = false, backslashEscapes = true } = opts;
  const tokens: SqlToken[] = [];
  const errors: string[] = [];
  let i = 0;

  const push = (type: SqlTokenType, end: number) => {
    tokens.push({ type, raw: src.slice(i, end) });
    i = end;
  };

  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];

    if (/\s/.test(c)) {
      let j = i + 1;
      while (j < src.length && /\s/.test(src[j])) j++;
      push('space', j);
      continue;
    }
    if ((c === '-' && n === '-') || (hashComments && c === '#')) {
      let j = src.indexOf('\n', i);
      if (j === -1) j = src.length;
      push('comment', j);
      continue;
    }
    if (c === '/' && n === '*') {
      const close = src.indexOf('*/', i + 2);
      if (close === -1) errors.push('Unterminated /* comment */');
      const end = close === -1 ? src.length : close + 2;
      const isHint = src[i + 2] === '+' || src[i + 2] === '!';
      push(isHint ? 'hint' : 'comment', end);
      continue;
    }
    if (c === "'") {
      const end = scanQuoted(src, i, "'", true, backslashEscapes);
      if (end === -1) errors.push('Unterminated string literal');
      push('string', end === -1 ? src.length : end);
      continue;
    }
    if (c === '"' || c === '`') {
      const end = scanQuoted(src, i, c, true, false);
      if (end === -1) errors.push(`Unterminated quoted identifier (${c})`);
      push('ident', end === -1 ? src.length : end);
      continue;
    }
    if (c === '[') {
      // SQL Server bracketed identifier; in other dialects '[' is array syntax, which is also safe to keep verbatim.
      const end = scanQuoted(src, i, ']', true, false);
      push('ident', end === -1 ? i + 1 : end);
      continue;
    }
    if (c === '$') {
      const m = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(src.slice(i));
      if (m) {
        const tag = m[0];
        const close = src.indexOf(tag, i + tag.length);
        if (close === -1) errors.push(`Unterminated dollar-quoted string ${tag}`);
        push('string', close === -1 ? src.length : close + tag.length);
        continue;
      }
    }
    if (c === ',' || c === '(' || c === ')' || c === ';') {
      push('punct', i + 1);
      continue;
    }
    if (OP_RE.test(c)) {
      push('op', i + 1);
      continue;
    }
    let j = i + 1;
    while (j < src.length && WORD_RE.test(src[j]) && !(src[j] === '#' && hashComments)) j++;
    push('word', j);
  }
  return { tokens, errors };
}

type CharClass = 'W' | 'O' | 'P' | 'Q';

function classOf(ch: string): CharClass {
  if (ch === ',' || ch === '(' || ch === ')' || ch === ';') return 'P';
  if (ch === "'" || ch === '"' || ch === '`' || ch === '[' || ch === ']' || ch === '$') return 'Q';
  if (OP_RE.test(ch)) return 'O';
  return 'W';
}

/** Whether a separating space must be kept between two adjacent output fragments. */
function needsSpace(prev: string, next: string): boolean {
  const a = prev[prev.length - 1];
  const b = next[0];
  const ca = classOf(a);
  const cb = classOf(b);
  if (ca === 'P' || cb === 'P') return false;
  if (ca === 'O' && cb === 'O') return true; // avoid creating '--', '/*', '<=' etc.
  if (ca === 'O' || cb === 'O') return false;
  return true; // word/quote adjacency: keep (N'x', 'a' 'b', col "alias")
}

export interface SqlMinifyResult {
  sql: string;
  errors: string[];
}

export function minifySql(src: string, opts: SqlTokenizeOptions = {}): SqlMinifyResult {
  const { tokens, errors } = tokenizeSql(src, opts);
  let out = '';
  let pendingSpace = false;
  let prevType: SqlTokenType | null = null;
  for (const t of tokens) {
    if (t.type === 'space' || t.type === 'comment') {
      pendingSpace = true;
      continue;
    }
    // Without source whitespace, adjacent tokens (e.g. '<' '=') stay joined exactly as written.
    // Hints keep their surrounding spaces for readability and dialect safety.
    if (out && pendingSpace && (t.type === 'hint' || prevType === 'hint' || needsSpace(out, t.raw))) out += ' ';
    out += t.raw;
    pendingSpace = false;
    prevType = t.type;
  }
  return { sql: out.trim(), errors };
}
