/**
 * Lossless HTML / XML tokenizer, formatter and minifier.
 *
 * The previous regex-based formatters corrupted documents: they re-indented
 * <pre>/<textarea>/<script> bodies, split tags whose attribute values contained
 * '>' or quotes, dropped CDATA and rewrote attribute values without escaping.
 * This module scans the source character by character and keeps every tag,
 * comment, CDATA section, doctype and raw-text body byte-for-byte; only
 * whitespace between tokens is changed.
 */

export type MarkupMode = 'html' | 'xml';

export type MarkupToken =
  | { type: 'open'; name: string; raw: string; selfClosing: boolean }
  | { type: 'close'; name: string; raw: string }
  | { type: 'text'; raw: string }
  | { type: 'raw'; raw: string } // verbatim body of <script>, <style>, <pre>, <textarea>, xml:space="preserve"
  | { type: 'comment'; raw: string }
  | { type: 'cdata'; raw: string }
  | { type: 'doctype'; raw: string }
  | { type: 'pi'; raw: string };

const HTML_VOID = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

/** Elements whose content must be preserved exactly (whitespace-significant or non-HTML content). */
const HTML_RAW = new Set(['script', 'style', 'pre', 'textarea', 'xmp', 'listing', 'plaintext']);

/** Elements whose start tag implicitly closes an open sibling of the same group. */
const HTML_IMPLIED_END: Record<string, string[]> = {
  li: ['li'],
  dt: ['dt', 'dd'],
  dd: ['dt', 'dd'],
  option: ['option'],
  tr: ['tr', 'td', 'th'],
  td: ['td', 'th'],
  th: ['td', 'th'],
  p: ['p'],
};

const isNameStart = (ch: string) => /[A-Za-z_:]/.test(ch);

/** Scan a start/end tag beginning at `start` (which points at '<'). Returns index after '>' or -1. */
function scanTagEnd(src: string, start: number): number {
  let i = start + 1;
  let quote: string | null = null;
  while (i < src.length) {
    const ch = src[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i + 1;
    }
    i++;
  }
  return -1;
}

/** Scan a <!DOCTYPE ...> declaration, allowing an internal subset in [...] and quoted literals. */
function scanDeclEnd(src: string, start: number): number {
  let i = start + 2;
  let depth = 0;
  let quote: string | null = null;
  while (i < src.length) {
    const ch = src[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '[') {
      depth++;
    } else if (ch === ']') {
      depth = Math.max(0, depth - 1);
    } else if (ch === '>' && depth === 0) {
      return i + 1;
    }
    i++;
  }
  return -1;
}

function tagName(raw: string, closing: boolean): string {
  const m = raw.slice(closing ? 2 : 1).match(/^[^\s/>]+/);
  return m ? m[0] : '';
}

