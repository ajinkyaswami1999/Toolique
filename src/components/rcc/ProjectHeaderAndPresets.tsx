import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FolderOpen,
  Layers,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ProjectFloor, RCCBOQMemberItem } from '../../utils/rcc/boqCalculator';
import {
  RCC_PRESET_CATEGORIES,
  RCC_PROJECT_PRESETS,
  type RCCPresetCategory,
  type RCCProjectPreset,
} from '../../utils/rcc/presets';
import type { RCCProjectMetadata } from '../../utils/rcc/reportGenerator';

export interface SavedRCCProjectRecord {
  id: string;
  updatedAt: string;
  metadata: RCCProjectMetadata;
  floors: ProjectFloor[];
  boqItems: RCCBOQMemberItem[];
}

interface ProjectHeaderAndPresetsProps {
  project: RCCProjectMetadata;
  onUpdateProject: (patch: Partial<RCCProjectMetadata>) => void;
  savedProjects: SavedRCCProjectRecord[];
  activeSavedId: string;
  onNewProject: () => void;
  onSaveProject: () => void;
  onLoadProject: (recordId: string) => void;
  onDuplicateProject: () => void;
  onDeleteProject: (recordId: string) => void;
  onExportProjectJSON: () => void;
  onImportProjectJSON: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onApplyPreset: (preset: RCCProjectPreset) => void;
  floors: ProjectFloor[];
  activeFloorId: string;
  boqItems: RCCBOQMemberItem[];
  onSelectFloor: (floorId: string) => void;
  onAddFloor: (name: string) => void;
  onDuplicateFloor: (sourceFloorId: string, newName: string) => void;
  onCopyFloorMembers: (sourceFloorId: string, targetFloorId: string) => void;
  onDeleteFloor: (floorId: string) => void;
}

