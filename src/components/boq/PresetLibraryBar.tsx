import { useMemo, useState } from 'react';
import { Check, Info, Search, Sparkles, X } from 'lucide-react';
import {
  PRESET_CATEGORIES,
  PROJECT_PRESETS,
  type PresetCategoryId,
  type ProjectPreset,
} from '../../data/boqPresets';

interface PresetLibraryBarProps {
  activePresetId: string;
  onSelectPreset: (preset: ProjectPreset) => void;
}

type PresetTab = 'quick' | PresetCategoryId;

export default function PresetLibraryBar({
  activePresetId,
  onSelectPreset,
}: PresetLibraryBarProps) {
  const [activeTab, setActiveTab] = useState<PresetTab>('quick');
  const [searchQuery, setSearchQuery] = useState('');

  const quickPresets = useMemo(
    () => PROJECT_PRESETS.filter((p) => p.isQuickPopular),
    []
  );

  const visiblePresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return PROJECT_PRESETS.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.tag.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.desc.toLowerCase().includes(q)
      );
    }
    if (activeTab === 'quick') {
      return quickPresets;
    }
    return PROJECT_PRESETS.filter((p) => p.category === activeTab);
  }, [activeTab, quickPresets, searchQuery]);

  const activePreset = useMemo(
    () => PROJECT_PRESETS.find((p) => p.id === activePresetId),
    [activePresetId]
  );

  const isSearching = searchQuery.trim().length > 0;
  const isQuickMode = !isSearching && activeTab === 'quick';

  return (
    <div className="p-4 sm:p-5 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm space-y-3.5 backdrop-blur-sm">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-xs flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-700 dark:text-zinc-200">
                Quick Project Presets
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                {PROJECT_PRESETS.length} Templates
              </span>
            </div>
            {activePreset ? (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                Active:{' '}
                <strong className="text-zinc-900 dark:text-white">{activePreset.name}</strong>
                <span className="mx-1.5 text-zinc-300 dark:text-zinc-700">•</span>
                <span className="text-teal-600 dark:text-teal-400 font-semibold">
                  {activePreset.defaultCategories.length} BOQ categories
                </span>
                <span className="mx-1.5 text-zinc-300 dark:text-zinc-700 hidden sm:inline">•</span>
                <span className="hidden sm:inline font-mono text-[10px]">
                  {activePreset.concreteGrade} / {activePreset.steelGrade}
                </span>
              </p>
            ) : (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                Custom configuration • Click any template to load editable assumptions
              </p>
            )}
          </div>
        </div>

        {/* Search + Preliminary Tag */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search all ${PROJECT_PRESETS.length} presets...`}
              className="saas-input py-1.5 pl-8 pr-8 text-xs bg-zinc-50/80 dark:bg-zinc-950/60"
            />
            {isSearching && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Pill Strip (Always Accessible, Clean Horizontal Flow) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        <button
          type="button"
          onClick={() => {
            setSearchQuery('');
            setActiveTab('quick');
          }}
          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition whitespace-nowrap border inline-flex items-center gap-1.5 shrink-0 ${
            isQuickMode
              ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
              : 'bg-zinc-50 dark:bg-zinc-950/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-teal-400'
          }`}
        >
          <span>✨</span>
          <span>Quick Picks</span>
          <span
            className={`text-[10px] px-1.5 rounded-full font-mono ${
              isQuickMode
                ? 'bg-white/20 text-white'
                : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-500'
            }`}
          >
            {quickPresets.length}
          </span>
        </button>

        {PRESET_CATEGORIES.map((cat) => {
          const count = PROJECT_PRESETS.filter((p) => p.category === cat.id).length;
          const isSelected = !isSearching && activeTab === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveTab(cat.id);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition whitespace-nowrap border inline-flex items-center gap-1.5 shrink-0 ${
                isSelected
                  ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                  : 'bg-zinc-50 dark:bg-zinc-950/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-teal-400'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.shortLabel}</span>
              <span
                className={`text-[10px] px-1.5 rounded-full font-mono ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Preset Cards Grid */}
      {visiblePresets.length === 0 ? (
        <div className="p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-950/50 border border-dashed border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-500">
          No presets matched &ldquo;{searchQuery}&rdquo;. Try searching e.g. <em>Hospital</em>, <em>PEB</em>, <em>Villa</em>, or <em>Water Tank</em>.
        </div>
      ) : (
        <div
          className={
            isQuickMode
              ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5'
              : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 max-h-72 overflow-y-auto pr-1 pt-0.5'
          }
        >
          {visiblePresets.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`group p-3 rounded-2xl border text-left transition-all duration-200 flex flex-col justify-between min-h-[108px] relative ${
                  isActive
                    ? 'bg-gradient-to-br from-teal-50 via-white to-emerald-50/80 dark:from-teal-950/60 dark:via-zinc-900 dark:to-emerald-950/30 border-teal-500 ring-2 ring-teal-500/15 shadow-sm text-zinc-900 dark:text-white'
                    : 'bg-zinc-50/70 dark:bg-zinc-950/50 border-zinc-200/80 dark:border-zinc-800/80 text-zinc-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-900 hover:border-teal-400/80 dark:hover:border-teal-700 hover:-translate-y-0.5 hover:shadow-sm'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-base border shrink-0 transition ${
                        isActive
                          ? 'bg-white dark:bg-zinc-900 border-teal-200 dark:border-teal-800 shadow-2xs'
                          : 'bg-white dark:bg-zinc-900 border-zinc-200/70 dark:border-zinc-800 group-hover:border-teal-300'
                      }`}
                    >
                      {preset.icon}
                    </span>

                    <div className="flex items-center gap-1 min-w-0">
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border truncate max-w-[84px] ${
                          isActive
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 border-zinc-200/80 dark:border-zinc-700'
                        }`}
                      >
                        {preset.tag}
                      </span>
                      {isActive && (
                        <span className="w-4 h-4 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-xs font-extrabold leading-snug text-zinc-900 dark:text-white line-clamp-2">
                    {preset.name}
                  </div>
                </div>

                <div className="pt-2 mt-2 border-t border-zinc-200/60 dark:border-zinc-800/70 flex items-center justify-between gap-1 text-[10px]">
                  <span className="text-zinc-500 dark:text-zinc-400 truncate font-medium">
                    {preset.desc}
                  </span>
                  <span className="font-mono font-bold text-zinc-400 dark:text-zinc-500 shrink-0">
                    {preset.concreteGrade}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Preliminary Disclaimer & Preset Assumption Line */}
      <div className="px-3 py-2 rounded-xl bg-zinc-50/90 dark:bg-zinc-950/60 border border-zinc-200/60 dark:border-zinc-800/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-1.5 min-w-0">
          <Info className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
          <span className="truncate">
            {activePreset
              ? activePreset.assumptionNote
              : 'Preliminary estimates based on configurable assumptions — all parameters & BOQ quantities are editable.'}
          </span>
        </div>
        <span className="text-[10px] font-semibold text-zinc-400 shrink-0">
          Preliminary estimate • Editable
        </span>
      </div>
    </div>
  );
}
