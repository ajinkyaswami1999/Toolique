/** Pure helpers used by the code-runner worker (kept separate so they can be unit tested). */

/** Format one console argument / return value for display, like a minimal devtools console. */
export function formatValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === undefined) return 'undefined';
  if (typeof value === 'function') return `[Function ${value.name || 'anonymous'}]`;
  if (typeof value === 'bigint') return `${value}n`;
  if (typeof value === 'symbol') return value.toString();
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (value !== null && typeof value === 'object') {
    try {
      const seen = new WeakSet<object>();
      return JSON.stringify(value, (_key, v: unknown) => {
        if (typeof v === 'bigint') return `${v}n`;
        if (typeof v === 'function') return `[Function ${v.name || 'anonymous'}]`;
        if (v instanceof Map) return Object.fromEntries(v);
        if (v instanceof Set) return Array.from(v);
        if (v !== null && typeof v === 'object') {
          if (seen.has(v)) return '[Circular]';
          seen.add(v);
        }
        return v;
      });
    } catch {
      return String(value);
    }
  }
  return String(value);
}

/** Join console.log-style arguments into one line. */
export function formatLogArgs(args: unknown[]): string {
  return args.map(formatValue).join(' ');
}

/**
 * Make a value safe to send through postMessage. Values that can't be
 * structured-cloned (functions, class instances with methods, ...) become their
 * display string instead of crashing the worker.
 */
export function toCloneable(value: unknown): unknown {
  try {
    return structuredClone(value);
  } catch {
    return formatValue(value);
  }
}

/**
 * Pyodide tracebacks start with frames from Pyodide's own runtime
 * (/lib/python3xx.zip/_pyodide/...). Keep only the frames from the user's code.
 */
export function trimPythonTraceback(message: string): string {
  const marker = '  File "<exec>"';
  const idx = message.indexOf(marker);
  if (idx === -1) return message.trim();
  return `Traceback (most recent call last):\n${message.slice(idx)}`.trim();
}
