import { useState } from 'react';
import { BarChart3, CheckCircle2, PieChart } from 'lucide-react';
import type { CostDashboardGroup } from '../../data/boqCatalog';
import type { GlobalRateConfig } from '../../data/boqRegionalRates';
import type { ProjectCostDashboard } from '../../utils/boqCalculationEngine';

interface CostDashboardPanelProps {
  dashboard: ProjectCostDashboard;
  rateConfig: GlobalRateConfig;
  builtUpAreaSqFt: number;
}

const GROUP_META: Array<{ key: CostDashboardGroup; label: string; color: string }> = [
  { key: 'structural', label: 'Structural (Foundation & RCC)', color: '#0d9488' },
  { key: 'civil', label: 'Civil (Site Prep, Masonry, WP)', color: '#4f46e5' },
  { key: 'finishing', label: 'Finishing (Plaster, Floor, Paint)', color: '#0284c7' },
  { key: 'electrical', label: 'Electrical, ELV & Lifts', color: '#d97706' },
  { key: 'plumbing', label: 'Plumbing & Drainage', color: '#059669' },
  { key: 'hvac', label: 'HVAC Systems', color: '#7c3aed' },
  { key: 'fire', label: 'Fire Fighting', color: '#e11d48' },
  { key: 'external', label: 'External Development', color: '#64748b' },
];