export function tokenizeMarkup(src: string, mode: MarkupMode = 'html'): MarkupToken[] {
  const tokens: MarkupToken[] = [];
  let i = 0;
  let textStart = 0;

  const flushText = (end: number) => {
    if (end > textStart) tokens.push({ type: 'text', raw: src.slice(textStart, end) });
  };

  while (i < src.length) {
    if (src[i] !== '<') {
      i++;
      continue;
    }

    let end = -1;
    let token: MarkupToken | null = null;

    if (src.startsWith('<!--', i)) {
      const close = src.indexOf('-->', i + 4);
      end = close === -1 ? src.length : close + 3;
      token = { type: 'comment', raw: src.slice(i, end) };
    } else if (src.startsWith('<![CDATA[', i)) {
      const close = src.indexOf(']]>', i + 9);
      end = close === -1 ? src.length : close + 3;
      token = { type: 'cdata', raw: src.slice(i, end) };
    } else if (src.startsWith('<!', i)) {
      end = scanDeclEnd(src, i);
      if (end !== -1) token = { type: 'doctype', raw: src.slice(i, end) };
    } else if (src.startsWith('<?', i)) {
      const close = mode === 'xml' ? src.indexOf('?>', i + 2) : src.indexOf('>', i + 2);
      end = close === -1 ? -1 : close + (mode === 'xml' ? 2 : 1);
      if (end !== -1) token = { type: 'pi', raw: src.slice(i, end) };
    } else if (src[i + 1] === '/' && i + 2 < src.length && isNameStart(src[i + 2])) {
      end = scanTagEnd(src, i);
      if (end !== -1) {
        const raw = src.slice(i, end);
        token = { type: 'close', name: tagName(raw, true), raw };
      }
    } else if (i + 1 < src.length && isNameStart(src[i + 1])) {
      end = scanTagEnd(src, i);
      if (end !== -1) {
        const raw = src.slice(i, end);
        const name = tagName(raw, false);
        const selfClosing = /\/\s*>$/.test(raw) || (mode === 'html' && HTML_VOID.has(name.toLowerCase()));
        token = { type: 'open', name, raw, selfClosing };
      }
    }

    if (!token || end === -1) {
      // A stray '<' (e.g. "a < b") is plain text.
      i++;
      continue;
    }

    flushText(i);
    tokens.push(token);
    i = end;
    textStart = end;

    // Raw-text bodies: everything up to the matching end tag is kept verbatim.
    if (token.type === 'open' && !token.selfClosing) {
      const lower = token.name.toLowerCase();
      const preserve =
        (mode === 'html' && HTML_RAW.has(lower)) ||
        (mode === 'xml' && /\sxml:space\s*=\s*(["'])preserve\1/.test(token.raw));
      if (preserve) {
        const bodyEnd = findClosing(src, end, token.name, mode);
        if (bodyEnd > end) tokens.push({ type: 'raw', raw: src.slice(end, bodyEnd) });
        i = bodyEnd;
        textStart = bodyEnd;
      }
    }
  }
  flushText(src.length);
  return tokens;
}

/** Find the start index of the end tag that closes `name` (HTML: first `</name`; XML: depth-aware). */
function findClosing(src: string, from: number, name: string, mode: MarkupMode): number {
  if (mode === 'html') {
    const re = new RegExp(`</${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s/>]`, 'gi');
    re.lastIndex = from;
    const m = re.exec(src);
    return m ? m.index : src.length;
  }
  // XML: nested same-name elements inside xml:space="preserve" must be balanced.
  const sub = tokenizeMarkup(src.slice(from), 'xml');
  let depth = 0;
  let offset = from;
  for (const t of sub) {
    if (t.type === 'open' && t.name === name && !t.selfClosing) depth++;
    if (t.type === 'close' && t.name === name) {
      if (depth === 0) return offset;
      depth--;
    }
    offset += t.raw.length;
  }
  return src.length;
}

const collapse = (s: string) => s.replace(/\s+/g, ' ');

export interface FormatOptions {
  indent?: number;
  mode?: MarkupMode;
}

/** Pretty-print markup. Tags, comments, CDATA and raw bodies are preserved exactly. */
export function formatMarkup(src: string, { indent = 2, mode = 'html' }: FormatOptions = {}): string {
  const tokens = tokenizeMarkup(src, mode);
  const unit = ' '.repeat(indent);
  const out: string[] = [];
  const stack: string[] = [];
  const norm = (n: string) => (mode === 'html' ? n.toLowerCase() : n);
  const pad = () => unit.repeat(stack.length);

  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k];
    switch (t.type) {
      case 'text': {
        const txt = collapse(t.raw).trim();
        if (txt) out.push(pad() + txt);
        break;
      }
      case 'comment':
      case 'cdata':
      case 'doctype':
      case 'pi':
        out.push(pad() + t.raw);
        break;
      case 'open': {
        const name = norm(t.name);
        if (mode === 'html' && HTML_IMPLIED_END[name]) {
          const top = stack[stack.length - 1];
          if (top && HTML_IMPLIED_END[name].includes(top)) stack.pop();
        }
        const next = tokens[k + 1];
        const after = tokens[k + 2];
        if (t.selfClosing) {
          out.push(pad() + t.raw);
        } else if (next?.type === 'raw') {
          // Keep raw body glued to its tags so no whitespace is introduced.
          const closeTok = after?.type === 'close' ? after.raw : '';
          out.push(pad() + t.raw + next.raw + closeTok);
          k += closeTok ? 2 : 1;
          if (!closeTok) stack.push(name);
        } else if (
          next?.type === 'close' && norm(next.name) === name
        ) {
          out.push(pad() + t.raw + next.raw);
          k += 1;
        } else if (
          next?.type === 'text' &&
          after?.type === 'close' &&
          norm(after.name) === name &&
          !/\n/.test(next.raw.trim())
        ) {
          // Short text-only element on one line: <title>Hi</title>
          out.push(pad() + t.raw + collapse(next.raw).trim() + after.raw);
          k += 2;
        } else {
          out.push(pad() + t.raw);
          stack.push(name);
        }
        break;
      }
      case 'close': {
        const name = norm(t.name);
        const idx = stack.lastIndexOf(name);
        if (idx !== -1) stack.length = idx; // also closes implicitly-ended children
        out.push(pad() + t.raw);
        break;
      }
      case 'raw':
        // Raw body without a preceding open (should not happen) — keep verbatim.
        out.push(t.raw);
        break;
    }
  }
  return out.join('\n');
}

export interface MinifyOptions {
  mode?: MarkupMode;
  removeComments?: boolean;
}

/**
 * Minify markup: whitespace runs in text collapse to one space (HTML) or
 * whitespace-only text between tags is dropped (XML). Raw bodies, CDATA,
 * tags and attribute values are untouched. IE conditional comments are kept.
 */
export function minifyMarkup(src: string, { mode = 'html', removeComments = true }: MinifyOptions = {}): string {
  const tokens = tokenizeMarkup(src, mode);
  let out = '';
  for (const t of tokens) {
    if (t.type === 'comment' && removeComments && !/^<!--\[if/i.test(t.raw) && !/^<!--\s*\[endif/i.test(t.raw)) continue;
    if (t.type === 'text') {
      if (mode === 'xml') {
        out += t.raw.trim() === '' ? '' : t.raw;
      } else {
        out += collapse(t.raw);
      }
      continue;
    }
    out += t.raw;
  }
  return out.trim();
}
