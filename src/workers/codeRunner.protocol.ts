/** Message protocol shared by src/workers/codeRunner.worker.ts and src/utils/codeRunner.ts. */

export const PYODIDE_VERSION = '0.27.7';
export const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

export type RunnerLanguage = 'js' | 'python';

export interface TestSpec {
  /** Positional arguments passed to the function under test. */
  input: unknown[];
  /** Optional expression evaluated instead of calling the function with `input`. */
  run?: string;
}

export interface TestOutcome {
  ok: boolean;
  /** Structured-cloneable result value (only when ok). */
  value?: unknown;
  error?: string;
}

export interface LogLine {
  level: 'log' | 'info' | 'warn' | 'error';
  text: string;
}

export type RunnerRequest = { lang: RunnerLanguage } & (
  | { id: number; kind: 'init' }
  | {
      id: number;
      kind: 'run';
      code: string;
      /** JS only: try to evaluate the code as a single expression and report its value. */
      reportValue?: boolean;
    }
  | { id: number; kind: 'test'; code: string; functionName: string; tests: TestSpec[] }
);

export interface RunnerResponse {
  id: number;
  ok: boolean;
  logs: LogLine[];
  /** Display string of the returned / last-expression value, if any. */
  value?: string;
  tests?: TestOutcome[];
  error?: string;
  /** Set by the client when the run was stopped by the timeout. */
  timedOut?: boolean;
}
