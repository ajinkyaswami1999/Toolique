import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { searchTools } from '../data/tools/searchIndex';
import { TOOL_COUNT_LABEL } from '../data/siteStats';
import LucideIcon from './LucideIcon';
import { getToolCanonicalPath } from '../utils/canonicalRouting';

interface HeaderSearchModalProps {
  onClose: () => void;
}

const CATEGORIES_LIST = [
  { id: 'all', label: `All (${TOOL_COUNT_LABEL})` },
  { id: 'finance', label: 'Finance & Tax' },
  { id: 'developer', label: 'Developer' },
  { id: 'architecture', label: 'Architecture & Civil' },
  { id: 'qa', label: 'QA Engineering' },
  { id: 'pdf', label: 'PDF Suite' },
  { id: 'compliance', label: 'Compliance & Legal' },
  { id: 'math-studio', label: 'Math Studio' },
  { id: '3d-printing', label: '3D Maker' },
  { id: 'economics', label: 'Economics' },
];

const POPULAR_IDS = new Set([
  'BuildingFeasibilityChecker',
  'GSTCalculator',
  'SIPCalculator',
  'IncomeTaxCalculator',
  'SQLFormatter',
  'JSONFormatter',
  'ApiTester',
  'TestCaseGenerator',
]);

export default function HeaderSearchModal({ onClose }: HeaderSearchModalProps) {
  const [navQuery, setNavQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState<string>('all');
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const navigate = useNavigate();
  const modalInputRef = useRef<HTMLInputElement>(null);
  const searchResultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => modalInputRef.current?.focus(), 30);
    return () => clearTimeout(timer);
  }, []);

  const popularDefaultTools = useMemo(
    () => searchTools.filter((t) => POPULAR_IDS.has(t.id)),
    []
  );

  const activeResults = useMemo(() => {
    let list = searchTools;
    if (searchCategory !== 'all') {
      if (searchCategory === 'developer') {
        list = list.filter((t) => ['developer', 'web', 'security'].includes(t.category));
      } else if (searchCategory === 'compliance') {
        list = list.filter((t) =>
          ['compliance', 'dpdp-privacy', 'rbi-financial', 'uidai-aadhaar', 'audit-evidence'].includes(
            t.category
          )
        );
      } else {
        list = list.filter((t) => t.category === searchCategory);
      }
    }

    if (!navQuery.trim()) {
      return searchCategory === 'all' ? popularDefaultTools : list.slice(0, 10);
    }

    const query = navQuery.toLowerCase().trim();
    return list
      .filter(
        (tool) =>
          (tool.name || '').toLowerCase().includes(query) ||
          (tool.category || '').toLowerCase().includes(query) ||
          (tool.shortDescription || '').toLowerCase().includes(query) ||
          (tool.keywords || []).some((k) => k.toLowerCase().includes(query))
      )
      .slice(0, 15);
  }, [navQuery, searchCategory, popularDefaultTools]);

  useEffect(() => {
    if (selectedIndex >= 0 && searchResultsRef.current) {
      const activeElement = searchResultsRef.current.children[selectedIndex] as HTMLElement;
      if (activeElement) {
        activeElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedIndex]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIndex >= 0 && selectedIndex < activeResults.length) {
      const selectedTool = activeResults[selectedIndex];
      navigate(getToolCanonicalPath(selectedTool.category, selectedTool.slug));
      onClose();
      return;
    }
    if (navQuery.trim()) {
      navigate(`/tools?q=${encodeURIComponent(navQuery.trim())}`);
      onClose();
    }
  };

  const handleKeyDownInSearch = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < activeResults.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : activeResults.length - 1));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-3 sm:px-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm transition-opacity"
        aria-hidden="true"
      />

      <div
        className="relative w-full max-w-2xl bg-white dark:bg-[#0f1422] border border-zinc-200/90 dark:border-zinc-800/90 rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.35)] overflow-hidden flex flex-col z-50 max-h-[85vh]"
        role="dialog"
        aria-modal="true"
        aria-label="Command Search Palette"
      >
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center border-b border-zinc-100 dark:border-zinc-800/80 px-4 sm:px-5 py-4 gap-3 bg-white/50 dark:bg-zinc-900/30"
        >
          <Search className="w-5 h-5 text-indigo-500 dark:text-indigo-400 shrink-0" />
          <input
            ref={modalInputRef}
            type="text"
            value={navQuery}
            onChange={(e) => {
              setNavQuery(e.target.value);
              setSelectedIndex(-1);
            }}
            onKeyDown={handleKeyDownInSearch}
            placeholder={`Search ${TOOL_COUNT_LABEL} tools, formulas, SQL, GST, 3D printing, FAR/FSI...`}
            className="flex-grow bg-transparent border-none outline-none text-sm sm:text-base font-bold text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500"
          />

          {navQuery && (
            <button
              type="button"
              onClick={() => {
                setNavQuery('');
                setSelectedIndex(-1);
              }}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer transition"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <kbd className="hidden sm:inline-flex text-[10px] font-bold text-zinc-400 dark:text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700">
            ESC
          </kbd>
        </form>

        <div className="px-4 py-2 border-b border-zinc-100 dark:border-zinc-800/60 bg-zinc-50/60 dark:bg-zinc-900/40 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {CATEGORIES_LIST.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSearchCategory(cat.id);
                setSelectedIndex(-1);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition cursor-pointer ${
                searchCategory === cat.id
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700 border border-zinc-200/60 dark:border-zinc-700/60'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div
          ref={searchResultsRef}
          className="overflow-y-auto p-2 sm:p-3 space-y-1.5 max-h-[50vh] min-h-[160px]"
        >
          <div className="flex items-center justify-between px-3 py-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-450 dark:text-zinc-500">
              {navQuery.trim() ? `Search Results (${activeResults.length})` : 'Popular & Frequently Used'}
            </span>
            <span className="text-[10px] font-medium text-zinc-400">
              {navQuery.trim() ? 'Press Enter to open' : 'Quick Launch'}
            </span>
          </div>

          {activeResults.length > 0 ? (
            activeResults.map((tool, idx) => {
              const isHighlighted = idx === selectedIndex;
              return (
                <Link
                  key={tool.id}
                  to={getToolCanonicalPath(tool.category, tool.slug)}
                  onClick={onClose}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl transition-all text-left group ${
                    isHighlighted
                      ? 'bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-800/80 text-indigo-900 dark:text-indigo-100 shadow-2xs'
                      : 'hover:bg-zinc-50 dark:hover:bg-zinc-900/60 text-zinc-800 dark:text-zinc-200 border border-transparent'
                  }`}
                >
                  <div
                    className={`p-2 rounded-xl shrink-0 transition-transform ${
                      isHighlighted
                        ? 'bg-indigo-600 text-white shadow-xs scale-105'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200/50 dark:border-zinc-700'
                    }`}
                  >
                    <LucideIcon name={tool.icon} className="w-4 h-4" />
                  </div>

                  <div className="flex-grow min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-black text-zinc-900 dark:text-white truncate">
                        {tool.name}
                      </span>
                      {tool.id === 'BuildingFeasibilityChecker' && (
                        <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300/50">
                          172+ Bye-Laws
                        </span>
                      )}
                    </div>
                    <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5 font-medium">
                      {tool.shortDescription}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800/80 px-2 py-0.5 rounded-md border border-zinc-200/60 dark:border-zinc-700/60">
                      {tool.category}
                    </span>
                    <ArrowRight
                      className={`w-3.5 h-3.5 transition-transform ${
                        isHighlighted
                          ? 'text-indigo-600 dark:text-indigo-400 translate-x-1'
                          : 'text-zinc-400 opacity-0 group-hover:opacity-100'
                      }`}
                    />
                  </div>
                </Link>
              );
            })
          ) : (
            <div className="py-12 px-4 text-center space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 flex items-center justify-center mx-auto">
                <Search className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                No tools found for "{navQuery}"
              </p>
              <p className="text-[11px] text-zinc-400 max-w-sm mx-auto">
                Try searching with alternate terms or press Enter to run a global search on the Tools Directory.
              </p>
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-900/80 flex items-center justify-between text-[11px] text-zinc-400">
          <div className="hidden sm:flex items-center gap-4">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 font-bold text-[10px]">↑</kbd>
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 font-bold text-[10px]">↓</kbd>
              <span>Navigate</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 font-bold text-[10px]">↵</kbd>
              <span>Open Tool</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 font-bold text-[10px]">ESC</kbd>
              <span>Close</span>
            </span>
          </div>

          <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-3 font-medium">
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
              {TOOL_COUNT_LABEL} Client-Side Tools
            </span>
            <Link
              to={`/tools?q=${encodeURIComponent(navQuery)}`}
              onClick={onClose}
              className="font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              <span>Directory View</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
