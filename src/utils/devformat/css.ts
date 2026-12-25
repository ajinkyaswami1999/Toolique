/**
 * String/comment/url()-aware CSS helpers. Minification itself is delegated to
 * csso (loaded lazily by the tool); these helpers cover syntax-balance hints
 * and beautifying, which csso does not provide.
 */

/** Report unbalanced braces/parentheses and unterminated strings/comments, ignoring those inside strings and comments. */
export function checkCssBalance(src: string): string[] {
  const errors: string[] = [];
  let braces = 0;
  let parens = 0;
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      if (end === -1) {
        errors.push('Unterminated /* comment */');
        break;
      }
      i = end + 2;
      continue;
    }
    if (c === '"' || c === "'") {
      const end = scanString(src, i);
      if (end === -1) {
        errors.push('Unterminated string literal');
        break;
      }
      i = end;
      continue;
    }
    if (c === '\\') {
      i += 2;
      continue;
    }
    if (c === '{') braces++;
    else if (c === '}') braces--;
    else if (c === '(') parens++;
    else if (c === ')') parens--;
    i++;
  }
  if (braces !== 0) errors.push(`Unbalanced braces { } (net: ${braces > 0 ? '+' : ''}${braces})`);
  if (parens !== 0) errors.push(`Unbalanced parentheses ( ) (net: ${parens > 0 ? '+' : ''}${parens})`);
  return errors;
}

/** Returns index just after the closing quote, or -1 if the string is unterminated on its line. */
function scanString(src: string, start: number): number {
  const quote = src[start];
  let i = start + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === quote) return i + 1;
    if (ch === '\n') return -1;
    i++;
  }
  return -1;
}

export interface BeautifyCssOptions {
  indent?: number;
  keepComments?: boolean;
}

/** Pretty-print CSS without touching the contents of strings, comments or url(...). */
export function beautifyCss(src: string, { indent = 2, keepComments = true }: BeautifyCssOptions = {}): string {
  const unit = ' '.repeat(indent);
  const lines: string[] = [];
  let level = 0;
  let buf = '';
  let colonPos = -1;
  let parens = 0;

  const pushLine = (text: string) => lines.push(unit.repeat(level) + text);
  const flushDecl = (terminator: string) => {
    let text = buf.trim();
    if (!text) {
      buf = '';
      colonPos = -1;
      return;
    }
    if (colonPos >= 0 && !text.startsWith('@')) {
      const lead = buf.length - buf.trimStart().length;
      const pos = colonPos - lead;
      if (pos > 0 && pos < text.length) {
        text = `${text.slice(0, pos).trimEnd()}: ${text.slice(pos + 1).trim()}`;
      }
    }
    pushLine(text + terminator);
    buf = '';
    colonPos = -1;
  };
  const appendSpace = () => {
    if (buf && !/\s$/.test(buf)) buf += ' ';
  };

  let i = 0;
  while (i < src.length) {
    const c = src[i];

    if (c === '/' && src[i + 1] === '*') {
      const endIdx = src.indexOf('*/', i + 2);
      const end = endIdx === -1 ? src.length : endIdx + 2;
      const comment = src.slice(i, end);
      const isLicense = comment.startsWith('/*!');
      if (keepComments || isLicense) {
        if (buf.trim()) {
          appendSpace();
          buf += comment;
        } else {
          buf = '';
          pushLine(comment);
        }
      }
      i = end;
      continue;
    }

    if (c === '"' || c === "'") {
      const end = scanString(src, i);
      const stop = end === -1 ? src.length : end;
      buf += src.slice(i, stop);
      i = stop;
      continue;
    }

    if (c === '\\') {
      buf += src.slice(i, i + 2);
      i += 2;
      continue;
    }

    // Unquoted url(...) may contain ';', '{' or whitespace that must be kept.
    if ((c === 'u' || c === 'U') && /^url\(/i.test(src.slice(i, i + 4))) {
      let j = i + 4;
      while (j < src.length && /\s/.test(src[j])) j++;
      if (src[j] !== '"' && src[j] !== "'") {
        const close = src.indexOf(')', j);
        const stop = close === -1 ? src.length : close + 1;
        buf += src.slice(i, stop);
        i = stop;
        continue;
      }
    }

    if (/\s/.test(c)) {
      appendSpace();
      i++;
      continue;
    }

    if (parens > 0) {
      if (c === '(') parens++;
      else if (c === ')') parens--;
      buf += c;
      i++;
      continue;
    }

    switch (c) {
      case '(':
        parens++;
        buf += c;
        break;
      case '{': {
        const head = buf.trim().replace(/\s*,\s*/g, ', ');
        pushLine(head ? `${head} {` : '{');
        buf = '';
        colonPos = -1;
        level++;
        break;
      }
      case ';':
        flushDecl(';');
        break;
      case '}':
        flushDecl(';');
        level = Math.max(0, level - 1);
        pushLine('}');
        if (level === 0) lines.push('');
        break;
      case ':':
        if (colonPos < 0) colonPos = buf.length;
        buf += c;
        break;
      default:
        buf += c;
    }
    i++;
  }
  if (buf.trim()) flushDecl('');
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export interface MinifyCssOptions {
  /** Merge/restructure rules (csso "restructure"). Smaller output, may reorder declarations. */
  restructure?: boolean;
  /** Keep /*! license *\/ comments. */
  keepLicense?: boolean;
}

/** Minify CSS with csso (lazy-loaded so it only ships with the CSS tool). */
export async function minifyCss(src: string, { restructure = false, keepLicense = true }: MinifyCssOptions = {}): Promise<string> {
  const { minify } = await import('csso');
  return minify(src, { restructure, comments: keepLicense ? 'exclamation' : false }).css;
}
