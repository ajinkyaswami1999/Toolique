import { describe, it, expect } from 'vitest';
import { beautifyCss, checkCssBalance, minifyCss } from './css';

const TRICKY = `/*! License v1 */
/* Don't break on apostrophes */
@import url("theme.css");
.a::before { content: "a { b; c } /* not a comment */"; }
.b { background: url(data:image/svg+xml;charset=utf8,%3Csvg%3E%3C/svg%3E) no-repeat; }
.c{font-family:'Open Sans',  "Segoe UI";margin:0px 0px 0px 0px;color:#ffffff}
@media (max-width: 600px) { .d:hover { width: calc(100% - 0.5rem) } }
`;

describe('css helpers', () => {
  it('balance check ignores braces/quotes in strings and comments', () => {
    expect(checkCssBalance(TRICKY)).toEqual([]);
    expect(checkCssBalance('.a { color: red;')).toHaveLength(1);
  });

  it('beautify keeps strings, comments and url() untouched', () => {
    const out = beautifyCss(TRICKY);
    expect(out).toContain('content: "a { b; c } /* not a comment */";');
    expect(out).toContain('url(data:image/svg+xml;charset=utf8,%3Csvg%3E%3C/svg%3E) no-repeat;');
    expect(out).toContain("/* Don't break on apostrophes */");
    expect(out).toContain('@media (max-width: 600px) {');
    expect(out).toContain('  .d:hover {');
    expect(out).toContain('    width: calc(100% - 0.5rem);');
    expect(beautifyCss(out)).toBe(out);
  });

  it('csso minify preserves strings and urls, keeps license comment', async () => {
    const out = await minifyCss(TRICKY, { keepLicense: true });
    expect(out).toContain('/*! License v1 */');
    expect(out).not.toContain("Don't");
    expect(out).toContain('"a { b; c } /* not a comment */"');
    expect(out).toContain('data:image/svg+xml;charset=utf8,%3Csvg%3E%3C/svg%3E');
    expect(out).toContain('#fff');
    const noLicense = await minifyCss(TRICKY, { keepLicense: false });
    expect(noLicense).not.toContain('License');
  });
});
