import { Box, Coins } from 'lucide-react';
import type { RCCCostMarkupConfig, RCCProjectCostBreakdown } from '../../utils/rcc/costEstimator';
import type { MaterialProcurementSchedule, RCCRateSettings } from '../../utils/rcc/materialCalculator';

interface ProcurementAndCostPanelProps {
  procurement: MaterialProcurementSchedule;
  costBreakdown: RCCProjectCostBreakdown;
  rates: RCCRateSettings;
  markups: RCCCostMarkupConfig;
  onRateChange: (key: keyof RCCRateSettings, val: number) => void;
  onMarkupChange: (patch: Partial<RCCCostMarkupConfig>) => void;
}

export default function ProcurementAndCostPanel({
  procurement,
  costBreakdown,
  rates,
  markups,
  onRateChange,
  onMarkupChange,
}: ProcurementAndCostPanelProps) {
  return (
    <div className="space-y-5">
      {/* Full Material Procurement Schedule */}
      <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600">
              <Box className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
                Complete Material Procurement Schedule
              </h3>
              <p className="text-[11px] text-zinc-500">
                Required vs Procurement quantities • Steel source:{' '}
                <strong className="text-indigo-600">
                  {procurement.steel.source === 'bbs' ? 'Detailed BBS' : 'Member Steel Ratio'}
                </strong>
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-bold uppercase text-zinc-400">
                <th className="py-2 px-3">Material / Resource</th>
                <th className="py-2 px-3 text-right">Required Qty</th>
                <th className="py-2 px-3 text-right">Procurement Qty</th>
                <th className="py-2 px-3">Unit</th>
                <th className="py-2 px-3 text-right">Rate (₹)</th>
                <th className="py-2 px-3 text-right">Total Cost (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
              {procurement.rows.map((r) => (
                <tr key={r.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-zinc-900 dark:text-white">{r.name}</div>
                    <div className="text-[10px] text-zinc-400">{r.secondaryText}</div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-zinc-600 dark:text-zinc-400">
                    {r.requiredQty.toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-zinc-900 dark:text-white">
                    {r.procurementQty.toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3 text-zinc-500">{r.unit}</td>
                  <td className="py-2.5 px-3 text-right font-mono">₹{r.rate.toLocaleString('en-IN')}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    ₹{r.totalCost.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Diameter-wise steel pills */}
        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap gap-2 text-[11px] font-mono">
          {([
            ['Ø6mm', procurement.steel.diameterSummary.dia6mmKg],
            ['Ø8mm', procurement.steel.diameterSummary.dia8mmKg],
            ['Ø10mm', procurement.steel.diameterSummary.dia10mmKg],
            ['Ø12mm', procurement.steel.diameterSummary.dia12mmKg],
            ['Ø16mm', procurement.steel.diameterSummary.dia16mmKg],
            ['Ø20mm', procurement.steel.diameterSummary.dia20mmKg],
            ['Ø25mm', procurement.steel.diameterSummary.dia25mmKg],
            ['Ø32mm', procurement.steel.diameterSummary.dia32mmKg],
          ] as const)
            .filter(([, kg]) => kg > 0)
            .map(([dia, kg]) => (
              <span
                key={dia}
                className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 font-bold"
              >
                {dia}: {kg.toLocaleString()} kg
              </span>
            ))}
        </div>
      </div>

      {/* Advanced Cost Estimation & Rate Config */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-2.5">
            <Coins className="w-4 h-4 text-indigo-500" />
            <h4 className="font-bold text-sm text-zinc-900 dark:text-white">
              Editable Execution, Equipment &amp; Markup Rates
            </h4>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Aggregate (₹/cft)</label>
              <input type="number" min="0" value={rates.aggregateCft} onChange={(e) => onRateChange('aggregateCft', Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1.5 px-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Binding Wire (₹/kg)</label>
              <input type="number" min="0" value={rates.bindingWireKg} onChange={(e) => onRateChange('bindingWireKg', Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1.5 px-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Admixture (₹/L)</label>
              <input type="number" min="0" value={rates.admixtureLitre} onChange={(e) => onRateChange('admixtureLitre', Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1.5 px-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Concrete Lab (₹/m³)</label>
              <input type="number" min="0" value={rates.concreteLabourPerM3} onChange={(e) => onRateChange('concreteLabourPerM3', Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1.5 px-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Rebar Fixing (₹/kg)</label>
              <input type="number" min="0" step="0.5" value={rates.steelFixingLabourPerKg} onChange={(e) => onRateChange('steelFixingLabourPerKg', Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1.5 px-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Equipment (₹/m³)</label>
              <input type="number" min="0" value={rates.equipmentPerM3} onChange={(e) => onRateChange('equipmentPerM3', Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1.5 px-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Transport (₹/m³)</label>
              <input type="number" min="0" value={rates.transportPerM3} onChange={(e) => onRateChange('transportPerM3', Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1.5 px-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Misc Lump Sum (₹)</label>
              <input type="number" min="0" value={rates.miscLumpSum} onChange={(e) => onRateChange('miscLumpSum', Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1.5 px-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Overheads (%)</label>
              <input type="number" min="0" step="0.5" value={markups.overheadsPercent} onChange={(e) => onMarkupChange({ overheadsPercent: Math.max(0, parseFloat(e.target.value) || 0) })} className="saas-input py-1.5 px-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Contingency (%)</label>
              <input type="number" min="0" step="0.5" value={markups.contingencyPercent} onChange={(e) => onMarkupChange({ contingencyPercent: Math.max(0, parseFloat(e.target.value) || 0) })} className="saas-input py-1.5 px-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">GST (%)</label>
              <input type="number" min="0" step="0.5" value={markups.gstPercent} onChange={(e) => onMarkupChange({ gstPercent: Math.max(0, parseFloat(e.target.value) || 0) })} className="saas-input py-1.5 px-2 text-xs font-mono" />
            </div>
          </div>
          <p className="text-[10px] text-zinc-400">
            Note: Indicative editable rates only — confirm current local vendor &amp; contractor quotes before tendering.
          </p>
        </div>

        {/* Complete Project Cost Breakdown */}
        <div className="lg:col-span-6 p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2.5">
            <h4 className="font-bold text-sm text-zinc-900 dark:text-white">
              Project Cost Breakdown &amp; Reconciliation
            </h4>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300">
              Total Share Mix
            </span>
          </div>

          {costBreakdown.grandTotal > 0 && (() => {
            const gt = costBreakdown.grandTotal;
            const steelPct = Math.round((costBreakdown.tmtSteelCost / gt) * 100);
            const concPct = Math.round((costBreakdown.concreteMaterialCost / gt) * 100);
            const formOtherMatPct = Math.round(((costBreakdown.shutteringMaterialCost + costBreakdown.bindingWireCost) / gt) * 100);
            const labEquipPct = Math.round(((costBreakdown.labourSubtotal + costBreakdown.equipmentSubtotal + costBreakdown.transportationCost + costBreakdown.miscellaneousCost) / gt) * 100);
            const markupPct = Math.max(0, 100 - steelPct - concPct - formOtherMatPct - labEquipPct);
            return (
              <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800 space-y-2">
                <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-zinc-200 dark:bg-zinc-800">
                  <div style={{ width: `${concPct}%` }} className="bg-indigo-600" title={`Concrete Materials: ${concPct}%`} />
                  <div style={{ width: `${steelPct}%` }} className="bg-violet-500" title={`TMT Steel: ${steelPct}%`} />
                  <div style={{ width: `${formOtherMatPct}%` }} className="bg-sky-500" title={`Shuttering & Wire: ${formOtherMatPct}%`} />
                  <div style={{ width: `${labEquipPct}%` }} className="bg-emerald-500" title={`Labour/Equip/Trans: ${labEquipPct}%`} />
                  <div style={{ width: `${markupPct}%` }} className="bg-amber-500" title={`Overheads & GST: ${markupPct}%`} />
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-semibold text-zinc-500">
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-600" />Concrete {concPct}%</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-violet-500" />Steel {steelPct}%</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-500" />Formwork {formOtherMatPct}%</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />Execution {labEquipPct}%</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />Taxes/OH {markupPct}%</span>
                </div>
              </div>
            );
          })()}

          <div className="flex justify-between"><span className="text-zinc-500">Concrete Materials (Cement, Sand, Agg, Admix, Water)</span><span className="font-mono font-semibold">₹{costBreakdown.concreteMaterialCost.toLocaleString('en-IN')}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">TMT Reinforcement Steel</span><span className="font-mono font-semibold">₹{costBreakdown.tmtSteelCost.toLocaleString('en-IN')}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">Shuttering Material (Amortized)</span><span className="font-mono font-semibold">₹{costBreakdown.shutteringMaterialCost.toLocaleString('en-IN')}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">GI Binding Wire</span><span className="font-mono font-semibold">₹{costBreakdown.bindingWireCost.toLocaleString('en-IN')}</span></div>
          <div className="flex justify-between pt-1.5 border-t border-zinc-100 dark:border-zinc-800 font-bold"><span>Material Subtotal</span><span className="font-mono text-indigo-600">₹{costBreakdown.materialSubtotal.toLocaleString('en-IN')}</span></div>

          <div className="flex justify-between"><span className="text-zinc-500">Labour Subtotal (Concrete + Rebar + Formwork)</span><span className="font-mono font-semibold">₹{costBreakdown.labourSubtotal.toLocaleString('en-IN')}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">Equipment Subtotal</span><span className="font-mono font-semibold">₹{costBreakdown.equipmentSubtotal.toLocaleString('en-IN')}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">Transportation &amp; Miscellaneous</span><span className="font-mono font-semibold">₹{(costBreakdown.transportationCost + costBreakdown.miscellaneousCost).toLocaleString('en-IN')}</span></div>

          <div className="flex justify-between pt-1.5 border-t border-zinc-100 dark:border-zinc-800 font-bold"><span>Direct Construction Cost</span><span className="font-mono">₹{costBreakdown.directConstructionCost.toLocaleString('en-IN')}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">Overheads ({markups.overheadsPercent}%) + Contingency ({markups.contingencyPercent}%)</span><span className="font-mono">₹{(costBreakdown.overheadsAmount + costBreakdown.contingencyAmount).toLocaleString('en-IN')}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">GST ({markups.gstPercent}%)</span><span className="font-mono">₹{costBreakdown.gstAmount.toLocaleString('en-IN')}</span></div>

          <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-950/40 dark:to-blue-950/20 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between mt-2">
            <div>
              <span className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 block">Grand Total Estimate</span>
              <span className="text-[10px] text-zinc-500">₹{costBreakdown.costPerCumConcrete.toLocaleString('en-IN')} / m³ concrete</span>
            </div>
            <span className="text-lg font-black font-mono text-zinc-900 dark:text-white">
              ₹{costBreakdown.grandTotal.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
