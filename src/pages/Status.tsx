import { useState, useEffect, useCallback } from 'react';
import { Database, Cpu, Wifi, CheckCircle2, ArrowLeft, AlertTriangle, RefreshCw, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { PYODIDE_INDEX_URL } from '../workers/codeRunner.protocol';

type CheckState = 'checking' | 'ok' | 'warn' | 'fail';

interface CheckResult {
  name: string;
  desc: string;
  state: CheckState;
  detail: string;
}

function measureLocalStorage(): string {
  try {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key === null) continue;
      total += ((localStorage.getItem(key) || '').length + key.length) * 2;
    }
    return (total / 1024).toFixed(2) + ' KB';
  } catch {
    return 'Unavailable';
  }
}

/** Time a request from this browser. Returns a check result; never throws. */
async function timedFetch(name: string, desc: string, url: string, init: RequestInit): Promise<CheckResult> {
  const start = performance.now();
  try {
    const res = await fetch(url, { cache: 'no-store', ...init });
    const ms = Math.round(performance.now() - start);
    return {
      name,
      desc,
      state: res.ok ? 'ok' : 'fail',
      detail: res.ok ? `Reachable (HTTP ${res.status}, ${ms} ms from your browser)` : `HTTP ${res.status} after ${ms} ms`
    };
  } catch (err) {
    return { name, desc, state: 'fail', detail: `Not reachable from your browser: ${err instanceof Error ? err.message : String(err)}` };
  }
}

async function checkServiceWorker(): Promise<CheckResult> {
  const name = 'Offline Cache (Service Worker)';
  const desc = 'Lets previously opened pages load without a connection';
  if (!('serviceWorker' in navigator)) {
    return { name, desc, state: 'warn', detail: 'Not supported by this browser' };
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg?.active) return { name, desc, state: 'ok', detail: 'Active in this browser' };
    if (reg) return { name, desc, state: 'warn', detail: 'Registered, not active yet (reload the page)' };
    return { name, desc, state: 'warn', detail: 'Not registered in this browser (offline use unavailable)' };
  } catch (err) {
    return { name, desc, state: 'warn', detail: `Could not query: ${err instanceof Error ? err.message : String(err)}` };
  }
}

function checkBrowserFeatures(): CheckResult {
  const missing: string[] = [];
  if (typeof Worker === 'undefined') missing.push('Web Workers');
  if (typeof WebAssembly === 'undefined') missing.push('WebAssembly');
  if (!globalThis.crypto?.subtle) missing.push('Web Crypto');
  if (typeof indexedDB === 'undefined') missing.push('IndexedDB');
  return {
    name: 'Browser Capabilities',
    desc: 'Web Workers, WebAssembly, Web Crypto and IndexedDB used by heavier tools',
    state: missing.length === 0 ? 'ok' : 'warn',
    detail: missing.length === 0 ? 'All available' : `Missing: ${missing.join(', ')} (some tools will not work)`
  };
}

const STATE_STYLES: Record<CheckState, string> = {
  checking: 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20',
  ok: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  warn: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  fail: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
};

const STATE_LABELS: Record<CheckState, string> = {
  checking: 'Checking…',
  ok: 'OK',
  warn: 'Limited',
  fail: 'Problem'
};

