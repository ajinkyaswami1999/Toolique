import { Fragment, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  FileText,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  type ProjectFloor,
  type RCCBOQMemberItem,
  aggregateBOQItems,
} from '../../utils/rcc/boqCalculator';
import type { RCCBOQCategory } from '../../utils/rcc/steelCalculator';

const CATEGORIES: RCCBOQCategory[] = [
  'Foundation',
  'Columns',
  'Beams',
  'Slabs',
  'Staircases',
  'Walls',
  'Other RCC Members',
];

interface ProjectBOQSchedulePanelProps {
  floors: ProjectFloor[];
  items: RCCBOQMemberItem[];
  editingItemId: string | null;
  onEditItem: (item: RCCBOQMemberItem) => void;
  onDuplicateItem: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
  onRecalculateItem: (itemId: string) => void;
  onReorderItem: (itemId: string, dir: 'up' | 'down') => void;
  onRecalculateAll: () => void;
  onClearAll: () => void;
}

export default function ProjectBOQSchedulePanel({
  floors,
  items,
  editingItemId,
  onEditItem,
  onDuplicateItem,
  onDeleteItem,
  onRecalculateItem,
  onReorderItem,
  onRecalculateAll,
  onClearAll,
}: ProjectBOQSchedulePanelProps) {
  const [floorFilter, setFloorFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [groupByCategory, setGroupByCategory] = useState<boolean>(true);

  const visibleItems = useMemo(() => {
    return items.filter((it) => {
      if (floorFilter !== 'all' && it.floorId !== floorFilter) return false;
      if (categoryFilter !== 'all' && it.category !== categoryFilter) return false;
      return true;
    });
  }, [items, floorFilter, categoryFilter]);

  const consolidated = useMemo(() => aggregateBOQItems(visibleItems), [visibleItems]);

  const floorSummaries = useMemo(() => {
    return floors.map((fl) => {
      const fItems = items.filter((it) => it.floorId === fl.id);
      return {
        floor: fl,
        summary: aggregateBOQItems(fItems),
      };
    });
  }, [floors, items]);

  if (items.length === 0) {
    return (
      <div className="p-10 rounded-2xl bg-white dark:bg-zinc-900 border border-dashed border-zinc-300 dark:border-zinc-700 text-center space-y-2.5 shadow-2xs">
        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 inline-flex items-center justify-center mx-auto">
          <FileText className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white">
          Structural Project BOQ Schedule is Empty
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
          Configure any structural member above and click <strong>Add this Element to Schedule</strong>, or load a ready building template from <strong>Project Presets</strong>.
        </p>
      </div>
    );
  }

  const renderRows = (list: RCCBOQMemberItem[]) =>
    list.map((it, idx) => {
      const isEditing = editingItemId === it.id;
      return (
        <tr
          key={it.id}
          className={`transition ${
            isEditing
              ? 'bg-indigo-50/70 dark:bg-indigo-950/30'
              : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
          }`}
        >
          <td className="py-2.5 px-2.5 font-mono text-zinc-400">{it.itemNumber}</td>
          <td className="py-2.5 px-2.5">
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 block w-fit mb-0.5">
              {it.floorName} • {it.category}
            </span>
            <div className="font-bold text-zinc-900 dark:text-white">{it.memberLabel}</div>
          </td>
          <td className="py-2.5 px-2.5 text-zinc-600 dark:text-zinc-300 max-w-[180px]">
            <div className="font-semibold truncate" title={it.description}>
              {it.description}
            </div>
            <div className="text-[10px] text-zinc-400">{it.mixGrade} • {it.steelPercent}% {it.steelGrade}</div>
          </td>
          <td className="py-2.5 px-2.5 text-[11px] font-mono text-zinc-500 max-w-[170px] truncate" title={it.dimensionsText}>
            {it.dimensionsText}
          </td>
          <td className="py-2.5 px-2.5 font-mono font-bold text-indigo-600 dark:text-indigo-400 text-right">
            {it.quantity}
          </td>
          <td className="py-2.5 px-2.5 font-mono text-right">{it.concreteVolM3.toFixed(2)}</td>
          <td className="py-2.5 px-2.5 font-mono font-bold text-indigo-600 dark:text-indigo-400 text-right">
            {it.steelKg.toLocaleString()}
          </td>
          <td className="py-2.5 px-2.5 font-mono text-zinc-500 text-right">{it.shutteringAreaSqM.toFixed(1)}</td>
          <td className="py-2.5 px-2.5 font-mono text-right">₹{it.materialCost.toLocaleString('en-IN')}</td>
          <td className="py-2.5 px-2.5 font-mono text-right">₹{it.labourCost.toLocaleString('en-IN')}</td>
          <td className="py-2.5 px-2.5 font-mono font-bold text-emerald-600 dark:text-emerald-400 text-right">
            ₹{it.totalCost.toLocaleString('en-IN')}
          </td>
          <td className="py-2.5 px-2 text-right">
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onEditItem(it)}
                className="p-1 rounded text-zinc-400 hover:text-indigo-600 transition"
                title="Edit member in calculator"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDuplicateItem(it.id)}
                className="p-1 rounded text-zinc-400 hover:text-indigo-600 transition"
                title="Duplicate"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onRecalculateItem(it.id)}
                className="p-1 rounded text-zinc-400 hover:text-emerald-600 transition"
                title="Recalculate with current rates"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onReorderItem(it.id, 'up')}
                disabled={idx === 0 && !groupByCategory}
                className="p-1 rounded text-zinc-400 hover:text-zinc-700 disabled:opacity-30"
                title="Move up"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onReorderItem(it.id, 'down')}
                disabled={idx === list.length - 1 && !groupByCategory}
                className="p-1 rounded text-zinc-400 hover:text-zinc-700 disabled:opacity-30"
                title="Move down"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteItem(it.id)}
                className="p-1 rounded text-zinc-400 hover:text-red-500 transition"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </td>
        </tr>
      );
    });

  return (
    <div className="space-y-4">
      {/* Floor-wise Summary Strip */}
      {floors.length > 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {floorSummaries.map(({ floor, summary }) => {
            const isSelectedFloor = floorFilter === floor.id;
            return (
              <button
                key={floor.id}
                type="button"
                onClick={() => setFloorFilter(isSelectedFloor ? 'all' : floor.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all hover:-translate-y-0.5 ${
                  isSelectedFloor
                    ? 'bg-indigo-50/90 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
                    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-indigo-400 shadow-2xs'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-extrabold text-zinc-900 dark:text-white">
                  <span>{floor.name}</span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                    isSelectedFloor
                      ? 'bg-indigo-600 text-white'
                      : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                  }`}>
                    {summary.itemCount} items
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono mt-1.5">
                  {summary.totalConcreteM3} m³ • {summary.totalSteelKg.toLocaleString()} kg • {summary.totalShutteringSqM} m²
                </div>
                <div className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                  ₹{summary.totalCost.toLocaleString('en-IN')}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Main BOQ Schedule Table */}
      <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
        <div className="flex flex-wrap justify-between items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600">
              <FileText className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
              Project Structural RCC BOQ Schedule ({visibleItems.length} of {items.length} Elements)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              className="saas-select py-1 px-2 text-xs"
            >
              <option value="all">All Floors ({floors.length})</option>
              {floors.map((fl) => (
                <option key={fl.id} value={fl.id}>{fl.name}</option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="saas-select py-1 px-2 text-xs"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <label className="flex items-center gap-1 text-xs font-semibold text-zinc-600 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={groupByCategory}
                onChange={(e) => setGroupByCategory(e.target.checked)}
                className="rounded text-indigo-600"
              />
              <span>Group</span>
            </label>

            <button
              type="button"
              onClick={onRecalculateAll}
              className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 font-bold hover:bg-indigo-100 transition inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Recalc All</span>
            </button>

            <button
              type="button"
              onClick={onClearAll}
              className="text-red-500 hover:text-red-600 font-semibold px-2 py-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition"
            >
              Clear All
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[980px]">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-2 px-2.5">#</th>
                <th className="py-2 px-2.5">Structural Member</th>
                <th className="py-2 px-2.5">Description</th>
                <th className="py-2 px-2.5">Dimensions</th>
                <th className="py-2 px-2.5 text-right">Units</th>
                <th className="py-2 px-2.5 text-right">Concrete (m³)</th>
                <th className="py-2 px-2.5 text-right">Steel (kg)</th>
                <th className="py-2 px-2.5 text-right">Shutter (m²)</th>
                <th className="py-2 px-2.5 text-right">Material</th>
                <th className="py-2 px-2.5 text-right">Labour</th>
                <th className="py-2 px-2.5 text-right">Total Cost</th>
                <th className="py-2 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60 font-medium">
              {groupByCategory
                ? CATEGORIES.map((cat) => {
                    const catItems = visibleItems.filter((it) => it.category === cat);
                    if (catItems.length === 0) return null;
                    const sub = aggregateBOQItems(catItems);
                    return (
                      <Fragment key={`grp_${cat}`}>
                        <tr className="bg-zinc-50 dark:bg-zinc-950/70">
                          <td colSpan={5} className="py-1.5 px-2.5 font-black text-[11px] uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                            {cat} ({catItems.length})
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono font-bold text-[11px]">{sub.totalConcreteM3}</td>
                          <td className="py-1.5 px-2.5 text-right font-mono font-bold text-[11px]">{sub.totalSteelKg.toLocaleString()}</td>
                          <td className="py-1.5 px-2.5 text-right font-mono font-bold text-[11px]">{sub.totalShutteringSqM}</td>
                          <td className="py-1.5 px-2.5 text-right font-mono font-bold text-[11px]">₹{sub.totalMaterialCost.toLocaleString('en-IN')}</td>
                          <td className="py-1.5 px-2.5 text-right font-mono font-bold text-[11px]">₹{sub.totalLabourCost.toLocaleString('en-IN')}</td>
                          <td className="py-1.5 px-2.5 text-right font-mono font-black text-[11px] text-emerald-600">₹{sub.totalCost.toLocaleString('en-IN')}</td>
                          <td />
                        </tr>
                        {renderRows(catItems)}
                      </Fragment>
                    );
                  })
                : renderRows(visibleItems)}
            </tbody>
          </table>
        </div>

        {/* Consolidated Project BOQ Summary */}
        <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div>
            <span className="text-[10px] text-zinc-400 block font-semibold">Consolidated Concrete</span>
            <span className="text-base font-black text-zinc-900 dark:text-white font-mono">
              {consolidated.totalConcreteM3} m³
            </span>
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 block font-semibold">Cement / Sand / Agg</span>
            <span className="text-xs font-bold text-indigo-600 font-mono">
              {consolidated.totalCementBags} Bags • {consolidated.totalSandBrass}B • {consolidated.totalAggBrass}B
            </span>
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 block font-semibold">Total TMT Steel</span>
            <span className="text-base font-black text-indigo-600 font-mono">
              {consolidated.totalSteelKg.toLocaleString()} kg ({consolidated.totalSteelTonnes} MT)
            </span>
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 block font-semibold">Total Shuttering</span>
            <span className="text-base font-black text-zinc-900 dark:text-white font-mono">
              {consolidated.totalShutteringSqM} m² ({consolidated.totalShutteringSqFt.toLocaleString()} sf)
            </span>
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 block font-semibold">Direct BOQ Total</span>
            <span className="text-base font-black text-emerald-600 font-mono">
              ₹{consolidated.totalCost.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
