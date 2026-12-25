import { describe, expect, it } from 'vitest';
import { slideNumberFromPath, toLatin1ForPdf } from './officeText';

describe('toLatin1ForPdf', () => {
  it('keeps Latin-1 text unchanged', () => {
    expect(toLatin1ForPdf('Café – naïve')).toEqual({ text: 'Café - naïve', unsupported: 0 });
  });

  it('maps typographic punctuation to ASCII', () => {
    expect(toLatin1ForPdf('\u201CHi\u201D \u2026 it\u2019s').text).toBe('"Hi" ... it\'s');
  });

  it('replaces unsupported characters and counts them', () => {
    const result = toLatin1ForPdf('नमस्ते A');
    expect(result.text.endsWith(' A')).toBe(true);
    expect(result.unsupported).toBeGreaterThan(0);
    expect(result.text).toMatch(/^\?+ A$/);
  });

  it('expands tabs and drops control characters', () => {
    expect(toLatin1ForPdf('a\tb\u0007c').text).toBe('a    bc');
  });
});

describe('slideNumberFromPath', () => {
  it('parses slide part paths', () => {
    expect(slideNumberFromPath('ppt/slides/slide10.xml')).toBe(10);
    expect(slideNumberFromPath('ppt/slides/slide2.xml')).toBe(2);
  });

  it('ignores rels and layouts', () => {
    expect(slideNumberFromPath('ppt/slides/_rels/slide1.xml.rels')).toBeNull();
    expect(slideNumberFromPath('ppt/slideLayouts/slideLayout1.xml')).toBeNull();
  });

  it('sorts numerically, not lexically', () => {
    const paths = ['ppt/slides/slide10.xml', 'ppt/slides/slide2.xml', 'ppt/slides/slide1.xml'];
    paths.sort((a, b) => (slideNumberFromPath(a) ?? 0) - (slideNumberFromPath(b) ?? 0));
    expect(paths).toEqual(['ppt/slides/slide1.xml', 'ppt/slides/slide2.xml', 'ppt/slides/slide10.xml']);
  });
});
