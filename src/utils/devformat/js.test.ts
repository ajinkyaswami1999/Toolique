import { describe, it, expect } from 'vitest';
import { processJs, type JsProcessOptions } from './js';

const base: JsProcessOptions = { mode: 'safe', keepLicenseComments: true, stripConsole: false, stripDebugger: true, indentSpaces: 2 };

const TRICKY = `/*! keep me */
// line comment
const url = "http://example.com/*not-a-comment*/";
const re = /\\/\\/ not a comment/g;
const tpl = \`a // b \${1 + 1} /* c */\`;
function f(x) { debugger; console.log("x;y"); return x === undefined ? true : false; }
export { f, url, re, tpl };
`;

describe('processJs', () => {
  it('safe mode keeps strings, regex and template literals intact', async () => {
    const { code, error } = await processJs(TRICKY, base);
    expect(error).toBeNull();
    expect(code).toContain('/*! keep me */');
    expect(code).toContain('"http://example.com/*not-a-comment*/"');
    expect(code).toContain('/\\/\\/ not a comment/g');
    expect(code).toContain('a // b ${1+1} /* c */');
    expect(code).not.toContain('debugger');
    expect(code).toContain('console.log("x;y")');
    expect(code).not.toContain('line comment');
  });

  it('aggressive mode can strip console and drop license', async () => {
    const { code } = await processJs(TRICKY, { ...base, mode: 'aggressive', stripConsole: true, keepLicenseComments: false });
    expect(code).not.toContain('console');
    expect(code).not.toContain('keep me');
    expect(code).toContain('/*not-a-comment*/');
  });

  it('beautify keeps comments and reports syntax errors with location', async () => {
    const { code } = await processJs(TRICKY, { ...base, mode: 'beautify', stripDebugger: false });
    expect(code).toContain('// line comment');
    expect(code).toContain('debugger;');
    const bad = await processJs('function (', base);
    expect(bad.error).toMatch(/line 1/);
  });
});
