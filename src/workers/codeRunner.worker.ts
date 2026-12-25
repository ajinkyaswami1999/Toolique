/**
 * Sandboxed code runner for the playgrounds and Academy checks.
 *
 * - JavaScript: user code is compiled with the AsyncFunction constructor inside
 *   this worker, so it never touches the page's DOM, storage or globals, and an
 *   infinite loop can be stopped by terminating the worker (done by the client).
 * - Python: Pyodide is loaded lazily from cdn.jsdelivr.net on first use. Each run
 *   gets a fresh globals namespace; stdout/stderr are captured.
 */
import {
  PYODIDE_INDEX_URL,
  type LogLine,
  type RunnerRequest,
  type RunnerResponse,
  type TestOutcome,
  type TestSpec,
} from './codeRunner.protocol';
import { formatLogArgs, formatValue, toCloneable, trimPythonTraceback } from './runnerFormat';

interface WorkerScope {
  postMessage(message: RunnerResponse): void;
  onmessage: ((event: MessageEvent<RunnerRequest>) => void) | null;
  importScripts?: (...urls: string[]) => void;
  loadPyodide?: (options: { indexURL: string }) => Promise<Pyodide>;
}

interface PyProxy {
  toJs(options?: { dict_converter?: (entries: Iterable<[unknown, unknown]>) => unknown; create_pyproxies?: boolean }): unknown;
  destroy(): void;
  get(key: string): unknown;
}

interface Pyodide {
  runPythonAsync(code: string, options?: { globals?: PyProxy }): Promise<unknown>;
  loadPackagesFromImports(code: string): Promise<unknown>;
  setStdout(options: { batched: (text: string) => void }): void;
  setStderr(options: { batched: (text: string) => void }): void;
  globals: PyProxy;
  toPy(value: unknown): unknown;
}

const scope = self as unknown as WorkerScope;

type AsyncFn = (...args: unknown[]) => Promise<unknown>;
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (...args: string[]) => AsyncFn;

let logs: LogLine[] = [];

function errorMessage(err: unknown): string {
  if (err instanceof Error) return `${err.name}: ${err.message}`;
  return String(err);
}

// ---------------------------------------------------------------- JavaScript

function installConsoleCapture() {
  const levels: LogLine['level'][] = ['log', 'info', 'warn', 'error'];
  const captured = self.console as unknown as Record<string, (...args: unknown[]) => void>;
  for (const level of levels) {
    captured[level] = (...args: unknown[]) => {
      logs.push({ level, text: formatLogArgs(args) });
    };
  }
  captured.debug = captured.log;
  captured.table = (data: unknown) => logs.push({ level: 'log', text: formatValue(data) });
}

/** Let pending microtasks and 0 ms timers flush so their console output is captured. */
function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function runJs(code: string, reportValue: boolean): Promise<string | undefined> {
  let fn: AsyncFn | null = null;
  let isExpression = false;
  if (reportValue) {
    // Compiling never runs code, so trying the expression form first cannot
    // execute anything twice.
    try {
      fn = new AsyncFunction(`return (\n${code}\n);`);
      isExpression = true;
    } catch {
      fn = null;
    }
  }
  if (!fn) fn = new AsyncFunction(code);
  const result = await fn();
  await settle();
  if (isExpression) return formatValue(result);
  return result === undefined ? undefined : formatValue(result);
}

async function testJs(code: string, functionName: string, tests: TestSpec[]): Promise<TestOutcome[]> {
  const outcomes: TestOutcome[] = [];
  for (const tc of tests) {
    try {
      const body = `${code}\n;return (${tc.run ? tc.run : `${functionName}(...__args)`});`;
      const fn = new AsyncFunction('__args', body);
      const value = await fn(tc.input ?? []);
      outcomes.push({ ok: true, value: toCloneable(value) });
    } catch (err) {
      outcomes.push({ ok: false, error: errorMessage(err) });
    }
  }
  await settle();
  return outcomes;
}

// -------------------------------------------------------------------- Python

let pyodidePromise: Promise<Pyodide> | null = null;

