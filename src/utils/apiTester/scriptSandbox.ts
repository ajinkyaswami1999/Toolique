/**
 * Runs a user's pre-request script in a throwaway Web Worker with a timeout.
 *
 * The worker has no DOM, no access to this page's localStorage, cookies or
 * React state, and is terminated after `timeoutMs`, so an infinite loop cannot
 * freeze the tab. The script only sees a small Postman-like `pm` object.
 */

export interface ScriptResult {
  variables: Record<string, string>;
  logs: string[];
  error: string | null;
}

const WORKER_SOURCE = `
self.onmessage = function (e) {
  var data = e.data;
  var vars = {};
  var logs = [];
  var lookup = data.lookup || {};
  var fmt = function (args) {
    return Array.prototype.map.call(args, function (a) {
      try { return typeof a === 'string' ? a : JSON.stringify(a); } catch (_) { return String(a); }
    }).join(' ');
  };
  var con = {
    log: function () { logs.push(fmt(arguments)); },
    info: function () { logs.push(fmt(arguments)); },
    warn: function () { logs.push('[warn] ' + fmt(arguments)); },
    error: function () { logs.push('[error] ' + fmt(arguments)); }
  };
  var pm = {
    variables: {
      set: function (k, v) { vars[String(k)] = String(v); },
      get: function (k) { return Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : lookup[k]; }
    }
  };
  try {
    var fn = new Function('pm', 'console', data.script);
    fn(pm, con);
    self.postMessage({ variables: vars, logs: logs, error: null });
  } catch (err) {
    self.postMessage({ variables: vars, logs: logs, error: err && err.message ? err.message : String(err) });
  }
};
`;

export function runPreRequestScript(
  script: string,
  lookup: Record<string, string>,
  timeoutMs = 3000
): Promise<ScriptResult> {
  return new Promise((resolve) => {
    let worker: Worker;
    let url = '';
    try {
      url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'application/javascript' }));
      worker = new Worker(url);
    } catch (err) {
      if (url) URL.revokeObjectURL(url);
      resolve({ variables: {}, logs: [], error: `Could not start script sandbox: ${err instanceof Error ? err.message : String(err)}` });
      return;
    }
    const finish = (result: ScriptResult) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(result);
    };
    const timer = setTimeout(
      () => finish({ variables: {}, logs: [], error: `Pre-request script stopped after ${timeoutMs / 1000}s (infinite loop or long-running code).` }),
      timeoutMs
    );
    worker.onmessage = (e: MessageEvent<ScriptResult>) => finish(e.data);
    worker.onerror = (e) => {
      e.preventDefault();
      finish({ variables: {}, logs: [], error: e.message || 'Pre-request script failed.' });
    };
    worker.postMessage({ script, lookup });
  });
}
