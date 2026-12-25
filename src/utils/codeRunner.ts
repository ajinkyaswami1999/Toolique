/**
 * Main-thread client for src/workers/codeRunner.worker.ts.
 *
 * Every run has a timeout; when it fires the worker is terminated (that is the
 * only way to stop an infinite loop) and a fresh one is created on the next run.
 * JavaScript gets a brand-new worker per run so no state leaks between runs.
 * Python keeps its worker alive between runs because loading Pyodide is slow;
 * each run still gets a fresh Python namespace.
 */
import type { RunnerLanguage, RunnerRequest, RunnerResponse, TestSpec } from '../workers/codeRunner.protocol';

export type { LogLine, RunnerResponse, TestOutcome, TestSpec } from '../workers/codeRunner.protocol';

export const DEFAULT_RUN_TIMEOUT_MS = 8000;
export const PYTHON_LOAD_TIMEOUT_MS = 120_000;

type Pending = { resolve: (res: RunnerResponse) => void; timer: ReturnType<typeof setTimeout> };
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type RequestBody = DistributiveOmit<RunnerRequest, 'id' | 'lang'>;

export class CodeRunner {
  private worker: Worker | null = null;
  private pending = new Map<number, Pending>();
  private nextId = 1;
  private readyPromise: Promise<RunnerResponse> | null = null;
  private readonly lang: RunnerLanguage;

  constructor(lang: RunnerLanguage) {
    this.lang = lang;
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    const worker = new Worker(new URL('../workers/codeRunner.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<RunnerResponse>) => {
      const entry = this.pending.get(event.data.id);
      if (!entry) return;
      clearTimeout(entry.timer);
      this.pending.delete(event.data.id);
      entry.resolve(event.data);
    };
    worker.onerror = (event: ErrorEvent) => {
      event.preventDefault();
      this.stop(`Runner crashed: ${event.message || 'unknown worker error'}`);
    };
    this.worker = worker;
    return worker;
  }

  private send(body: RequestBody, timeoutMs: number): Promise<RunnerResponse> {
    let worker: Worker;
    try {
      worker = this.ensureWorker();
    } catch (err) {
      return Promise.resolve({ id: 0, ok: false, logs: [], error: `Could not start a Web Worker: ${String(err)}` });
    }
    const id = this.nextId++;
    return new Promise<RunnerResponse>((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        this.stop('Stopped: another run was cancelled by a timeout.');
        resolve({
          id,
          ok: false,
          logs: [],
          timedOut: true,
          error: `Execution stopped after ${Math.round(timeoutMs / 1000)}s (possible infinite loop). The sandbox was reset.`,
        });
      }, timeoutMs);
      this.pending.set(id, { resolve, timer });
      worker.postMessage({ ...body, id, lang: this.lang } as RunnerRequest);
    });
  }

  /** Terminate the worker and fail any in-flight runs. */
  stop(reason = 'Runner stopped.'): void {
    this.worker?.terminate();
    this.worker = null;
    this.readyPromise = null;
    for (const [id, entry] of this.pending) {
      clearTimeout(entry.timer);
      entry.resolve({ id, ok: false, logs: [], error: reason });
    }
    this.pending.clear();
  }

  /** Python only: download and start Pyodide ahead of the first run. */
  init(): Promise<RunnerResponse> {
    if (this.lang !== 'python') return Promise.resolve({ id: 0, ok: true, logs: [] });
    if (!this.readyPromise) {
      this.readyPromise = this.send({ kind: 'init' }, PYTHON_LOAD_TIMEOUT_MS).then((res) => {
        if (!res.ok) this.readyPromise = null;
        return res;
      });
    }
    return this.readyPromise;
  }

  private async withRuntime(body: RequestBody, timeoutMs: number): Promise<RunnerResponse> {
    if (this.lang === 'python') {
      const ready = await this.init();
      if (!ready.ok) return { ...ready, error: `Python runtime failed to load: ${ready.error ?? 'unknown error'}` };
    }
    try {
      return await this.send(body, timeoutMs);
    } finally {
      if (this.lang === 'js') this.stop();
    }
  }

  run(code: string, options: { reportValue?: boolean; timeoutMs?: number } = {}): Promise<RunnerResponse> {
    return this.withRuntime(
      { kind: 'run', code, reportValue: options.reportValue },
      options.timeoutMs ?? DEFAULT_RUN_TIMEOUT_MS,
    );
  }

  runTests(code: string, functionName: string, tests: TestSpec[], timeoutMs = DEFAULT_RUN_TIMEOUT_MS): Promise<RunnerResponse> {
    return this.withRuntime({ kind: 'test', code, functionName, tests }, timeoutMs);
  }
}

let sharedPython: CodeRunner | null = null;

/** One Pyodide instance per page is plenty; share it between components. */
export function getSharedPythonRunner(): CodeRunner {
  if (!sharedPython) sharedPython = new CodeRunner('python');
  return sharedPython;
}
