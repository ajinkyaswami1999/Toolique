import { useId, useMemo } from 'react';
import { CheckCheck, ChevronDown, ChevronUp, Search, Terminal } from 'lucide-react';
import { troubleshootingGuides } from '../../data/biometricDevices';

const CATEGORIES = [
  { id: 'all', label: 'All Issues' },
  { id: 'hardware', label: 'Hardware/USB' },
  { id: 'service', label: 'RD Service' },
  { id: 'browser', label: 'Browser/SSL' },
  { id: 'registration', label: 'Registration' },
  { id: 'driver', label: 'Driver' },
];

interface Props {
  query: string;
  onQueryChange: (q: string) => void;
  category: string;
  onCategoryChange: (c: string) => void;
  expandedId: string | null;
  onExpandedChange: (id: string | null) => void;
  copy: (text: string, key: string) => void;
  copiedKey: string | null;
}

export default function TroubleshootTab({ query, onQueryChange, category, onCategoryChange, expandedId, onExpandedChange, copy, copiedKey }: Props) {
  const searchId = useId();
  const guides = useMemo(() => {
    const q = query.toLowerCase().trim();
    return troubleshootingGuides.filter(
      (g) =>
        (category === 'all' || g.category === category) &&
        (!q ||
          g.title.toLowerCase().includes(q) ||
          g.errorCode?.toLowerCase().includes(q) ||
          g.rootCause.toLowerCase().includes(q) ||
          g.symptoms.some((s) => s.toLowerCase().includes(q)))
    );
  }, [query, category]);
  const categories = CATEGORIES.filter((c) => c.id === 'all' || troubleshootingGuides.some((g) => g.category === c.id));

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <label htmlFor={searchId} className="sr-only">
            Search error code or symptom
          </label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search error code (e.g. 1140, 720), port, SSL, or driver symptom…"
            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0" role="group" aria-label="Filter by category">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={category === cat.id}
              onClick={() => onCategoryChange(cat.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                category === cat.id
                  ? 'bg-emerald-600 text-white font-semibold shadow-xs'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        {guides.length === 0 && <p className="text-xs text-zinc-500 text-center py-6">No guides match. Try another search or category.</p>}
        {guides.map((guide) => {
          const isExpanded = expandedId === guide.id;
          const panelId = `guide-panel-${guide.id}`;
          return (
            <div key={guide.id} id={guide.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden transition-all scroll-mt-24">
              <button
                type="button"
                onClick={() => onExpandedChange(isExpanded ? null : guide.id)}
                aria-expanded={isExpanded}
                aria-controls={panelId}
                className="w-full text-left p-3 sm:p-3.5 flex items-start justify-between gap-3 cursor-pointer select-none hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20"
              >
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap mb-1">
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">{guide.categoryLabel}</span>
                    {guide.errorCode && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                        {guide.errorCode}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xs sm:text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">{guide.title}</h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-1">
                    <strong>Root cause:</strong> {guide.rootCause}
                  </p>
                </div>
                <div className="text-zinc-400 shrink-0 mt-0.5" aria-hidden="true">
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {isExpanded && (
                <div id={panelId} className="px-3.5 pb-3.5 pt-1.5 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3 text-xs">
                  <div>
                    <strong className="text-zinc-900 dark:text-zinc-200 block mb-1">Common symptoms:</strong>
                    <ul className="list-disc list-inside space-y-0.5 text-zinc-600 dark:text-zinc-400 pl-1 text-[11px]">
                      {guide.symptoms.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded-lg p-3">
                    <strong className="text-emerald-900 dark:text-emerald-200 block mb-1.5 text-xs">Step-by-step resolution:</strong>
                    <ol className="list-decimal list-inside space-y-1.5 text-emerald-800 dark:text-emerald-300 text-[11px]">
                      {guide.resolutionSteps.map((step, i) => {
                        const code = step.match(/`([^`]+)`/)?.[1] ?? null;
                        const key = `cmd-${guide.id}-${i}`;
                        return (
                          <li key={i} className="leading-relaxed">
                            <span>{step}</span>
                            {code && (
                              <div className="mt-1">
                                <button
                                  type="button"
                                  onClick={() => copy(code, key)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 hover:bg-emerald-200 dark:hover:bg-emerald-800 text-[10px] font-mono font-semibold text-emerald-800 dark:text-emerald-200 transition-all cursor-pointer"
                                  title="Copy command to clipboard"
                                >
                                  {copiedKey === key ? (
                                    <>
                                      <CheckCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                      <span>Copied!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Terminal className="w-3 h-3" aria-hidden="true" />
                                      <span>Copy: {code}</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] text-zinc-400 pt-2 border-t border-zinc-100 dark:border-zinc-800 font-mono">
                    <span>Applies to: {guide.affectedDevices.join(', ')}</span>
                    <span>{guide.windowsVersions.join(' • ')}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