export default function Status() {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [localStorageUsage] = useState(measureLocalStorage);
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [running, setRunning] = useState(false);
  const [checkedAt, setCheckedAt] = useState<string>('');

  // Monitor network status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const runChecks = useCallback(async () => {
    setRunning(true);
    const results = await Promise.all([
      timedFetch('Toolique Website', 'Static site hosting (fetches /robots.txt)', `/robots.txt?status=${Date.now()}`, { method: 'GET' }),
      timedFetch('jsDelivr CDN', 'Libraries some tools load on demand (e.g. Python/Pyodide)', `${PYODIDE_INDEX_URL}pyodide.mjs`, { method: 'HEAD', mode: 'cors' }),
      checkServiceWorker(),
      Promise.resolve(checkBrowserFeatures())
    ]);
    setChecks(results);
    setCheckedAt(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    setRunning(false);
  }, []);

  // Run once on mount (async; state updates happen after the awaited checks)
  useEffect(() => {
    const id = setTimeout(() => {
      void runChecks();
    }, 0);
    return () => clearTimeout(id);
  }, [runChecks]);

  const hasFail = checks.some((c) => c.state === 'fail');
  const hasWarn = checks.some((c) => c.state === 'warn');
  const summary = checks.length === 0
    ? { title: 'Running checks…', text: 'Checking what can be checked from your browser.', tone: 'checking' as CheckState }
    : hasFail
      ? { title: 'Some checks failed from your browser', text: 'One or more services could not be reached from your network. This may be a local network, firewall or extension issue, or a real outage.', tone: 'fail' as CheckState }
      : hasWarn
        ? { title: 'Reachable, with limitations', text: 'The site is reachable; some optional features are unavailable in this browser.', tone: 'warn' as CheckState }
        : { title: 'All checks passed from your browser', text: 'The site and its CDN are reachable from your network right now.', tone: 'ok' as CheckState };

  return (
    <div className="space-y-8 text-left animate-fadeIn max-w-3xl mx-auto">
      <SEO
        title="Status Check | Toolique"
        description="Check from your own browser whether the Toolique site and the CDN it uses are reachable, and whether offline caching and required browser features are available."
      />

      <div className="flex items-center gap-2">
        <Link to="/" className="text-zinc-400 hover:text-zinc-650 dark:hover:text-zinc-300 transition flex items-center gap-1 text-xs font-semibold">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </Link>
      </div>

      {/* Main Status Header Card */}
      <div className="p-8 rounded-3xl border border-zinc-200/60 dark:border-zinc-800/60 bg-gradient-to-br from-emerald-500/[0.03] to-teal-500/[0.03] space-y-4 shadow-sm relative overflow-hidden">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-full border ${STATE_STYLES[summary.tone]}`}>
              {summary.tone === 'ok' ? <CheckCircle2 className="w-8 h-8" /> : summary.tone === 'checking' ? <RefreshCw className="w-8 h-8 animate-spin" /> : <AlertTriangle className="w-8 h-8" />}
            </div>
            <div>
              <h1 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight">{summary.title}</h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium">{summary.text}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void runChecks()}
            disabled={running}
            className="saas-button-secondary text-xs px-4 py-2 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
            <span>Re-run checks</span>
          </button>
        </div>
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            Toolique has no server-side uptime monitoring or status history. This page only reports checks run from your browser just now{checkedAt ? ` (last run ${checkedAt})` : ''}, so it reflects your network as well as ours.
          </span>
        </p>
      </div>

      {/* Checks */}
      <div className="space-y-4">
        <h2 className="text-sm font-black uppercase tracking-wider text-zinc-450 dark:text-zinc-550 pl-1">Live Checks From Your Browser</h2>
        <div className="saas-card overflow-hidden divide-y divide-zinc-200/50 dark:divide-zinc-800/60">
          {(checks.length > 0 ? checks : [
            { name: 'Toolique Website', desc: 'Static site hosting', state: 'checking' as CheckState, detail: '' },
            { name: 'jsDelivr CDN', desc: 'Libraries some tools load on demand', state: 'checking' as CheckState, detail: '' },
            { name: 'Offline Cache (Service Worker)', desc: 'Offline support', state: 'checking' as CheckState, detail: '' },
            { name: 'Browser Capabilities', desc: 'Features used by heavier tools', state: 'checking' as CheckState, detail: '' }
          ]).map((svc) => (
            <div key={svc.name} className="p-4 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <h3 className="text-xs font-black text-zinc-900 dark:text-white">{svc.name}</h3>
                <p className="text-[10px] text-zinc-450 dark:text-zinc-500 font-semibold">{svc.desc}</p>
                {svc.detail && <p className="text-[10px] text-zinc-600 dark:text-zinc-400 font-mono">{svc.detail}</p>}
              </div>
              <span className={`px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider border shrink-0 ${STATE_STYLES[svc.state]}`}>
                {STATE_LABELS[svc.state]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Client Diagnostics Section */}
      <div className="space-y-4">
        <h2 className="text-sm font-black uppercase tracking-wider text-zinc-450 dark:text-zinc-550 pl-1">Your Browser</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl border border-zinc-200/60 dark:border-zinc-800/60 bg-white/40 dark:bg-zinc-900/20 space-y-2.5">
            <div className="flex items-center justify-between text-zinc-450 dark:text-zinc-500">
              <Database className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Toolique Local Storage</div>
              <div className="text-sm font-black text-zinc-900 dark:text-white tracking-tight mt-0.5">{localStorageUsage} used</div>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-zinc-200/60 dark:border-zinc-800/60 bg-white/40 dark:bg-zinc-900/20 space-y-2.5">
            <div className="flex items-center justify-between text-zinc-455 dark:text-zinc-500">
              <Cpu className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Logical CPU Cores</div>
              <div className="text-sm font-black text-zinc-900 dark:text-white tracking-tight mt-0.5">
                {navigator.hardwareConcurrency || 'Unknown'}
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-zinc-200/60 dark:border-zinc-800/60 bg-white/40 dark:bg-zinc-900/20 space-y-2.5">
            <div className="flex items-center justify-between text-zinc-455 dark:text-zinc-500">
              <Wifi className="w-4.5 h-4.5" />
              <span className={`text-[10px] font-black uppercase tracking-wider ${isOnline ? 'text-emerald-500' : 'text-amber-500'}`}>
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </div>
            <div>
              <div className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Browser Network Status</div>
              <div className="text-sm font-black text-zinc-900 dark:text-white tracking-tight mt-0.5">
                {isOnline ? 'Connected' : 'No connection'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
