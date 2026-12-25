/**
 * Helpers for the lightweight DOCX / PPTX → PDF converters.
 *
 * Those converters draw text with jsPDF's built-in (non-embedded) standard
 * fonts, which only cover Latin-1. Characters outside that range would be
 * written as garbage, so we map common typographic punctuation to ASCII and
 * replace anything else with '?' while counting how many characters were lost,
 * so the UI can tell the user honestly.
 */

const TYPOGRAPHIC_MAP: Record<string, string> = {
  '\u2018': "'", '\u2019': "'", '\u201A': "'", '\u201B': "'",
  '\u201C': '"', '\u201D': '"', '\u201E': '"', '\u201F': '"',
  '\u2013': '-', '\u2014': '-', '\u2015': '-', '\u2212': '-', '\u2010': '-', '\u2011': '-',
  '\u2026': '...', '\u2022': '\u00B7', '\u25CF': '\u00B7', '\u25AA': '\u00B7', '\u2023': '\u00B7',
  '\u00A0': ' ', '\u2002': ' ', '\u2003': ' ', '\u2009': ' ', '\u200A': ' ', '\u202F': ' ',
  '\u200B': '', '\u200C': '', '\u200D': '', '\uFEFF': '',
  '\u20AC': 'EUR', '\u20B9': 'Rs.', '\u2122': '(TM)', '\u2190': '<-', '\u2192': '->',
  '\u2713': 'v', '\u2714': 'v', '\u2264': '<=', '\u2265': '>=', '\u2260': '!=',
};

export interface SanitizedText {
  text: string;
  /** Number of characters that could not be represented and were replaced with '?'. */
  unsupported: number;
}

export function toLatin1ForPdf(input: string): SanitizedText {
  let unsupported = 0;
  let out = '';
  for (const ch of input) {
    const mapped = TYPOGRAPHIC_MAP[ch];
    if (mapped !== undefined) {
      out += mapped;
      continue;
    }
    const code = ch.codePointAt(0) ?? 0;
    if (code === 0x09) {
      out += '    ';
    } else if (code < 0x20 && code !== 0x0a) {
      // drop other control characters
    } else if (code <= 0xff) {
      out += ch;
    } else {
      out += '?';
      unsupported++;
    }
  }
  return { text: out, unsupported };
}

/** Extract the number from a slide part path such as `ppt/slides/slide12.xml`. */
export function slideNumberFromPath(path: string): number | null {
  const match = /^ppt\/slides\/slide(\d+)\.xml$/.exec(path);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * Resolve the slide order declared in `ppt/presentation.xml` (`p:sldIdLst`) via
 * `ppt/_rels/presentation.xml.rels`. Returns zip paths (e.g. `ppt/slides/slide3.xml`)
 * in presentation order, or an empty array if the order can't be determined.
 */
export function resolvePresentationSlideOrder(presentationXml: string, relsXml: string): string[] {
  const parser = new DOMParser();
  const pres = parser.parseFromString(presentationXml, 'application/xml');
  const rels = parser.parseFromString(relsXml, 'application/xml');
  if (pres.getElementsByTagName('parsererror').length || rels.getElementsByTagName('parsererror').length) {
    return [];
  }

  const targets = new Map<string, string>();
  const relEls = rels.getElementsByTagName('Relationship');
  for (let i = 0; i < relEls.length; i++) {
    const id = relEls[i].getAttribute('Id');
    const target = relEls[i].getAttribute('Target');
    if (!id || !target) continue;
    // Targets are relative to /ppt/ (e.g. "slides/slide1.xml") or absolute ("/ppt/slides/slide1.xml").
    const normalized = target.startsWith('/') ? target.slice(1) : `ppt/${target.replace(/^\.\//, '')}`;
    targets.set(id, normalized);
  }

  const order: string[] = [];
  const sldIds = pres.getElementsByTagName('p:sldId');
  for (let i = 0; i < sldIds.length; i++) {
    const rid = sldIds[i].getAttribute('r:id');
    const target = rid ? targets.get(rid) : undefined;
    if (target) order.push(target);
  }
  return order;
}
