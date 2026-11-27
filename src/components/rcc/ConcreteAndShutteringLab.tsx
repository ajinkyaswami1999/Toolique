import { AlertTriangle, FlaskConical, Layers } from 'lucide-react';
import {
  type ConcreteGradeCode,
  type ConcreteMaterialBreakdown,
  type ConcreteMixMode,
  type DesignMixInputs,
  RCC_MIX_GRADES,
} from '../../utils/rcc/concreteCalculator';
import {
  FORMWORK_MATERIALS,
  type ShutteringCalculationResult,
  type ShutteringMaterialType,
  type ShutteringRateUnit,
  calculateNonOverlappingSlabBeamShutteringSqM,
} from '../../utils/rcc/shutteringCalculator';
import type { RCCRateSettings } from '../../utils/rcc/materialCalculator';
import { useState } from 'react';

interface ConcreteAndShutteringLabProps {
  mixGrade: ConcreteGradeCode;
  mixMode: ConcreteMixMode;
  designMix: DesignMixInputs;
  concreteResult: ConcreteMaterialBreakdown;
  onMixGradeChange: (g: ConcreteGradeCode) => void;
  onMixModeChange: (m: ConcreteMixMode) => void;
  onDesignMixChange: (patch: Partial<DesignMixInputs>) => void;
  shutteringMaterial: ShutteringMaterialType;
  shutteringRateUnit: ShutteringRateUnit;
  shutteringReuseCycles: number;
  shutteringWastagePercent: number;
  shutteringResult: ShutteringCalculationResult;
  rates: RCCRateSettings;
  onShutteringConfigChange: (patch: {
    materialType?: ShutteringMaterialType;
    rateUnit?: ShutteringRateUnit;
    reuseCycles?: number;
    wastagePercent?: number;
  }) => void;
  onRateChange: (key: keyof RCCRateSettings, val: number) => void;
}

