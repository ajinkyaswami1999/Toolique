/**
 * JavaScript minify / beautify via terser (lazy-loaded so it only ships with
 * the JS tool). Terser parses the code into an AST, so strings, regex
 * literals, template literals and comments-in-strings are never corrupted.
 */

export interface JsProcessOptions {
  mode: 'safe' | 'aggressive' | 'beautify';
  keepLicenseComments: boolean;
  stripConsole: boolean;
  stripDebugger: boolean;
  indentSpaces: number;
}

export interface JsProcessResult {
  code: string;
  error: string | null;
}

export async function processJs(src: string, opts: JsProcessOptions): Promise<JsProcessResult> {
  const { minify } = await import('terser');
  const dropOnly = { defaults: false, drop_console: opts.stripConsole, drop_debugger: opts.stripDebugger };
  try {
    if (opts.mode === 'beautify') {
      const res = await minify(src, {
        compress: opts.stripConsole || opts.stripDebugger ? dropOnly : false,
        mangle: false,
        format: { beautify: true, comments: 'all', indent_level: opts.indentSpaces, semicolons: true },
      });
      return { code: res.code ?? '', error: null };
    }
    const res = await minify(src, {
      compress:
        opts.mode === 'aggressive'
          ? { drop_console: opts.stripConsole, drop_debugger: opts.stripDebugger, passes: 2 }
          : dropOnly,
      mangle: opts.mode === 'aggressive',
      format: { comments: opts.keepLicenseComments ? 'some' : false },
    });
    return { code: res.code ?? '', error: null };
  } catch (err) {
    const e = err as { message?: string; line?: number; col?: number };
    const where = e.line !== undefined ? ` (line ${e.line}, column ${(e.col ?? 0) + 1})` : '';
    return { code: '', error: `${e.message ?? 'Parse error'}${where}` };
  }
}
