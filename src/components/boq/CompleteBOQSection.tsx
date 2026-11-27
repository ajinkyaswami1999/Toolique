import { Fragment, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckSquare,
  ChevronUp,
  Plus,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import {
  BOQ_CATEGORIES,
  type MeasurementUnit,
} from '../../data/boqCatalog';
import type { BOQLineItem } from '../../utils/boqCalculationEngine';

const SUPPORTED_UNITS: MeasurementUnit[] = [
  'Cum',
  'Sqm',
  'Rmt',
  'Kg',
  'MT',
  'Nos.',
  'Set',
  'Litre',
  'Bag',
  'Piece',
  'Cft',
  'Sqft',
];

interface CompleteBOQSectionProps {
  items: BOQLineItem[];
  enabledCategoryIds: string[];
  onToggleCategory: (catId: string) => void;
  onEnableAllCategories: () => void;
  onUpdateItem: (itemId: string, patch: Partial<BOQLineItem>) => void;
  onAddCustomItem: (categoryId: string, name: string, unit: MeasurementUnit) => void;
  onDeleteCustomItem: (itemId: string) => void;
}

export default function CompleteBOQSection({
  items,
  enabledCategoryIds,
  onToggleCategory,
  onEnableAllCategories,
  onUpdateItem,
  onAddCustomItem,
  onDeleteCustomItem,
}: CompleteBOQSectionProps) {
  const [activeCategoryId, setActiveCategoryId] = useState<string>('01');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedMeasurementIds, setExpandedMeasurementIds] = useState<Record<string, boolean>>({});
  const [newCustomName, setNewCustomName] = useState('');
  const [newCustomUnit, setNewCustomUnit] = useState<MeasurementUnit>('Sqm');

  const toggleMeasurement = (id: string) => {
    setExpandedMeasurementIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const activeCategory = useMemo(
    () => BOQ_CATEGORIES.find((c) => c.id === activeCategoryId) || BOQ_CATEGORIES[0],
    [activeCategoryId]
  );

  const visibleItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (q) {
      return items.filter(
        (it) =>
          it.name.toLowerCase().includes(q) ||
          it.code.toLowerCase().includes(q) ||
          it.specification.toLowerCase().includes(q)
      );
    }
    return items.filter((it) => it.categoryId === activeCategoryId);
  }, [items, activeCategoryId, searchTerm]);

  const categorySummaries = useMemo(() => {
    const map: Record<string, { count: number; total: number }> = {};
    for (const cat of BOQ_CATEGORIES) {
      const catItems = items.filter((it) => it.categoryId === cat.id && it.included);
      map[cat.id] = {
        count: catItems.length,
        total: catItems.reduce((acc, it) => acc + it.totalAmount, 0),
      };
    }
    return map;
  }, [items]);

  const isCurrentCatEnabled = enabledCategoryIds.includes(activeCategoryId);

  const handleAddCustom = () => {
    const clean = newCustomName.trim();
    if (!clean) return;
    onAddCustomItem(activeCategoryId, clean, newCustomUnit);
    setNewCustomName('');
  };

  return (
    <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
        <div>
          <span className="text-[10px] font-black text-teal-600 dark:text-teal-400 uppercase tracking-widest block">
            20 Work Packages • IS 1200 Measurement Sheets
          </span>
          <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white">
            Complete Construction BOQ
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Select active categories for your scope, edit dimensions/rates inline, and inspect per-item measurement formulas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter BOQ items..."
              className="saas-input py-1.5 pl-8 pr-3 text-xs w-44 sm:w-52"
            />
          </div>
          <button
            type="button"
            onClick={onEnableAllCategories}
            className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-zinc-700 dark:text-zinc-300 text-xs font-bold transition"
          >
            Enable All 20
          </button>
        </div>
      </div>

      {/* Category Tabs Grid (01..20) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-1.5">
        {BOQ_CATEGORIES.map((cat) => {
          const enabled = enabledCategoryIds.includes(cat.id);
          const isSelected = !searchTerm && activeCategoryId === cat.id;
          const summary = categorySummaries[cat.id];
          return (
            <div
              key={cat.id}
              className={`rounded-xl border p-2 transition flex items-center justify-between gap-1.5 ${
                isSelected
                  ? 'bg-teal-50 dark:bg-teal-950/40 border-teal-500 text-zinc-900 dark:text-white shadow-2xs'
                  : enabled
                  ? 'bg-zinc-50/70 dark:bg-zinc-950/50 border-zinc-200/80 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-teal-400'
                  : 'bg-zinc-50/30 dark:bg-zinc-950/20 border-zinc-200/40 dark:border-zinc-800/40 text-zinc-400 opacity-70'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setActiveCategoryId(cat.id);
                }}
                className="text-left min-w-0 flex-1"
              >
                <div className="text-[10px] font-black text-teal-600 dark:text-teal-400">
                  {cat.id} • {summary?.count || 0} items
                </div>
                <div className="text-[11px] font-bold truncate">{cat.name}</div>
                <div className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                  {enabled ? `₹${Math.round(summary?.total || 0).toLocaleString('en-IN')}` : 'Excluded'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => onToggleCategory(cat.id)}
                title={enabled ? 'Exclude category from scope' : 'Include category in scope'}
                className="p-1 rounded-lg hover:bg-zinc-200/60 dark:hover:bg-zinc-800 shrink-0"
              >
                {enabled ? (
                  <CheckSquare className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-zinc-400" />
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Active Category Banner */}
      {!searchTerm && (
        <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-teal-600 dark:text-teal-400 uppercase">
                Category {activeCategory.id}
              </span>
              <span className="text-sm font-bold text-zinc-900 dark:text-white">
                {activeCategory.name}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-bold">
                {activeCategory.is1200Part}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              {activeCategory.description}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggleCategory(activeCategoryId)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
              isCurrentCatEnabled
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
            }`}
          >
            {isCurrentCatEnabled ? 'Included in Estimate ✓' : 'Category Excluded — Click to Include'}
          </button>
        </div>
      )}

      {/* BOQ Items Table */}
      <div className="overflow-x-auto rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200/80 dark:border-zinc-800/80 text-[10px] font-black uppercase tracking-wider text-zinc-500">
              <th className="py-2.5 px-3 w-10">Use</th>
              <th className="py-2.5 px-3">Code &amp; Description</th>
              <th className="py-2.5 px-2 w-24">Unit</th>
              <th className="py-2.5 px-2 w-24 text-right">Calc Qty</th>
              <th className="py-2.5 px-2 w-24 text-right">Mat Rate</th>
              <th className="py-2.5 px-2 w-24 text-right">Lab Rate</th>
              <th className="py-2.5 px-2 w-24 text-right">Direct Rate</th>
              <th className="py-2.5 px-3 w-28 text-right">Amount (₹)</th>
              <th className="py-2.5 px-2 w-20 text-center">Sheet</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 text-xs">
            {visibleItems.map((it) => {
              const catEnabled = enabledCategoryIds.includes(it.categoryId);
              const isExpanded = Boolean(expandedMeasurementIds[it.id]);
              return (
                <Fragment key={it.id}>
                  <tr
                    className={`transition ${
                      it.included && catEnabled
                        ? 'bg-white dark:bg-zinc-900 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30'
                        : 'bg-zinc-50/40 dark:bg-zinc-950/30 opacity-60'
                    }`}
                  >
                    <td className="py-2.5 px-3 align-top">
                      <input
                        type="checkbox"
                        checked={it.included}
                        onChange={(e) => onUpdateItem(it.id, { included: e.target.checked })}
                        className="mt-1 accent-teal-600 w-3.5 h-3.5 cursor-pointer"
                      />
                    </td>
                    <td className="py-2.5 px-3 align-top">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                          {it.code}
                        </span>
                        <span className="font-bold text-zinc-900 dark:text-white">{it.name}</span>
                        {it.requiresEngineeringVerification && (
                          <span
                            className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                            title="Requires licensed structural/MEP engineering verification"
                          >
                            <AlertTriangle className="w-2.5 h-2.5" />
                            <span>Verify</span>
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                        {it.specification}
                      </div>
                      <div className="text-[10px] font-mono text-teal-600 dark:text-teal-400 mt-0.5">
                        {it.formulaExpression}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 align-top">
                      <select
                        value={it.unit}
                        onChange={(e) => onUpdateItem(it.id, { unit: e.target.value as MeasurementUnit })}
                        className="saas-select py-1 px-1.5 text-[11px] font-bold"
                      >
                        {SUPPORTED_UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-2 align-top text-right font-mono font-bold text-zinc-900 dark:text-white">
                      {it.calculatedQuantity.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-2 align-top text-right">
                      <input
                        type="number"
                        min="0"
                        value={it.materialRate}
                        onChange={(e) => onUpdateItem(it.id, { materialRate: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="saas-input py-1 px-1.5 text-[11px] font-mono text-right"
                      />
                    </td>
                    <td className="py-2.5 px-2 align-top text-right">
                      <input
                        type="number"
                        min="0"
                        value={it.labourRate}
                        onChange={(e) => onUpdateItem(it.id, { labourRate: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="saas-input py-1 px-1.5 text-[11px] font-mono text-right"
                      />
                    </td>
                    <td className="py-2.5 px-2 align-top text-right font-mono text-zinc-600 dark:text-zinc-300">
                      ₹{it.totalRate.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 align-top text-right font-mono font-black text-teal-700 dark:text-teal-400">
                      ₹{Math.round(it.totalAmount).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-2 align-top text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleMeasurement(it.id)}
                          className="p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-teal-100 dark:hover:bg-teal-900/40 text-zinc-600 dark:text-zinc-300 transition"
                          title="Open measurement sheet & rate analysis"
                        >
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <Calculator className="w-3.5 h-3.5" />}
                        </button>
                        {it.isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomItem(it.id)}
                            className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 hover:bg-rose-100 transition"
                            title="Delete custom item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>

                  {/* Individual Measurement Sheet & Rate Analysis Drawer */}
                  {isExpanded && (
                    <tr key={`${it.id}_sheet`} className="bg-teal-50/40 dark:bg-teal-950/15">
                      <td colSpan={9} className="p-3.5">
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 items-end">
                          <div>
                            <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Length (m/ft)</label>
                            <input
                              type="number"
                              step="0.05"
                              min="0"
                              value={it.length}
                              onChange={(e) => onUpdateItem(it.id, { length: Math.max(0, parseFloat(e.target.value) || 0) })}
                              className="saas-input py-1 px-2 text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Width / Thk</label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={it.width}
                              onChange={(e) => onUpdateItem(it.id, { width: Math.max(0, parseFloat(e.target.value) || 0) })}
                              className="saas-input py-1 px-2 text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Height / Depth</label>
                            <input
                              type="number"
                              step="0.05"
                              min="0"
                              value={it.height}
                              onChange={(e) => onUpdateItem(it.id, { height: Math.max(0, parseFloat(e.target.value) || 0) })}
                              className="saas-input py-1 px-2 text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">No. of Units</label>
                            <input
                              type="number"
                              step="1"
                              min="0"
                              value={it.count}
                              onChange={(e) => onUpdateItem(it.id, { count: Math.max(0, parseFloat(e.target.value) || 0) })}
                              className="saas-input py-1 px-2 text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Deduction</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={it.deduction}
                              onChange={(e) => onUpdateItem(it.id, { deduction: Math.max(0, parseFloat(e.target.value) || 0) })}
                              className="saas-input py-1 px-2 text-xs font-mono"
                            />
                          </div>
                          {it.formulaMode === 'steel_bar' ? (
                            <div>
                              <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Bar Dia (mm)</label>
                              <select
                                value={it.barDiameterMm}
                                onChange={(e) => onUpdateItem(it.id, { barDiameterMm: parseInt(e.target.value, 10) || 12 })}
                                className="saas-select py-1 px-2 text-xs font-mono"
                              >
                                {[8, 10, 12, 16, 20, 25, 32].map((d) => (
                                  <option key={d} value={d}>
                                    {d} mm
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : (
                            <div>
                              <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Equip Rate (₹)</label>
                              <input
                                type="number"
                                min="0"
                                value={it.equipmentRate}
                                onChange={(e) => onUpdateItem(it.id, { equipmentRate: Math.max(0, parseFloat(e.target.value) || 0) })}
                                className="saas-input py-1 px-2 text-xs font-mono"
                              />
                            </div>
                          )}
                          <div>
                            <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Transport (₹)</label>
                            <input
                              type="number"
                              min="0"
                              value={it.transportRate}
                              onChange={(e) => onUpdateItem(it.id, { transportRate: Math.max(0, parseFloat(e.target.value) || 0) })}
                              className="saas-input py-1 px-2 text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Wastage (%)</label>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              max="25"
                              value={it.wastagePercent}
                              onChange={(e) => onUpdateItem(it.id, { wastagePercent: Math.max(0, parseFloat(e.target.value) || 0) })}
                              className="saas-input py-1 px-2 text-xs font-mono"
                            />
                          </div>
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-600 dark:text-zinc-400">
                          <div>
                            <strong>Measurement Formula:</strong>{' '}
                            <span className="font-mono text-teal-700 dark:text-teal-300">{it.formulaExpression}</span>
                            {' '}• Ref: <span className="font-semibold">{it.is1200Ref}</span>
                          </div>
                          <div className="font-mono text-[10px]">
                            Mat ₹{Math.round(it.materialAmount).toLocaleString('en-IN')} | Lab ₹{Math.round(it.labourAmount).toLocaleString('en-IN')} | Equip ₹{Math.round(it.equipmentAmount).toLocaleString('en-IN')} | Trans ₹{Math.round(it.transportAmount).toLocaleString('en-IN')}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Custom Line Item to Active Category */}
      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center pt-1">
        <input
          type="text"
          value={newCustomName}
          onChange={(e) => setNewCustomName(e.target.value)}
          placeholder={`Add custom item to Category ${activeCategory.id} (${activeCategory.shortName})...`}
          className="saas-input py-2 px-3 text-xs flex-1"
        />
        <select
          value={newCustomUnit}
          onChange={(e) => setNewCustomUnit(e.target.value as MeasurementUnit)}
          className="saas-select py-2 px-2.5 text-xs sm:w-28"
        >
          {SUPPORTED_UNITS.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleAddCustom}
          className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition inline-flex items-center justify-center gap-1.5 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Item</span>
        </button>
      </div>
    </div>
  );
}