export default function CostDashboardPanel({
  dashboard,
  rateConfig,
  builtUpAreaSqFt,
}: CostDashboardPanelProps) {
  const [hoveredGroup, setHoveredGroup] = useState<CostDashboardGroup | null>(null);

  const directTotal = dashboard.directConstructionCost || 1;
  const activeGroups = GROUP_META.map((g) => {
    const amount = dashboard.byGroup[g.key] || 0;
    const pct = dashboard.directConstructionCost > 0 ? (amount / directTotal) * 100 : 0;
    return { ...g, amount, pct };
  }).filter((g) => g.amount > 0);

  return (
    <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="p-2 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
            <PieChart className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              Project Cost Dashboard &amp; Category Distribution
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Clean separation of Direct Costs, Overhead, Profit, Contingency &amp; GST (zero double counting)
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          <CheckCircle2 className="w-3 h-3" />
          <span>Reconciled (Δ ₹{dashboard.reconciliationDiff})</span>
        </span>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-teal-500/10 to-emerald-500/5 border border-teal-300/70 dark:border-teal-800/70">
          <span className="text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400 block">
            Total Estimated Project Cost
          </span>
          <div className="text-lg sm:text-xl font-black text-teal-700 dark:text-teal-400 font-mono mt-0.5">
            ₹{Math.round(dashboard.totalEstimatedProjectCost).toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] text-zinc-500 font-medium">
            ₹{dashboard.costPerSqFt.toLocaleString('en-IN')}/sq ft • ₹{dashboard.costPerSqm.toLocaleString('en-IN')}/sq m
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70">
          <span className="text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400 block">
            Total Material Cost
          </span>
          <div className="text-base sm:text-lg font-black text-zinc-900 dark:text-white font-mono mt-0.5">
            ₹{Math.round(dashboard.totalMaterialCost).toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] text-zinc-400">Includes material wastage</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70">
          <span className="text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400 block">
            Total Labour Cost
          </span>
          <div className="text-base sm:text-lg font-black text-zinc-900 dark:text-white font-mono mt-0.5">
            ₹{Math.round(dashboard.totalLabourCost).toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] text-zinc-400">Skilled &amp; unskilled trade</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70">
          <span className="text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400 block">
            Equipment &amp; Transport
          </span>
          <div className="text-base sm:text-lg font-black text-zinc-900 dark:text-white font-mono mt-0.5">
            ₹{Math.round(dashboard.totalEquipmentCost + dashboard.totalTransportCost).toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] text-zinc-400">
            Equip ₹{Math.round(dashboard.totalEquipmentCost).toLocaleString('en-IN')} + Trans ₹{Math.round(dashboard.totalTransportCost).toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Interactive Category Cost Distribution Chart + Discipline Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Interactive Stacked & Bar Distribution */}
        <div className="lg:col-span-7 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300">
              <BarChart3 className="w-3.5 h-3.5 text-teal-600" />
              <span>Category-Wise Direct Cost Distribution</span>
            </div>
            <span className="text-[10px] font-mono text-zinc-500">
              Direct: ₹{Math.round(dashboard.directConstructionCost).toLocaleString('en-IN')}
            </span>
          </div>

          {/* Interactive Stacked Ribbon */}
          <div className="w-full h-4 rounded-full overflow-hidden flex bg-zinc-200 dark:bg-zinc-800">
            {activeGroups.map((g) => (
              <div
                key={g.key}
                onMouseEnter={() => setHoveredGroup(g.key)}
                onMouseLeave={() => setHoveredGroup(null)}
                style={{ width: `${Math.max(1.5, g.pct)}%`, backgroundColor: g.color }}
                className={`h-full transition-opacity cursor-pointer ${
                  hoveredGroup && hoveredGroup !== g.key ? 'opacity-40' : 'opacity-100'
                }`}
                title={`${g.label}: ₹${Math.round(g.amount).toLocaleString('en-IN')} (${g.pct.toFixed(1)}%)`}
              />
            ))}
          </div>

          {/* Bar List */}
          <div className="space-y-2 pt-1">
            {GROUP_META.map((g) => {
              const amount = dashboard.byGroup[g.key] || 0;
              const pct = dashboard.directConstructionCost > 0 ? (amount / directTotal) * 100 : 0;
              const isHighlighted = hoveredGroup === g.key;
              return (
                <div
                  key={g.key}
                  onMouseEnter={() => setHoveredGroup(g.key)}
                  onMouseLeave={() => setHoveredGroup(null)}
                  className={`p-2 rounded-xl transition ${
                    isHighlighted ? 'bg-white dark:bg-zinc-900 shadow-2xs' : ''
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: g.color }} />
                      <span className="font-semibold text-zinc-700 dark:text-zinc-300 truncate">{g.label}</span>
                    </div>
                    <div className="font-mono font-bold text-zinc-900 dark:text-white shrink-0">
                      ₹{Math.round(amount).toLocaleString('en-IN')}{' '}
                      <span className="text-[10px] text-zinc-400 font-normal">({pct.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-zinc-200/80 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, pct)}%`, backgroundColor: g.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Reconciliation Waterfall: Direct -> Overhead -> Profit -> Contingency -> GST -> Grand Total */}
        <div className="lg:col-span-5 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 space-y-2.5 text-xs">
          <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200 border-b border-zinc-200/70 dark:border-zinc-800 pb-2">
            Cost Reconciliation Waterfall
          </div>

          <div className="flex justify-between">
            <span className="text-zinc-600 dark:text-zinc-400">1. Direct Construction Cost</span>
            <span className="font-mono font-bold text-zinc-900 dark:text-white">
              ₹{Math.round(dashboard.directConstructionCost).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-600 dark:text-zinc-400">2. Site Overhead ({rateConfig.overheadPercent}%)</span>
            <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">
              + ₹{Math.round(dashboard.overheadAmount).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-600 dark:text-zinc-400">3. Contractor Profit ({rateConfig.contractorProfitPercent}%)</span>
            <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">
              + ₹{Math.round(dashboard.contractorProfitAmount).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-600 dark:text-zinc-400">4. Contingency ({rateConfig.contingencyPercent}%)</span>
            <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">
              + ₹{Math.round(dashboard.contingencyAmount).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">Pre-Tax Project Subtotal</span>
            <span className="font-mono font-bold text-zinc-900 dark:text-white">
              ₹{Math.round(dashboard.preTaxSubtotal).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-600 dark:text-zinc-400">5. GST ({rateConfig.gstPercent}%)</span>
            <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">
              + ₹{Math.round(dashboard.gstAmount).toLocaleString('en-IN')}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-300/80 dark:border-teal-800 flex items-center justify-between mt-2">
            <div>
              <span className="text-[10px] font-black uppercase text-teal-700 dark:text-teal-300 block">
                Grand Total Project Cost
              </span>
              <span className="text-[10px] text-zinc-500">
                For {builtUpAreaSqFt.toLocaleString()} sq ft ({(builtUpAreaSqFt * 0.092903).toFixed(1)} sq m)
              </span>
            </div>
            <span className="text-base font-black font-mono text-teal-700 dark:text-teal-300">
              ₹{Math.round(dashboard.totalEstimatedProjectCost).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
