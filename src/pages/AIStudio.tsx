import { useState } from 'react';
import { Sparkles, Terminal, Code, Cpu, ShieldCheck, Copy, Send } from 'lucide-react';
import SEO from '../components/SEO';

interface AIResult {
  toolId: string;
  prompt: string;
  response: string;
  timestamp: string;
}

const HISTORY_KEY = 'toolique_ai_history';

function loadHistory(): AIResult[] {
  try {
    const saved = localStorage.getItem(HISTORY_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? (parsed as AIResult[]) : [];
  } catch {
    return [];
  }
}

const TEMPLATE_NOTE = 'Offline template (keyword match, no AI model) - review and adapt before use';

/** Pick a regex template from keywords in the request. */
function regexTemplate(text: string): { label: string; pattern: string; sample: string } {
  if ((text.includes('phone') || text.includes('mobile')) && (text.includes('india') || text.includes('+91'))) {
    return { label: 'Indian mobile number (optional +91 / 0 prefix)', pattern: '/^(?:\\+91[\\s-]?|0)?[6-9]\\d{9}$/', sample: '+91 9876543210' };
  }
  if (text.includes('pan')) {
    return { label: 'Indian PAN (format check only)', pattern: '/^[A-Z]{5}[0-9]{4}[A-Z]$/', sample: 'ABCDE1234F' };
  }
  if (text.includes('gst')) {
    return { label: 'GSTIN (format check only, no checksum)', pattern: '/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/', sample: '27ABCDE1234F1Z5' };
  }
  if (text.includes('pin') || text.includes('postal')) {
    return { label: 'Indian PIN code', pattern: '/^[1-9][0-9]{5}$/', sample: '411001' };
  }
  if (text.includes('url') || text.includes('link') || text.includes('website')) {
    return { label: 'http(s) URL (loose)', pattern: '/^https?:\\/\\/[^\\s/$.?#][^\\s]*$/i', sample: 'https://www.toolique.in' };
  }
  return { label: 'Email address (common format, not full RFC 5322)', pattern: '/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$/', sample: 'someone@example.com' };
}

export default function AIStudio() {
  const [activeTool, setActiveTool] = useState<string>('sql-gen');
  const [prompt, setPrompt] = useState<string>('');
  const [output, setOutput] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [history, setHistory] = useState<AIResult[]>(loadHistory);

  const handleCopy = () => {
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    const text = prompt.toLowerCase();
    let resultText = '';
    if (activeTool === 'sql-gen') {
      if (text.includes('customer') && text.includes('order')) {
        resultText = `-- ${TEMPLATE_NOTE}\n-- Template: customers with their order counts\nSELECT \n  c.customer_id,\n  c.first_name,\n  c.last_name,\n  COUNT(o.order_id) AS total_orders\nFROM customers c\nLEFT JOIN orders o ON c.customer_id = o.customer_id\nGROUP BY c.customer_id, c.first_name, c.last_name\nHAVING COUNT(o.order_id) > 0\nORDER BY total_orders DESC;`;
      } else if (text.includes('salary') || text.includes('employee')) {
        resultText = `-- ${TEMPLATE_NOTE}\n-- Template: highest paid employees per department\nWITH RankedEmployees AS (\n  SELECT \n    employee_id,\n    first_name,\n    department_id,\n    salary,\n    DENSE_RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) AS salary_rank\n  FROM employees\n)\nSELECT \n  e.employee_id,\n  e.first_name,\n  d.department_name,\n  e.salary\nFROM RankedEmployees e\nJOIN departments d ON e.department_id = d.department_id\nWHERE e.salary_rank = 1;`;
      } else {
        resultText = `-- ${TEMPLATE_NOTE}\n-- No specific template matched your request; generic recent-rows starter.\n-- Request: ${prompt.replace(/\n/g, ' ')}\nSELECT \n  *\nFROM source_table\nWHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)\nLIMIT 100;`;
      }
    } else if (activeTool === 'test-gen') {
      resultText = `# Test case checklist template\n# ${TEMPLATE_NOTE}\n# Feature: ${prompt.substring(0, 80)}\n\n## Test Case 1: Positive Flow - Valid Inputs\n- **Preconditions**: User has a valid session.\n- **Steps**:\n  1. Enter valid values in all fields.\n  2. Submit.\n- **Expected Result**: Request succeeds and the response matches the expected schema.\n\n## Test Case 2: Boundary Values - Min / Max Limits\n- **Preconditions**: Inputs set to the minimum and maximum supported values.\n- **Steps**: Submit each boundary value.\n- **Expected Result**: Values are accepted or rejected exactly at the documented limits.\n\n## Test Case 3: Error Flow - Empty & Null Fields\n- **Preconditions**: Required fields left empty.\n- **Steps**: Submit.\n- **Expected Result**: Validation rejects the request with a clear message.`;
    } else if (activeTool === 'regex-gen') {
      const tpl = regexTemplate(text);
      resultText = `// ${TEMPLATE_NOTE}\n// Request: ${prompt.replace(/\n/g, ' ')}\n// Matched template: ${tpl.label}\nconst regex = ${tpl.pattern};\n\n// Sample check:\nconsole.log(regex.test(${JSON.stringify(tpl.sample)})); // true`;
    }

    setOutput(resultText);

    // Save to local history (this browser only)
    const newEntry: AIResult = {
      toolId: activeTool,
      prompt: prompt,
      response: resultText,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    };
    const updated = [newEntry, ...history].slice(0, 20);
    setHistory(updated);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      const streakStr = localStorage.getItem('toolique_daily_streak') || '0';
      localStorage.setItem('toolique_daily_streak', (parseInt(streakStr) + 1).toString());
    } catch {
      // Storage unavailable; history just won't persist.
    }
  };

  const tools = [
    { id: 'sql-gen', name: 'SQL Template Generator', desc: 'Picks a starter SQL query template from keywords in your request.', icon: Code },
    { id: 'test-gen', name: 'Test Case Template', desc: 'Positive / boundary / error test-case checklist for a feature.', icon: ShieldCheck },
    { id: 'regex-gen', name: 'Regex Template Picker', desc: 'Common patterns (email, Indian mobile, PAN, GSTIN, PIN, URL) by keyword.', icon: Terminal }
  ];

  return (
    <div className="space-y-8 text-left animate-fadeIn">
      <SEO 
        title="Template Studio (SQL, Test Cases, Regex) | Toolique" 
        description="Offline template generators for starter SQL queries, QA test-case checklists, and common regex patterns. Keyword-based templates that run in your browser - no AI model involved."
      />

      {/* Header Banner */}
      <div className="relative p-8 md:p-12 rounded-3xl overflow-hidden bg-gradient-to-br from-indigo-950 via-zinc-950 to-zinc-900 border border-zinc-800 shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-3 relative z-10 max-w-xl">
          <span className="px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/25">
            Template Studio
          </span>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">Offline Template Generators</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Starter SQL queries, test-case checklists and common regex patterns, picked from a built-in template library by keywords in your request. This is not an AI model: nothing is sent to a server, and every output should be reviewed before use.
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/10 animate-pulse relative z-10">
          <Sparkles className="w-8 h-8" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Sidebar Tools Selector */}
        <div className="lg:col-span-4 space-y-4">
          <span className="text-[10px] font-black uppercase tracking-wider text-zinc-450 dark:text-zinc-500 block mb-1 pl-1">
            Available Generators
          </span>
          <div className="space-y-2">
            {tools.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setActiveTool(t.id);
                    setPrompt('');
                    setOutput('');
                  }}
                  className={`w-full p-4 rounded-2xl border text-left transition-all duration-300 cursor-pointer flex items-start gap-4.5 ${
                    activeTool === t.id
                      ? 'bg-indigo-500/5 border-indigo-500/30 text-indigo-700 dark:text-indigo-400 shadow-md shadow-indigo-500/[0.02]'
                      : 'bg-white dark:bg-zinc-900/60 border-zinc-200/60 dark:border-zinc-800/60 text-zinc-700 dark:text-zinc-455 hover:bg-zinc-50 dark:hover:bg-zinc-855/40'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl ${
                    activeTool === t.id ? 'bg-indigo-500/10 text-indigo-650 dark:text-indigo-400' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-zinc-900 dark:text-white">{t.name}</h3>
                    <p className="text-[11px] text-zinc-400 dark:text-zinc-500 font-medium leading-relaxed mt-1">{t.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="saas-card p-5 text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
            <strong className="text-zinc-700 dark:text-zinc-200">How it works:</strong> each generator matches keywords in your text against a small set of hand-written templates. Output is deterministic and generated locally; it is not written by a language model.
          </div>
        </div>

        {/* Input & Output Workspace */}
        <div className="lg:col-span-8 space-y-6">
          <div className="saas-card p-6 space-y-5">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-150 dark:border-zinc-850">
              <span className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">
                {tools.find(t => t.id === activeTool)?.name || 'Query Editor'}
              </span>
              <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-bold bg-zinc-100 dark:bg-zinc-855 px-2.5 py-1 rounded-lg">
                <Cpu className="w-3 h-3 text-indigo-500" />
                <span>Offline templates</span>
              </div>
            </div>

            {/* Prompt Input Area */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500">
                Describe what you need (keywords pick the template):
              </label>
              <div className="relative">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={
                    activeTool === 'sql-gen' 
                      ? 'Example: "Find all customers who made orders with total price > 500 in the last 30 days"' 
                      : activeTool === 'test-gen'
                      ? 'Example: "Create QA test cases for an email validation field on user sign-up page"'
                      : 'Example: "Regex to validate Indian phone numbers starting with +91 or 0"'
                  }
                  rows={4}
                  className="w-full bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-850 rounded-2xl p-4 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-indigo-500 transition-all font-semibold leading-relaxed placeholder-zinc-400 dark:placeholder-zinc-650"
                />
                <button
                  onClick={handleGenerate}
                  disabled={!prompt.trim()}
                  className="absolute bottom-4 right-4 px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-extrabold text-xs shadow-md hover:shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Generate</span>
                </button>
              </div>
            </div>

            {/* Generated Code Output Panel */}
            {output && (
              <div className="space-y-2 pt-2 animate-fadeIn">
                <div className="flex justify-between items-center text-[10px] font-extrabold text-zinc-450 dark:text-zinc-500 uppercase tracking-wider">
                  <span>Template Output</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopy}
                      className="px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-850 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition flex items-center gap-1.5 cursor-pointer text-[10px]"
                    >
                      <Copy className="w-3 h-3 text-zinc-500" />
                      <span>{copied ? 'Copied' : 'Copy Code'}</span>
                    </button>
                  </div>
                </div>
                <pre className="w-full overflow-x-auto bg-zinc-950 text-emerald-450 dark:text-emerald-400 p-5 rounded-2xl font-mono text-[11px] leading-relaxed border border-zinc-850/80 text-left">
                  <code>{output}</code>
                </pre>
              </div>
            )}
          </div>

          {/* History log */}
          {history.length > 0 && (
            <div className="saas-card p-6 space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-zinc-450 dark:text-zinc-500">
                Recent Requests (saved in this browser)
              </h3>
              <div className="space-y-3">
                {history.map((h, i) => (
                  <button
                    type="button"
                    key={i}
                    onClick={() => {
                      setActiveTool(h.toolId);
                      setPrompt(h.prompt);
                      setOutput(h.response);
                    }}
                    aria-label={`Restore request "${h.prompt}" from ${h.timestamp}`}
                    className="w-full text-left p-3.5 rounded-xl border border-zinc-100 dark:border-zinc-850/60 bg-zinc-50 dark:bg-zinc-900/40 hover:bg-zinc-100 dark:hover:bg-zinc-855/80 cursor-pointer flex justify-between items-center transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-indigo-500" />
                      <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 truncate max-w-[200px] md:max-w-md">
                        {h.prompt}
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-semibold">{h.timestamp}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
