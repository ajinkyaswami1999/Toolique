import { useState, useEffect, useMemo } from 'react';
import Editor from '@monaco-editor/react';
import { Play, Download, Database, Code, Terminal, Layers } from 'lucide-react';
import { saveQueryHistory, getQueryHistory, clearQueryHistory } from '../utils/db';
import HTMLPlayground from './HTMLPlayground';
import { initSqlWasm } from '../utils/sqlWasmHelper';
import type { SqlDatabase } from '../utils/validation';
import { CodeRunner, getSharedPythonRunner, type RunnerResponse } from '../../../utils/codeRunner';

type HistoryTab = 'sql' | 'js' | 'python';
interface HistoryItem { query: string }

export default function SQLPlayground() {
  const [activeTab, setActiveTab] = useState<'sql' | 'js' | 'python' | 'html'>('sql');
  const [sqlCode, setSqlCode] = useState('SELECT * FROM Customers;');
  const [jsCode, setJsCode] = useState('const greet = "Hello Toolique";\nconsole.log(greet);\ngreet + " Academy!";');
  const [pyCode, setPyCode] = useState('name = "Ajinkya"\nprint(f"Hello {name} from Python!")\n[x*2 for x in range(5)]');
  
  const [consoleOutput, setConsoleOutput] = useState<string[]>([]);
  const [queryResults, setQueryResults] = useState<Record<string, unknown>[]>([]);
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDarkTheme(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // SQL client instance (shared sql.js database) and sandboxed code runners
  const [db, setDb] = useState<SqlDatabase | null>(null);
  const [pythonReady, setPythonReady] = useState(false);
  const jsRunner = useMemo(() => new CodeRunner('js'), []);

  useEffect(() => () => jsRunner.stop(), [jsRunner]);

  const loadHistory = async (tab: HistoryTab) => {
    try {
      const history = await getQueryHistory(tab);
      setHistoryList(history);
    } catch {
      setHistoryList([]);
    }
  };

  const loadSQLWasm = async () => {
    setIsLoading(true);
    try {
      const instance = await initSqlWasm();
      setDb(instance);
      setConsoleOutput(['SQLite Database initialized successfully with mock tables (Customers, Orders, Products, Employee, etc.).']);
    } catch (err) {
      console.error('Failed to init sqlite wasm:', err);
      setConsoleOutput([`Failed to load SQLite WebAssembly: ${err instanceof Error ? err.message : String(err)}`]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPythonRuntime = async () => {
    setIsLoading(true);
    setConsoleOutput(['Loading Python (Pyodide) from cdn.jsdelivr.net… (first load downloads several MB)']);
    const res = await getSharedPythonRunner().init();
    if (res.ok) {
      setPythonReady(true);
      setConsoleOutput(['Python (Pyodide) runtime ready. Code runs in a Web Worker in your browser.']);
    } else {
      setConsoleOutput([`Failed to load Python runtime: ${res.error ?? 'unknown error'}`]);
    }
    setIsLoading(false);
  };

  // Load the runtime for the active tab and its history
  useEffect(() => {
    if (activeTab === 'sql' && !db) {
      loadSQLWasm();
    } else if (activeTab === 'python' && !pythonReady) {
      loadPythonRuntime();
    }
    if (activeTab !== 'html') {
      loadHistory(activeTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run only when the tab changes
  }, [activeTab]);

  const handleRunSQL = async () => {
    if (!db) {
      setConsoleOutput(['SQLite engine is loading or unavailable.']);
      return;
    }

    try {
      // The playground is meant to be stateful (CREATE/INSERT persist for the session),
      // so run directly on the database, but always free the prepared statement.
      const stmt = db.prepare(sqlCode);
      const rows: Record<string, unknown>[] = [];
      try {
        while (stmt.step()) {
          rows.push(stmt.getAsObject());
        }
      } finally {
        stmt.free();
      }
      setQueryResults(rows);
      setConsoleOutput([`Query executed successfully. Returned ${rows.length} rows.`]);

      // Save query history
      await saveQueryHistory('sql', sqlCode);
      loadHistory('sql');
    } catch (err) {
      setConsoleOutput([`SQL Error: ${err instanceof Error ? err.message : String(err)}`]);
      setQueryResults([]);
    }
  };

  const showRunnerResult = (res: RunnerResponse, emptyMessage: string, errorPrefix: string) => {
    const lines = res.logs.map(l => (l.level === 'error' || l.level === 'warn' ? `[${l.level}] ${l.text}` : l.text));
    if (res.ok && res.value !== undefined) lines.push(`➔ Return Value: ${res.value}`);
    if (!res.ok) lines.push(`${errorPrefix}: ${res.error ?? 'unknown error'}`);
    setConsoleOutput(lines.length > 0 ? lines : [emptyMessage]);
  };

  const handleRunJS = async () => {
    setIsLoading(true);
    // Runs once, in a Web Worker with a timeout (an infinite loop is terminated).
    const res = await jsRunner.run(jsCode, { reportValue: true });
    setIsLoading(false);
    showRunnerResult(res, 'Code executed successfully.', 'Runtime JS Error');
    if (res.ok) {
      await saveQueryHistory('js', jsCode);
      loadHistory('js');
    }
  };

  const handleRunPython = async () => {
    if (!pythonReady) {
      setConsoleOutput(['Python runtime is loading...']);
      return;
    }
    setIsLoading(true);
    const res = await getSharedPythonRunner().run(pyCode);
    setIsLoading(false);
    showRunnerResult(res, 'Python script finished with no outputs.', 'Python Error');
    if (res.timedOut) setPythonReady(false);
    if (res.ok) {
      await saveQueryHistory('python', pyCode);
      loadHistory('python');
    }
  };

  const handleRun = () => {
    if (activeTab === 'sql') handleRunSQL();
    if (activeTab === 'js') handleRunJS();
    if (activeTab === 'python') handleRunPython();
  };

  const handleClearHistory = async () => {
    try {
      if (activeTab === 'html') return;
      await clearQueryHistory(activeTab);
      loadHistory(activeTab);
    } catch (err) {
      console.error(err);
    }
  };

  const exportQuery = () => {
    const code = activeTab === 'sql' ? sqlCode : activeTab === 'js' ? jsCode : pyCode;
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `toolique-playground-snippet.${activeTab}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (activeTab === 'html') {
    return (
      <div className="space-y-6">
        <div className="flex bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl w-max">
          {(['sql', 'js', 'python', 'html'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setConsoleOutput([]);
                setQueryResults([]);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === tab
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-850 dark:hover:text-zinc-250'
              }`}
            >
              {tab === 'sql' ? <Database className="w-3.5 h-3.5" /> : tab === 'js' ? <Code className="w-3.5 h-3.5" /> : tab === 'python' ? <Terminal className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
              {tab === 'sql' ? 'SQLite' : tab === 'js' ? 'JavaScript' : tab === 'python' ? 'Python' : 'HTML & CSS'}
            </button>
          ))}
        </div>
        <HTMLPlayground />
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/50 dark:border-zinc-800/50 pb-4">
        <div className="flex bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl">
          {(['sql', 'js', 'python', 'html'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setConsoleOutput([]);
                setQueryResults([]);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === tab
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-850 dark:hover:text-zinc-250'
              }`}
            >
              {tab === 'sql' ? <Database className="w-3.5 h-3.5" /> : tab === 'js' ? <Code className="w-3.5 h-3.5" /> : tab === 'python' ? <Terminal className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
              {tab === 'sql' ? 'SQLite' : tab === 'js' ? 'JavaScript' : tab === 'python' ? 'Python' : 'HTML & CSS'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportQuery}
            className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:bg-zinc-55 dark:hover:bg-zinc-900 cursor-pointer"
            title="Download Code"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={handleRun}
            disabled={isLoading}
            className="saas-button-primary py-2 px-4 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-white" /> Run
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="col-span-1 lg:col-span-8 rounded-2xl border border-zinc-200 dark:border-zinc-855 overflow-hidden shadow-sm">
          <Editor
            height="320px"
            language={activeTab === 'sql' ? 'sql' : activeTab === 'js' ? 'javascript' : 'python'}
            value={activeTab === 'sql' ? sqlCode : activeTab === 'js' ? jsCode : pyCode}
            onChange={(val: string | undefined) => {
              if (activeTab === 'sql') setSqlCode(val || '');
              if (activeTab === 'js') setJsCode(val || '');
              if (activeTab === 'python') setPyCode(val || '');
            }}
            theme={isDarkTheme ? 'vs-dark' : 'light'}
            options={{
              minimap: { enabled: false },
              fontSize: 12,
              fontFamily: 'Fira Code, monospace',
              automaticLayout: true,
              scrollBeyondLastLine: false,
              padding: { top: 10, bottom: 10 }
            }}
          />
        </div>

        <div className="col-span-1 lg:col-span-4 space-y-4">
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/20 dark:bg-zinc-905/20 space-y-3">
            <h4 className="text-[10px] font-black text-zinc-450 dark:text-zinc-555 uppercase tracking-wider flex justify-between">
              <span>Query History</span>
              {historyList.length > 0 && (
                <button onClick={handleClearHistory} className="text-rose-500 hover:underline cursor-pointer">
                  Clear
                </button>
              )}
            </h4>
            {historyList.length > 0 ? (
              <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                {historyList.slice(0, 3).map((item, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      if (activeTab === 'sql') setSqlCode(item.query);
                      if (activeTab === 'js') setJsCode(item.query);
                      if (activeTab === 'python') setPyCode(item.query);
                    }}
                    className="w-full text-left p-1.5 rounded bg-zinc-100/50 dark:bg-zinc-900/30 text-[10px] font-mono text-zinc-650 truncate block hover:border-indigo-500/20 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition"
                    title={item.query}
                  >
                    {item.query}
                  </button>
                ))}
              </div>
            ) : (
              <span className="block text-[10px] text-zinc-400 py-3 text-center">No history logs.</span>
            )}
          </div>

          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950 text-zinc-800 dark:text-emerald-400 font-mono text-[11px] min-h-[8.5rem] max-h-48 overflow-y-auto space-y-1">
            <div className="text-[10px] font-bold text-zinc-500 border-b border-zinc-200 dark:border-zinc-800/80 pb-1 mb-2">Console output:</div>
            {consoleOutput.length > 0 ? (
              consoleOutput.map((log, index) => (
                <div key={index} className="leading-relaxed whitespace-pre-wrap">{log}</div>
              ))
            ) : (
              <div className="text-zinc-600">Console is idle. Press Run to execute.</div>
            )}
          </div>
        </div>
      </div>

      {activeTab === 'sql' && queryResults.length > 0 && (
        <div className="space-y-2 animate-fade-in text-left">
          <h4 className="text-[9px] font-black text-zinc-400 dark:text-zinc-555 uppercase">SQL Executed Rows</h4>
          <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded-xl text-[10px] max-h-60">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-100 dark:bg-zinc-900 text-zinc-650 border-b border-zinc-200 dark:border-zinc-800">
                  {Object.keys(queryResults[0]).map(key => (
                    <th key={key} className="p-2 font-bold">{key}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/50 dark:divide-zinc-850/80 font-medium">
                {queryResults.map((row, idx) => (
                  <tr key={idx} className="hover:bg-zinc-55/30 dark:hover:bg-zinc-900/30">
                    {Object.values(row).map((val: unknown, cellIdx) => (
                      <td key={cellIdx} className="p-2 text-zinc-800 dark:text-zinc-300 font-mono">{String(val)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
