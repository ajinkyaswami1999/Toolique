import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  FolderUp,
  Share2,
} from 'lucide-react';
import type { CivilRateKey } from '../../data/civilRatesData';
import type {
  BaselineStructuralSummary,
  ExpandedMaterialTakeoff,
  MaterialTakeoffLine,
  ProjectCostDashboard,
} from '../../utils/boqCalculationEngine';

interface ItemizedTakeoffCardProps {
  builtUpAreaSqFt: number;
  floors: number;
  prices: Record<CivilRateKey, number>;
  materials: BaselineStructuralSummary;
  expandedTakeoff: ExpandedMaterialTakeoff;
  dashboard: ProjectCostDashboard;
  copied: boolean;
  copiedDetailed: boolean;
  onCopyBasic: () => void;
  onShareWhatsApp: () => void;
  onExportExcel: () => void;
  onExportPDF: () => void;
  onExportCSV: () => void;
  onCopyDetailed: () => void;
  onShareProjectSummary: () => void;
  onExportJSON: () => void;
  onImportJSON: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export default function ItemizedTakeoffCard({
  builtUpAreaSqFt,
  floors,
  prices,
  materials,
  expandedTakeoff,
  dashboard,
  copied,
  copiedDetailed,
  onCopyBasic,
  onShareWhatsApp,
  onExportExcel,
  onExportPDF,
  onExportCSV,
  onCopyDetailed,
  onShareProjectSummary,
  onExportJSON,
  onImportJSON,
}: ItemizedTakeoffCardProps) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const scopeGroups: Array<{
    key: string;
    label: string;
    badge: string;
    items: MaterialTakeoffLine[];
  }> = [
    { key: 'structural', label: 'Structural BOQ Materials', badge: 'Concrete, Rebar, Wire, Admixture', items: expandedTakeoff.structural },
    { key: 'masonry', label: 'Masonry Materials', badge: 'Bricks, AAC Blocks, Mortar', items: expandedTakeoff.masonry },
    { key: 'finishing', label: 'Finishing Materials', badge: 'Tiles, Adhesive, Putty, Paint, Gypsum', items: expandedTakeoff.finishing },
    { key: 'plumbing', label: 'Plumbing & Sanitary Materials', badge: 'CPVC, UPVC, Fittings, Fixtures', items: expandedTakeoff.plumbing },
    { key: 'electrical', label: 'Electrical Materials', badge: 'Wire, Conduits, Switches, DB, Lights', items: expandedTakeoff.electrical },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="space-y-5">
      {/* Main Itemized Material Takeoff Card (Preserves Original Structure + Expands with Scope) */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs flex flex-col justify-between space-y-5">
        <div>
          <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-4">
            <div>
              <span className="text-[10px] font-black text-teal-600 dark:text-teal-400 uppercase tracking-widest block">
                Itemized Material Takeoff
              </span>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                For {builtUpAreaSqFt.toLocaleString()} sq ft ({floors} Floor{floors > 1 ? 's' : ''})
              </div>
            </div>

            {/* Original Action Buttons Preserved */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onShareWhatsApp}
                className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-bold transition inline-flex items-center gap-1"
                title="Share BOQ on WhatsApp"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={onCopyBasic}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-xs active:scale-95"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy BOQ'}</span>
              </button>
            </div>
          </div>

          {/* Core 5 Structural Material Cards (100% Preserved) */}
          <div className="space-y-3">
            {/* 1. Cement */}
            <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold text-xs flex items-center justify-center shrink-0">
                  🧱
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <span>Cement</span>
                    <span className="text-[10px] text-zinc-400 font-normal">@ ₹{prices.cement}/bag</span>
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                    {materials.cementTons} Metric Tonnes
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-xs font-black text-zinc-900 dark:text-white font-mono">
                  {materials.cementBags.toLocaleString()} Bags
                </div>
                <div className="text-xs font-bold text-teal-600 dark:text-teal-400 font-mono">
                  ₹{materials.cementCost.toLocaleString('en-IN')}{' '}
                  <span className="text-[10px] text-zinc-400 font-normal">({materials.cementPct}%)</span>
                </div>
              </div>
            </div>

            {/* 2. Steel Rebar */}
            <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-xs flex items-center justify-center shrink-0">
                  🔩
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <span>Steel Rebar (TMT)</span>
                    <span className="text-[10px] text-zinc-400 font-normal">@ ₹{prices.steel}/kg</span>
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                    {materials.steelTons} Metric Tonnes
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-xs font-black text-zinc-900 dark:text-white font-mono">
                  {materials.steelKg.toLocaleString()} Kg
                </div>
                <div className="text-xs font-bold text-teal-600 dark:text-teal-400 font-mono">
                  ₹{materials.steelCost.toLocaleString('en-IN')}{' '}
                  <span className="text-[10px] text-zinc-400 font-normal">({materials.steelPct}%)</span>
                </div>
              </div>
            </div>

            {/* 3. Sand */}
            <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold text-xs flex items-center justify-center shrink-0">
                  ⏳
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <span>Sand (River / M-Sand)</span>
                    <span className="text-[10px] text-zinc-400 font-normal">@ ₹{prices.sand}/cu ft</span>
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                    {materials.sandBrass} Brass (100 cu ft/brass)
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-xs font-black text-zinc-900 dark:text-white font-mono">
                  {materials.sandCuft.toLocaleString()} Cu Ft
                </div>
                <div className="text-xs font-bold text-teal-600 dark:text-teal-400 font-mono">
                  ₹{materials.sandCost.toLocaleString('en-IN')}{' '}
                  <span className="text-[10px] text-zinc-400 font-normal">({materials.sandPct}%)</span>
                </div>
              </div>
            </div>

            {/* 4. Coarse Aggregate */}
            <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 font-bold text-xs flex items-center justify-center shrink-0">
                  🪨
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <span>Coarse Aggregate</span>
                    <span className="text-[10px] text-zinc-400 font-normal">@ ₹{prices.aggregate}/cu ft</span>
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                    {materials.aggregateBrass} Brass (10mm / 20mm)
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-xs font-black text-zinc-900 dark:text-white font-mono">
                  {materials.aggregateCuft.toLocaleString()} Cu Ft
                </div>
                <div className="text-xs font-bold text-teal-600 dark:text-teal-400 font-mono">
                  ₹{materials.aggregateCost.toLocaleString('en-IN')}{' '}
                  <span className="text-[10px] text-zinc-400 font-normal">({materials.aggregatePct}%)</span>
                </div>
              </div>
            </div>

            {/* 5. Red Bricks */}
            <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold text-xs flex items-center justify-center shrink-0">
                  🧱
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <span>Red Clay Bricks</span>
                    <span className="text-[10px] text-zinc-400 font-normal">@ ₹{prices.bricks}/piece</span>
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                    ~{Math.round(materials.bricksCount / 1000)}k Standard 9&quot; × 4.25&quot; × 2.75&quot;
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-xs font-black text-zinc-900 dark:text-white font-mono">
                  {materials.bricksCount.toLocaleString()} Pcs
                </div>
                <div className="text-xs font-bold text-teal-600 dark:text-teal-400 font-mono">
                  ₹{materials.bricksCost.toLocaleString('en-IN')}{' '}
                  <span className="text-[10px] text-zinc-400 font-normal">({materials.bricksPct}%)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Expandable Scope-Aware Category Material Consumption */}
          {scopeGroups.length > 0 && (
            <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Active BOQ Scope Material Breakdown ({scopeGroups.length} groups)
                </span>
                <span className="text-[10px] text-zinc-400">Expand to inspect</span>
              </div>

              {scopeGroups.map((group) => {
                const isOpen = Boolean(openGroups[group.key]);
                return (
                  <div
                    key={group.key}
                    className="rounded-xl border border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/60 dark:bg-zinc-950/40 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.key)}
                      className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-zinc-100/70 dark:hover:bg-zinc-800/40 transition"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{group.label}</div>
                        <div className="text-[10px] text-zinc-400 truncate">{group.badge}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300">
                          {group.items.length}
                        </span>
                        {isOpen ? <ChevronUp className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-3 pb-2.5 pt-1 border-t border-zinc-200/50 dark:border-zinc-800/60 divide-y divide-zinc-200/40 dark:divide-zinc-800/40">
                        {group.items.map((mat) => (
                          <div key={mat.id} className="py-1.5 flex items-center justify-between gap-2 text-xs">
                            <div>
                              <span className="font-medium text-zinc-700 dark:text-zinc-300">{mat.name}</span>
                              {mat.secondaryLabel && (
                                <span className="text-[10px] text-zinc-400 ml-1.5">({mat.secondaryLabel})</span>
                              )}
                            </div>
                            <span className="font-mono font-bold text-zinc-900 dark:text-white shrink-0">
                              {mat.quantity.toLocaleString('en-IN')} {mat.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Grand Total Structural Material Cost Banner (Preserved) */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-500/10 via-emerald-500/10 to-teal-500/5 dark:from-teal-950/40 dark:via-emerald-950/30 dark:to-teal-950/20 border border-teal-300/80 dark:border-teal-700/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">
              Total Structural Material Cost
            </span>
            <span className="text-2xl sm:text-3xl font-black text-teal-700 dark:text-teal-400 font-mono tracking-tight">
              ₹{materials.totalEstimatedCost.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="text-left sm:text-right">
            <span className="inline-block px-2.5 py-1 rounded-xl bg-white dark:bg-zinc-900 border border-teal-200 dark:border-teal-800 text-xs font-extrabold text-teal-700 dark:text-teal-300 shadow-2xs">
              ₹{materials.costPerSqFt} / sq.ft
            </span>
            <span className="block text-[10px] text-zinc-400 mt-0.5">Raw material budget index</span>
          </div>
        </div>
      </div>

      {/* Complete Turnkey Project Cost & Export Actions Card */}
      <div className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div>
            <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest block">
              Complete Project Estimate (All Active Categories)
            </span>
            <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white font-mono mt-0.5">
              ₹{Math.round(dashboard.totalEstimatedProjectCost).toLocaleString('en-IN')}
            </div>
          </div>
          <div className="text-right">
            <span className="inline-block px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs font-extrabold text-indigo-700 dark:text-indigo-300 font-mono">
              ₹{dashboard.costPerSqFt.toLocaleString('en-IN')} / sq.ft
            </span>
            <span className="block text-[10px] text-zinc-400 mt-0.5 font-mono">
              ₹{dashboard.costPerSqm.toLocaleString('en-IN')} / sq.m
            </span>
          </div>
        </div>

        {/* Mini Discipline Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70">
            <span className="text-zinc-400 block text-[10px]">Structural</span>
            <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
              ₹{Math.round(dashboard.byGroup.structural).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70">
            <span className="text-zinc-400 block text-[10px]">Civil &amp; Fin.</span>
            <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
              ₹{Math.round(dashboard.byGroup.civil + dashboard.byGroup.finishing).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70">
            <span className="text-zinc-400 block text-[10px]">MEP &amp; Fire</span>
            <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
              ₹{Math.round(dashboard.byGroup.electrical + dashboard.byGroup.plumbing + dashboard.byGroup.hvac + dashboard.byGroup.fire).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70">
            <span className="text-zinc-400 block text-[10px]">Markups + GST</span>
            <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
              ₹{Math.round(dashboard.overheadAmount + dashboard.contractorProfitAmount + dashboard.contingencyAmount + dashboard.gstAmount).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Export Actions Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onExportExcel}
            className="py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition inline-flex items-center justify-center gap-1.5 shadow-2xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel (10 Sheets)</span>
          </button>

          <button
            type="button"
            onClick={onExportPDF}
            className="py-2 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition inline-flex items-center justify-center gap-1.5 shadow-2xs"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF Report</span>
          </button>

          <button
            type="button"
            onClick={onExportCSV}
            className="py-2 px-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold transition inline-flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onCopyDetailed}
            className="py-2 px-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 hover:bg-teal-100 text-xs font-bold transition inline-flex items-center justify-center gap-1.5"
          >
            {copiedDetailed ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedDetailed ? 'Copied!' : 'Copy Detailed'}</span>
          </button>

          <button
            type="button"
            onClick={onShareProjectSummary}
            className="py-2 px-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold transition inline-flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Summary</span>
          </button>

          <div className="flex gap-1">
            <button
              type="button"
              onClick={onExportJSON}
              className="flex-1 py-2 px-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-[11px] font-bold transition inline-flex items-center justify-center gap-1"
              title="Download JSON Backup"
            >
              <Download className="w-3 h-3" />
              <span>JSON</span>
            </button>
            <label
              className="py-2 px-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-[11px] font-bold transition inline-flex items-center justify-center cursor-pointer"
              title="Restore JSON Backup"
            >
              <FolderUp className="w-3 h-3" />
              <input type="file" accept=".json" onChange={onImportJSON} className="hidden" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