async function importPyodideLoader(): Promise<NonNullable<WorkerScope['loadPyodide']>> {
  // Classic worker: importScripts works. Module worker: it throws, so use the ESM build.
  try {
    scope.importScripts?.(`${PYODIDE_INDEX_URL}pyodide.js`);
    if (scope.loadPyodide) return scope.loadPyodide;
  } catch {
    // Not a classic worker; fall through to the ES module build.
  }
  const url = `${PYODIDE_INDEX_URL}pyodide.mjs`;
  const mod = (await import(/* @vite-ignore */ url)) as { loadPyodide: NonNullable<WorkerScope['loadPyodide']> };
  return mod.loadPyodide;
}

function getPyodide(): Promise<Pyodide> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      const loadPyodide = await importPyodideLoader();
      const py = await loadPyodide({ indexURL: PYODIDE_INDEX_URL });
      py.setStdout({ batched: (text) => logs.push({ level: 'log', text }) });
      py.setStderr({ batched: (text) => logs.push({ level: 'error', text }) });
      return py;
    })();
    pyodidePromise.catch(() => {
      pyodidePromise = null;
    });
  }
  return pyodidePromise;
}

function isPyProxy(value: unknown): value is PyProxy {
  return typeof value === 'object' && value !== null && typeof (value as PyProxy).toJs === 'function';
}

/** Convert a Pyodide value to plain JS (dicts become objects, not Maps) and free the proxy. */
function pyToJs(value: unknown): unknown {
  if (!isPyProxy(value)) return value;
  try {
    return value.toJs({ dict_converter: Object.fromEntries, create_pyproxies: false });
  } finally {
    value.destroy();
  }
}

function pyRepr(py: Pyodide, value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  if (typeof value === 'string') return `'${value}'`;
  if (!isPyProxy(value)) return String(value);
  const repr = py.globals.get('repr') as (v: unknown) => string;
  try {
    return repr(value);
  } finally {
    value.destroy();
  }
}

function freshNamespace(py: Pyodide): PyProxy {
  const dict = py.globals.get('dict') as () => PyProxy;
  return dict();
}

async function runPython(code: string): Promise<string | undefined> {
  const py = await getPyodide();
  await py.loadPackagesFromImports(code);
  const ns = freshNamespace(py);
  try {
    const result = await py.runPythonAsync(code, { globals: ns });
    return pyRepr(py, result);
  } finally {
    ns.destroy();
  }
}

async function testPython(code: string, functionName: string, tests: TestSpec[]): Promise<TestOutcome[]> {
  const py = await getPyodide();
  await py.loadPackagesFromImports(code);
  const ns = freshNamespace(py);
  try {
    await py.runPythonAsync(code, { globals: ns });
    const outcomes: TestOutcome[] = [];
    for (const tc of tests) {
      try {
        let raw: unknown;
        if (tc.run) {
          raw = await py.runPythonAsync(tc.run, { globals: ns });
        } else {
          const fn = ns.get(functionName);
          if (typeof fn !== 'function') throw new Error(`NameError: function '${functionName}' is not defined`);
          // Convert JS arguments to real Python objects (lists, dicts, None, True...).
          raw = (fn as (...args: unknown[]) => unknown)(...(tc.input ?? []).map((arg) => py.toPy(arg)));
        }
        outcomes.push({ ok: true, value: toCloneable(pyToJs(raw)) });
      } catch (err) {
        outcomes.push({ ok: false, error: trimPythonTraceback(err instanceof Error ? err.message : String(err)) });
      }
    }
    return outcomes;
  } finally {
    ns.destroy();
  }
}

// ------------------------------------------------------------------ dispatch

installConsoleCapture();

scope.onmessage = async (event: MessageEvent<RunnerRequest>) => {
  const req = event.data;
  logs = [];
  const respond = (partial: Omit<RunnerResponse, 'id' | 'logs'>) => scope.postMessage({ id: req.id, logs, ...partial });
  try {
    if (req.kind === 'init') {
      if (req.lang === 'python') await getPyodide();
      respond({ ok: true });
    } else if (req.kind === 'run') {
      const value = req.lang === 'python' ? await runPython(req.code) : await runJs(req.code, !!req.reportValue);
      respond({ ok: true, value });
    } else {
      const tests =
        req.lang === 'python'
          ? await testPython(req.code, req.functionName, req.tests)
          : await testJs(req.code, req.functionName, req.tests);
      respond({ ok: true, tests });
    }
  } catch (err) {
    const message =
      req.lang === 'python' ? trimPythonTraceback(err instanceof Error ? err.message : String(err)) : errorMessage(err);
    respond({ ok: false, error: message });
  }
};
