import { describe, it, expect } from 'vitest';
import { parseConsent, gaCookieNames } from './analyticsConsent';

describe('analytics consent helpers', () => {
  it('only accepts explicit stored choices', () => {
    expect(parseConsent('granted')).toBe('granted');
    expect(parseConsent('denied')).toBe('denied');
    expect(parseConsent(null)).toBeNull();
    expect(parseConsent('yes')).toBeNull();
  });

  it('finds only Google Analytics cookies to delete', () => {
    const header = 'theme=dark; _ga=GA1.1.123; _ga_2EPVEKJ07X=GS1.1; googtrans=/en/hi; _gid=GA1.2; _gat_gtag=1; _ga_OTHER=1';
    expect(gaCookieNames(header, 'G-2EPVEKJ07X')).toEqual(['_ga', '_ga_2EPVEKJ07X', '_gid', '_gat_gtag']);
  });
});