export default function ProjectHeaderAndPresets({
  project,
  onUpdateProject,
  savedProjects,
  activeSavedId,
  onNewProject,
  onSaveProject,
  onLoadProject,
  onDuplicateProject,
  onDeleteProject,
  onExportProjectJSON,
  onImportProjectJSON,
  onApplyPreset,
  floors,
  activeFloorId,
  boqItems,
  onSelectFloor,
  onAddFloor,
  onDuplicateFloor,
  onCopyFloorMembers,
  onDeleteFloor,
}: ProjectHeaderAndPresetsProps) {
  const [showProjectPanel, setShowProjectPanel] = useState(false);
  const [showPresetsPanel, setShowPresetsPanel] = useState(false);
  const [presetCat, setPresetCat] = useState<RCCPresetCategory | 'all'>('residential');
  const [presetSearch, setPresetSearch] = useState('');
  const [activePresetId, setActivePresetId] = useState<string>('');
  const [newFloorName, setNewFloorName] = useState('');
  const [copyTargetFloorId, setCopyTargetFloorId] = useState('');

  const filteredPresets = RCC_PROJECT_PRESETS.filter((p) => {
    const matchesCat = presetCat === 'all' || p.category === presetCat;
    const q = presetSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.tag.toLowerCase().includes(q) ||
      p.projectTypeLabel.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const handleQuickAddFloor = () => {
    const clean = newFloorName.trim();
    if (!clean) return;
    onAddFloor(clean);
    setNewFloorName('');
  };

  return (
    <div className="space-y-3">
      {/* Compact Project & Preset Control Strip */}
      <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-zinc-900 dark:text-white truncate">
                  {project.projectName}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
                  {floors.length} Floor{floors.length > 1 ? 's' : ''} • {boqItems.length} BOQ Member{boqItems.length === 1 ? '' : 's'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {project.clientName ? `Client: ${project.clientName} • ` : ''}
                {project.projectLocation || 'India'} • {project.calculationDate}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowPresetsPanel(!showPresetsPanel)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 ${
                showPresetsPanel
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Project Presets ({RCC_PROJECT_PRESETS.length})</span>
              {showPresetsPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setShowProjectPanel(!showProjectPanel)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:border-indigo-400 transition inline-flex items-center gap-1.5"
            >
              <FolderOpen className="w-3.5 h-3.5 text-indigo-500" />
              <span>Project Manager</span>
              {showProjectPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={onSaveProject}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition inline-flex items-center gap-1 shadow-2xs"
              title="Save project locally in browser"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </div>
        </div>

        {/* Collapsible Project Metadata & Saved Projects Manager */}
        {showProjectPanel && (
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-3 animate-fadeIn">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Project Name</label>
                <input
                  type="text"
                  value={project.projectName}
                  onChange={(e) => onUpdateProject({ projectName: e.target.value })}
                  className="saas-input py-1.5 px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Client Name</label>
                <input
                  type="text"
                  value={project.clientName}
                  onChange={(e) => onUpdateProject({ clientName: e.target.value })}
                  placeholder="Optional"
                  className="saas-input py-1.5 px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Project Location</label>
                <input
                  type="text"
                  value={project.projectLocation}
                  onChange={(e) => onUpdateProject({ projectLocation: e.target.value })}
                  placeholder="City / State"
                  className="saas-input py-1.5 px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Project Type</label>
                <select
                  value={project.projectType}
                  onChange={(e) => onUpdateProject({ projectType: e.target.value })}
                  className="saas-select py-1.5 px-2.5 text-xs"
                >
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                  <option value="Institutional">Institutional</option>
                  <option value="Industrial">Industrial</option>
                  <option value="Infrastructure">Infrastructure</option>
                  <option value="Special Structure">Special Structure</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Calculation Date</label>
                <input
                  type="date"
                  value={project.calculationDate}
                  onChange={(e) => onUpdateProject({ calculationDate: e.target.value })}
                  className="saas-input py-1.5 px-2.5 text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/70">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onNewProject}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-xs font-bold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New</span>
                </button>
                <button
                  type="button"
                  onClick={onDuplicateProject}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-xs font-bold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Duplicate</span>
                </button>
                <button
                  type="button"
                  onClick={onExportProjectJSON}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-xs font-bold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>
                <label className="px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-xs font-bold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import JSON</span>
                  <input type="file" accept=".json" onChange={onImportProjectJSON} className="hidden" />
                </label>
              </div>

              {savedProjects.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <select
                    value={activeSavedId}
                    onChange={(e) => {
                      if (e.target.value) onLoadProject(e.target.value);
                    }}
                    className="saas-select py-1 px-2 text-xs max-w-[210px]"
                  >
                    <option value="">Load Saved Project ({savedProjects.length})...</option>
                    {savedProjects.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.metadata.projectName} ({sp.boqItems.length} items)
                      </option>
                    ))}
                  </select>
                  {activeSavedId && (
                    <button
                      type="button"
                      onClick={() => onDeleteProject(activeSavedId)}
                      className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 hover:bg-rose-100"
                      title="Delete saved project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Collapsible Categorized Project Presets */}
        {showPresetsPanel && (
          <div className="pt-3.5 border-t border-zinc-100 dark:border-zinc-800 space-y-3.5 animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setPresetCat('all')}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                    presetCat === 'all'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-indigo-400'
                  }`}
                >
                  All ({RCC_PROJECT_PRESETS.length})
                </button>
                {RCC_PRESET_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setPresetCat(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                      presetCat === cat.id
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-indigo-400'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={presetSearch}
                  onChange={(e) => setPresetSearch(e.target.value)}
                  placeholder="Search RCC presets..."
                  className="saas-input py-1.5 pl-8 pr-2.5 text-xs"
                />
              </div>
            </div>

            {filteredPresets.length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-500">
                No RCC presets matched &ldquo;{presetSearch}&rdquo;. Try clearing the search filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                {filteredPresets.map((preset) => {
                  const isActive = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setActivePresetId(preset.id);
                        onApplyPreset(preset);
                        setShowPresetsPanel(false);
                      }}
                      className={`group relative p-3.5 rounded-2xl border text-left transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between min-h-[104px] ${
                        isActive
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
                          : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 hover:border-indigo-400 hover:shadow-xs'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-2">
                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                          {preset.tag}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                            {preset.defaultMixGrade}
                          </span>
                          {isActive && (
                            <span className="w-4 h-4 rounded-full bg-indigo-600 text-white inline-flex items-center justify-center">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-xs font-extrabold text-zinc-900 dark:text-white leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {preset.name}
                      </div>
                      <div className="pt-2 mt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-[10px] text-zinc-500 dark:text-zinc-400">
                        <span>{preset.floors.length} floor{preset.floors.length > 1 ? 's' : ''}</span>
                        <span className="font-mono font-semibold">{preset.members.length} members</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/40 flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                <strong>Sample Preliminary Configurations:</strong> Presets load editable sample RCC member dimensions and indicative steel percentages for rapid quantity budgeting — never treat preset quantities as verified structural designs.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Multi-Floor Management Bar */}
      <div className="p-3.5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300">
            <Layers className="w-3.5 h-3.5 text-indigo-500" />
            <span>Active Floor Level:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['Basement', 'Ground Floor', 'First Floor', 'Second Floor', 'Third Floor']
              .filter((presetName) => !floors.some((f) => f.name.toLowerCase() === presetName.toLowerCase()))
              .slice(0, 3)
              .map((quickName) => (
                <button
                  key={quickName}
                  type="button"
                  onClick={() => onAddFloor(quickName)}
                  className="px-2 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 transition"
                >
                  + {quickName}
                </button>
              ))}

            <div className="flex items-center gap-1">
              <input
                type="text"
                value={newFloorName}
                onChange={(e) => setNewFloorName(e.target.value)}
                placeholder="Custom floor..."
                className="saas-input py-1 px-2 text-[11px] w-28"
              />
              <button
                type="button"
                onClick={handleQuickAddFloor}
                className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {floors.map((fl) => {
            const count = boqItems.filter((it) => it.floorId === fl.id).length;
            const isSel = fl.id === activeFloorId;
            return (
              <div
                key={fl.id}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-bold transition ${
                  isSel
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-indigo-400'
                }`}
              >
                <button type="button" onClick={() => onSelectFloor(fl.id)} className="inline-flex items-center gap-1.5">
                  <span>{fl.name}</span>
                  <span
                    className={`text-[10px] px-1.5 rounded-full font-mono ${
                      isSel ? 'bg-white/20 text-white' : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
                {floors.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteFloor(fl.id)}
                    className={`hover:text-rose-300 ${isSel ? 'text-white/70' : 'text-zinc-400'}`}
                    title={`Delete ${fl.name}`}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => {
              const active = floors.find((f) => f.id === activeFloorId);
              onDuplicateFloor(activeFloorId, `${active?.name || 'Floor'} (Copy)`);
            }}
            className="px-2.5 py-1 rounded-xl border border-dashed border-indigo-300 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 text-[11px] font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition"
          >
            Duplicate Active Floor
          </button>

          {floors.length > 1 && (
            <div className="inline-flex items-center gap-1">
              <select
                value={copyTargetFloorId}
                onChange={(e) => setCopyTargetFloorId(e.target.value)}
                className="saas-select py-1 px-2 text-[11px]"
              >
                <option value="">Copy members to...</option>
                {floors
                  .filter((f) => f.id !== activeFloorId)
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
              </select>
              {copyTargetFloorId && (
                <button
                  type="button"
                  onClick={() => {
                    onCopyFloorMembers(activeFloorId, copyTargetFloorId);
                    setCopyTargetFloorId('');
                  }}
                  className="px-2 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-bold"
                >
                  Copy
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