export default function ConcreteAndShutteringLab({
  mixGrade,
  mixMode,
  designMix,
  concreteResult,
  onMixGradeChange,
  onMixModeChange,
  onDesignMixChange,
  shutteringMaterial,
  shutteringRateUnit,
  shutteringReuseCycles,
  shutteringWastagePercent,
  shutteringResult,
  rates,
  onShutteringConfigChange,
  onRateChange,
}: ConcreteAndShutteringLabProps) {
  // Slab + Beam non-overlapping junction helper state
  const [junctionSlabArea, setJunctionSlabArea] = useState(27);
  const [junctionSlabPerim, setJunctionSlabPerim] = useState(21);
  const [junctionSlabThick, setJunctionSlabThick] = useState(0.125);
  const [junctionBeamLen, setJunctionBeamLen] = useState(21);
  const [junctionBeamWid, setJunctionBeamWid] = useState(0.23);
  const [junctionBeamDepth, setJunctionBeamDepth] = useState(0.375);

  const junctionCheck = calculateNonOverlappingSlabBeamShutteringSqM({
    slabGrossAreaSqM: junctionSlabArea,
    slabPerimeterM: junctionSlabPerim,
    slabThicknessM: junctionSlabThick,
    beamLengthM: junctionBeamLen,
    beamWidthM: junctionBeamWid,
    beamTotalDepthM: junctionBeamDepth,
    deductBeamSoffitFromSlab: true,
  });

  const gradeInfo = RCC_MIX_GRADES[mixGrade];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* A. Advanced Concrete Mix Calculator */}
      <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600">
              <FlaskConical className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
                Concrete Mix Calculator (M10 – M40)
              </h3>
              <p className="text-[11px] text-zinc-500">IS 456 Nominal Mix vs IS 10262 Design Mix</p>
            </div>
          </div>

          <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-lg text-xs font-bold">
            <button
              type="button"
              onClick={() => onMixModeChange('nominal')}
              className={`px-2.5 py-1 rounded-md transition ${
                mixMode === 'nominal'
                  ? 'bg-white dark:bg-zinc-900 text-indigo-600 shadow-2xs'
                  : 'text-zinc-500'
              }`}
            >
              Nominal
            </button>
            <button
              type="button"
              onClick={() => onMixModeChange('design')}
              className={`px-2.5 py-1 rounded-md transition ${
                mixMode === 'design'
                  ? 'bg-white dark:bg-zinc-900 text-indigo-600 shadow-2xs'
                  : 'text-zinc-500'
              }`}
            >
              Design Mix
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Concrete Grade</label>
            <select
              value={mixGrade}
              onChange={(e) => onMixGradeChange(e.target.value as ConcreteGradeCode)}
              className="saas-select py-1.5 px-2.5 text-xs font-bold"
            >
              {(Object.keys(RCC_MIX_GRADES) as ConcreteGradeCode[]).map((g) => (
                <option key={g} value={g}>
                  {RCC_MIX_GRADES[g].name}
                </option>
              ))}
            </select>
          </div>
          <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-200/70 dark:border-zinc-800/70">
            <span className="text-[10px] text-zinc-400 block">Target Strength</span>
            <span className="text-xs font-black text-indigo-600 font-mono">{gradeInfo.strengthMpa} N/mm² (MPa)</span>
          </div>
        </div>

        {concreteResult.modeWarning && (
          <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{concreteResult.modeWarning}</span>
          </div>
        )}

        {mixMode === 'design' && (
          <div className="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/60 dark:border-indigo-800/40 space-y-2.5">
            <div className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-300">
              Approved IS 10262 Mix Proportions (per m³ Concrete)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Cement (kg/m³)</label>
                <input
                  type="number"
                  min="150"
                  value={designMix.cementKgPerM3}
                  onChange={(e) => onDesignMixChange({ cementKgPerM3: Math.max(100, parseFloat(e.target.value) || 340) })}
                  className="saas-input py-1 px-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Fine Agg. (kg/m³)</label>
                <input
                  type="number"
                  min="200"
                  value={designMix.fineAggregateKgPerM3}
                  onChange={(e) => onDesignMixChange({ fineAggregateKgPerM3: Math.max(100, parseFloat(e.target.value) || 680) })}
                  className="saas-input py-1 px-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Coarse Agg. (kg/m³)</label>
                <input
                  type="number"
                  min="400"
                  value={designMix.coarseAggregateKgPerM3}
                  onChange={(e) => onDesignMixChange({ coarseAggregateKgPerM3: Math.max(100, parseFloat(e.target.value) || 1140) })}
                  className="saas-input py-1 px-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">W/C Ratio</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.25"
                  max="0.7"
                  value={designMix.waterCementRatio}
                  onChange={(e) => onDesignMixChange({ waterCementRatio: Math.max(0.25, parseFloat(e.target.value) || 0.45) })}
                  className="saas-input py-1 px-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Sand Density (kg/m³)</label>
                <input
                  type="number"
                  min="1200"
                  value={designMix.sandDensityKgM3}
                  onChange={(e) => onDesignMixChange({ sandDensityKgM3: Math.max(1000, parseFloat(e.target.value) || 1600) })}
                  className="saas-input py-1 px-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[9px] font-bold text-zinc-500 mb-0.5">Admixture (% cem)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={designMix.admixturePercentByCementWeight}
                  onChange={(e) => onDesignMixChange({ admixturePercentByCementWeight: Math.max(0, parseFloat(e.target.value) || 0) })}
                  className="saas-input py-1 px-2 text-xs font-mono"
                />
              </div>
            </div>
          </div>
        )}

        {/* Formula Breakdown & Batching Outputs */}
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 space-y-2 text-xs">
          <div className="font-bold text-zinc-800 dark:text-zinc-200">Formula Breakdown (Active Member)</div>
          <ul className="space-y-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
            {concreteResult.formulaSteps.map((st, idx) => (
              <li key={idx}>• {st}</li>
            ))}
          </ul>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-zinc-200/70 dark:border-zinc-800 font-mono">
            <div>
              <span className="text-[9px] text-zinc-400 block">Cement</span>
              <strong>{concreteResult.cementKg} kg ({concreteResult.cementBags} Bags)</strong>
            </div>
            <div>
              <span className="text-[9px] text-zinc-400 block">Fine Agg.</span>
              <strong>{concreteResult.sandM3} m³</strong>
            </div>
            <div>
              <span className="text-[9px] text-zinc-400 block">Coarse Agg.</span>
              <strong>{concreteResult.aggM3} m³</strong>
            </div>
            <div>
              <span className="text-[9px] text-zinc-400 block">Water / Admix</span>
              <strong>{concreteResult.waterLiters} L / {concreteResult.admixtureLiters} L</strong>
            </div>
          </div>
        </div>
      </div>

      {/* B. Advanced Shuttering Calculator */}
      <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
                Advanced Shuttering &amp; Formwork Analyzer
              </h3>
              <p className="text-[11px] text-zinc-500">Material type, reuse cycles, labour &amp; surface overlap check</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Formwork Material Type</label>
            <select
              value={shutteringMaterial}
              onChange={(e) => {
                const mat = e.target.value as ShutteringMaterialType;
                onShutteringConfigChange({
                  materialType: mat,
                  reuseCycles: FORMWORK_MATERIALS[mat].typicalReuseCycles,
                });
              }}
              className="saas-select py-1.5 px-2 text-xs font-bold"
            >
              {Object.values(FORMWORK_MATERIALS).map((fm) => (
                <option key={fm.id} value={fm.id}>
                  {fm.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Rate Unit &amp; Reuse Cycles</label>
            <div className="flex gap-1.5">
              <select
                value={shutteringRateUnit}
                onChange={(e) => onShutteringConfigChange({ rateUnit: e.target.value as ShutteringRateUnit })}
                className="saas-select py-1.5 px-2 text-xs w-24"
              >
                <option value="sqft">₹ / sq.ft</option>
                <option value="sqm">₹ / m²</option>
              </select>
              <input
                type="number"
                min="1"
                max="100"
                value={shutteringReuseCycles}
                onChange={(e) => onShutteringConfigChange({ reuseCycles: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                className="saas-input py-1.5 px-2 text-xs font-mono"
                title="Reuse cycles"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              Material Rate (₹/{shutteringRateUnit})
            </label>
            <input
              type="number"
              min="0"
              value={rates.shutteringMaterialPerUnit}
              onChange={(e) => onRateChange('shutteringMaterialPerUnit', Math.max(0, parseFloat(e.target.value) || 0))}
              className="saas-input py-1.5 px-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              Fixing Labour (₹/{shutteringRateUnit}) &amp; Wastage %
            </label>
            <div className="flex gap-1.5">
              <input
                type="number"
                min="0"
                value={rates.shutteringLabourPerUnit}
                onChange={(e) => onRateChange('shutteringLabourPerUnit', Math.max(0, parseFloat(e.target.value) || 0))}
                className="saas-input py-1.5 px-2 text-xs font-mono"
              />
              <input
                type="number"
                min="0"
                max="25"
                value={shutteringWastagePercent}
                onChange={(e) => onShutteringConfigChange({ wastagePercent: Math.max(0, parseFloat(e.target.value) || 0) })}
                className="saas-input py-1.5 px-2 text-xs font-mono w-16"
                title="Shuttering wastage %"
              />
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
          <div>
            <span className="text-[9px] text-zinc-400 block">Contact Area</span>
            <strong>{shutteringResult.netContactAreaSqM} m² ({shutteringResult.netContactAreaSqFt} sf)</strong>
          </div>
          <div>
            <span className="text-[9px] text-zinc-400 block">Ply Sheets / Props</span>
            <strong>{shutteringResult.plywoodSheets32SqFt} / {shutteringResult.propsCount}</strong>
          </div>
          <div>
            <span className="text-[9px] text-zinc-400 block">Amortized Mat.</span>
            <strong>₹{shutteringResult.effectiveMaterialCost.toLocaleString('en-IN')}</strong>
          </div>
          <div>
            <span className="text-[9px] text-zinc-400 block">Total (Mat+Lab)</span>
            <strong className="text-indigo-600">₹{shutteringResult.totalShutteringCost.toLocaleString('en-IN')}</strong>
          </div>
        </div>

        {/* Non-Overlapping Slab-Beam Contact Check */}
        <div className="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/60 dark:border-indigo-800/40 space-y-2 text-xs">
          <div className="font-bold text-indigo-700 dark:text-indigo-300 text-[11px]">
            Slab + Beam Common Junction Anti-Double-Counting Check
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-[10px]">
            <label>Slab m²<input type="number" value={junctionSlabArea} onChange={(e) => setJunctionSlabArea(Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1 px-1.5 text-xs font-mono mt-0.5" /></label>
            <label>Perim m<input type="number" value={junctionSlabPerim} onChange={(e) => setJunctionSlabPerim(Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1 px-1.5 text-xs font-mono mt-0.5" /></label>
            <label>Slab T m<input type="number" step="0.01" value={junctionSlabThick} onChange={(e) => setJunctionSlabThick(Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1 px-1.5 text-xs font-mono mt-0.5" /></label>
            <label>Beam L m<input type="number" value={junctionBeamLen} onChange={(e) => setJunctionBeamLen(Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1 px-1.5 text-xs font-mono mt-0.5" /></label>
            <label>Beam B m<input type="number" step="0.01" value={junctionBeamWid} onChange={(e) => setJunctionBeamWid(Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1 px-1.5 text-xs font-mono mt-0.5" /></label>
            <label>Beam D m<input type="number" step="0.01" value={junctionBeamDepth} onChange={(e) => setJunctionBeamDepth(Math.max(0, parseFloat(e.target.value) || 0))} className="saas-input py-1 px-1.5 text-xs font-mono mt-0.5" /></label>
          </div>
          <div className="text-[11px] font-mono text-zinc-700 dark:text-zinc-300">
            Unique Contact = Slab Bottom ({junctionCheck.slabBottomSqM} m²) + Slab Edges ({junctionCheck.slabEdgesSqM} m²) + Beam Bottom ({junctionCheck.beamBottomSqM} m²) + Net Beam Sides ({junctionCheck.beamSidesSqM} m²) = <strong className="text-indigo-600">{junctionCheck.totalUniqueContactSqM} m²</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
