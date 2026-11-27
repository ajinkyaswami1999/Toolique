import { useState } from 'react';
import { Calculator, Edit3, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  BBS_DIAMETERS_MM,
  BBS_SHAPES,
  type BBSBarShape,
  type BBSDiameterMm,
  type BBSRowInput,
  type BBSSummaryResult,
} from '../../utils/rcc/bbsCalculator';
import type { RCCBOQMemberItem } from '../../utils/rcc/boqCalculator';

interface BBSGeneratorPanelProps {
  boqItems: RCCBOQMemberItem[];
  bbsRows: BBSRowInput[];
  bbsSummary: BBSSummaryResult;
  bbsWastagePercent: number;
  bindingWireKgPerMT: number;
  useBBSForProcurement: boolean;
  onToggleUseBBS: (val: boolean) => void;
  onWastageChange: (val: number) => void;
  onBindingWireRateChange: (val: number) => void;
  onAddRow: (row: BBSRowInput) => void;
  onUpdateRow: (id: string, patch: Partial<BBSRowInput>) => void;
  onDeleteRow: (id: string) => void;
  onClearRows: () => void;
}

export default function BBSGeneratorPanel({
  boqItems,
  bbsRows,
  bbsSummary,
  bbsWastagePercent,
  bindingWireKgPerMT,
  useBBSForProcurement,
  onToggleUseBBS,
  onWastageChange,
  onBindingWireRateChange,
  onAddRow,
  onUpdateRow,
  onDeleteRow,
  onClearRows,
}: BBSGeneratorPanelProps) {
  const [memberName, setMemberName] = useState('Roof Slab S1');
  const [barMark, setBarMark] = useState('M1');
  const [diameterMm, setDiameterMm] = useState<BBSDiameterMm>(10);
  const [shape, setShape] = useState<BBSBarShape>('straight');
  const [countMode, setCountMode] = useState<'direct' | 'spacing'>('spacing');
  const [barCount, setBarCount] = useState(20);
  const [distributionLengthM, setDistributionLengthM] = useState(6.0);
  const [spacingMm, setSpacingMm] = useState(150);
  const [spanOrLegAM, setSpanOrLegAM] = useState(4.5);
  const [legBOrWidthM, setLegBOrWidthM] = useState(0.375);
  const [crankDepthM, setCrankDepthM] = useState(0.085);
  const [crankCount, setCrankCount] = useState(2);
  const [clearCoverMm, setClearCoverMm] = useState(20);
  const [hookLengthMm, setHookLengthMm] = useState(100);
  const [includeEndHooks, setIncludeEndHooks] = useState(false);
  const [bendAllowance90Mm, setBendAllowance90Mm] = useState(20); // 2d for 10mm
  const [bendAllowance135Mm, setBendAllowance135Mm] = useState(30); // 3d for 10mm
  const [lapLengthMm, setLapLengthMm] = useState(0);
  const [developmentLengthMm, setDevelopmentLengthMm] = useState(500);
  const [editingCuttingId, setEditingCuttingId] = useState<string | null>(null);

  const handleDiaSelect = (d: BBSDiameterMm) => {
    setDiameterMm(d);
    setBendAllowance90Mm(2 * d);
    setBendAllowance135Mm(3 * d);
    setHookLengthMm(10 * d);
    setDevelopmentLengthMm(50 * d);
  };

  const handleAddBar = () => {
    const newRow: BBSRowInput = {
      id: `bbs_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      memberName: memberName.trim() || 'RCC Member',
      barMark: barMark.trim() || `B${bbsRows.length + 1}`,
      diameterMm,
      shape,
      countMode,
      barCount,
      distributionLengthM,
      spacingMm,
      spanOrLegAM,
      legBOrWidthM,
      crankDepthM,
      crankCount,
      clearCoverMm,
      hookLengthMm,
      includeEndHooks,
      bendAllowance90Mm,
      bendAllowance135Mm,
      lapLengthMm,
      developmentLengthMm,
      manualCuttingLengthM: null,
    };
    onAddRow(newRow);
    setBarMark(`M${bbsRows.length + 2}`);
  };

  const activeShapeMeta = BBS_SHAPES.find((s) => s.id === shape) || BBS_SHAPES[0];

  return (
    <div className="space-y-5">
      {/* BBS Entry Builder Card */}
      <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
                Detailed Reinforcement BBS Generator (IS 2502 / SP 34)
              </h3>
              <p className="text-[11px] text-zinc-500">
                Weight (kg/m) = Diameter² / 162 • Shape-specific cutting lengths with editable bends, hooks, cover &amp; laps
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs font-bold text-indigo-700 dark:text-indigo-300 cursor-pointer">
            <input
              type="checkbox"
              checked={useBBSForProcurement}
              onChange={(e) => onToggleUseBBS(e.target.checked)}
              className="rounded text-indigo-600"
            />
            <span>Use BBS Steel in Project Procurement ({bbsRows.length} bars)</span>
          </label>
        </div>

        {/* Shape & Member Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">
              Structural Member
            </label>
            <input
              type="text"
              list="rcc-boq-member-names"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              className="saas-input py-1.5 px-2.5 text-xs font-semibold"
              placeholder="e.g. Roof Slab S1"
            />
            <datalist id="rcc-boq-member-names">
              {boqItems.map((it) => (
                <option key={it.id} value={`${it.memberLabel} (${it.floorName})`} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">
              Bar Mark
            </label>
            <input
              type="text"
              value={barMark}
              onChange={(e) => setBarMark(e.target.value)}
              className="saas-input py-1.5 px-2.5 text-xs font-mono font-bold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">
              Bar Diameter (mm)
            </label>
            <select
              value={diameterMm}
              onChange={(e) => handleDiaSelect(parseInt(e.target.value, 10) as BBSDiameterMm)}
              className="saas-select py-1.5 px-2.5 text-xs font-mono font-bold"
            >
              {BBS_DIAMETERS_MM.map((d) => (
                <option key={d} value={d}>
                  Ø{d} mm ({((d * d) / 162).toFixed(3)} kg/m)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-300 mb-1">
              Bar Shape
            </label>
            <select
              value={shape}
              onChange={(e) => setShape(e.target.value as BBSBarShape)}
              className="saas-select py-1.5 px-2.5 text-xs font-bold"
            >
              {BBS_SHAPES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-8 px-3.5 py-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-800/50 space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Cutting Length Formula ({activeShapeMeta.label})
            </div>
            <div className="text-xs text-indigo-900 dark:text-indigo-200 font-mono">
              {activeShapeMeta.formulaDesc}
            </div>
            <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
              Dia Ø{diameterMm}mm • Unit wt {((diameterMm * diameterMm) / 162).toFixed(3)} kg/m • Clear cover {clearCoverMm}mm • Ld {developmentLengthMm}mm
            </div>
          </div>

          <div className="md:col-span-4 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center">
            <svg viewBox="0 0 220 72" className="w-full max-w-[210px] h-14 text-indigo-600 dark:text-indigo-400" aria-label={`${activeShapeMeta.label} diagram`}>
              {shape === 'straight' && (
                <>
                  <line x1="20" y1="36" x2="200" y2="36" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                  <circle cx="20" cy="36" r="3" className="fill-indigo-500" />
                  <circle cx="200" cy="36" r="3" className="fill-indigo-500" />
                  <text x="110" y="24" textAnchor="middle" className="fill-zinc-500 text-[10px] font-mono">L = Span - 2*Cover</text>
                </>
              )}
              {shape === 'l_shape' && (
                <>
                  <polyline points="30,54 30,18 190,18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  <text x="110" y="34" textAnchor="middle" className="fill-zinc-500 text-[10px] font-mono">Leg A</text>
                  <text x="48" y="48" className="fill-zinc-500 text-[10px] font-mono">B</text>
                </>
              )}
              {shape === 'u_shape' && (
                <>
                  <polyline points="35,54 35,18 185,18 185,54" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  <text x="110" y="34" textAnchor="middle" className="fill-zinc-500 text-[10px] font-mono">Span + 2*Legs - Bends</text>
                </>
              )}
              {shape === 'cranked' && (
                <>
                  <polyline points="18,46 68,46 92,22 128,22 152,46 202,46" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  <text x="110" y="62" textAnchor="middle" className="fill-zinc-500 text-[10px] font-mono">L + 0.42*D*Cranks</text>
                </>
              )}
              {shape === 'rect_stirrup' && (
                <>
                  <rect x="65" y="14" width="90" height="44" rx="4" fill="none" stroke="currentColor" strokeWidth="3.5" />
                  <line x1="65" y1="22" x2="77" y2="30" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  <line x1="73" y1="14" x2="83" y2="24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  <text x="110" y="40" textAnchor="middle" className="fill-zinc-500 text-[10px] font-mono">2(A+B) + 2*Hooks</text>
                </>
              )}
              {shape === 'circular_stirrup' && (
                <>
                  <circle cx="110" cy="36" r="24" fill="none" stroke="currentColor" strokeWidth="3.5" />
                  <line x1="127" y1="19" x2="141" y2="27" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  <text x="110" y="39" textAnchor="middle" className="fill-zinc-500 text-[10px] font-mono">π*D + 2*Hooks</text>
                </>
              )}
              {shape === 'custom' && (
                <>
                  <polyline points="24,48 70,18 145,48 196,22" fill="none" stroke="currentColor" strokeWidth="3.5" strokeDasharray="5 3" strokeLinecap="round" />
                  <text x="110" y="63" textAnchor="middle" className="fill-zinc-500 text-[10px] font-mono">Custom Profile (Editable)</text>
                </>
              )}
            </svg>
          </div>
        </div>

        {/* Geometry, Spacing & Allowance Parameters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Count Mode</label>
            <select
              value={countMode}
              onChange={(e) => setCountMode(e.target.value as 'direct' | 'spacing')}
              className="saas-select py-1.5 px-2 text-xs"
            >
              <option value="spacing">From Spacing</option>
              <option value="direct">Direct Bar Count</option>
            </select>
          </div>

          {countMode === 'spacing' ? (
            <>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Dist. Span (m)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={distributionLengthM}
                  onChange={(e) => setDistributionLengthM(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                  className="saas-input py-1.5 px-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Spacing (mm c/c)</label>
                <input
                  type="number"
                  step="10"
                  min="50"
                  value={spacingMm}
                  onChange={(e) => setSpacingMm(Math.max(25, parseFloat(e.target.value) || 150))}
                  className="saas-input py-1.5 px-2 text-xs font-mono"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Number of Bars</label>
              <input
                type="number"
                min="1"
                value={barCount}
                onChange={(e) => setBarCount(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="saas-input py-1.5 px-2 text-xs font-mono"
              />
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              {shape === 'rect_stirrup'
                ? 'Member Width (m)'
                : shape === 'circular_stirrup'
                ? 'Col Diameter (m)'
                : shape === 'custom'
                ? 'Cutting Length (m)'
                : 'Span / Leg A (m)'}
            </label>
            <input
              type="number"
              step="0.05"
              min="0.05"
              value={spanOrLegAM}
              onChange={(e) => setSpanOrLegAM(Math.max(0.05, parseFloat(e.target.value) || 0.05))}
              className="saas-input py-1.5 px-2 text-xs font-mono"
            />
          </div>

          {(shape === 'l_shape' || shape === 'u_shape' || shape === 'rect_stirrup') && (
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">
                {shape === 'rect_stirrup' ? 'Member Depth (m)' : 'Leg B (m)'}
              </label>
              <input
                type="number"
                step="0.025"
                min="0.05"
                value={legBOrWidthM}
                onChange={(e) => setLegBOrWidthM(Math.max(0.05, parseFloat(e.target.value) || 0.05))}
                className="saas-input py-1.5 px-2 text-xs font-mono"
              />
            </div>
          )}

          {shape === 'cranked' && (
            <>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Crank Depth (m)</label>
                <input
                  type="number"
                  step="0.005"
                  min="0"
                  value={crankDepthM}
                  onChange={(e) => setCrankDepthM(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="saas-input py-1.5 px-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Cranks / Bar</label>
                <input
                  type="number"
                  min="1"
                  max="2"
                  value={crankCount}
                  onChange={(e) => setCrankCount(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="saas-input py-1.5 px-2 text-xs font-mono"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Clear Cover (mm)</label>
            <input
              type="number"
              min="0"
              value={clearCoverMm}
              onChange={(e) => setClearCoverMm(Math.max(0, parseFloat(e.target.value) || 0))}
              className="saas-input py-1.5 px-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Hook Length (mm)</label>
            <input
              type="number"
              min="0"
              value={hookLengthMm}
              onChange={(e) => setHookLengthMm(Math.max(0, parseFloat(e.target.value) || 0))}
              className="saas-input py-1.5 px-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">90° Bend Ded. (mm)</label>
            <input
              type="number"
              min="0"
              value={bendAllowance90Mm}
              onChange={(e) => setBendAllowance90Mm(Math.max(0, parseFloat(e.target.value) || 0))}
              className="saas-input py-1.5 px-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">135° Bend Ded. (mm)</label>
            <input
              type="number"
              min="0"
              value={bendAllowance135Mm}
              onChange={(e) => setBendAllowance135Mm(Math.max(0, parseFloat(e.target.value) || 0))}
              className="saas-input py-1.5 px-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Lap Length (mm)</label>
            <input
              type="number"
              min="0"
              value={lapLengthMm}
              onChange={(e) => setLapLengthMm(Math.max(0, parseFloat(e.target.value) || 0))}
              className="saas-input py-1.5 px-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Dev. Length Ld (mm)</label>
            <input
              type="number"
              min="0"
              value={developmentLengthMm}
              onChange={(e) => setDevelopmentLengthMm(Math.max(0, parseFloat(e.target.value) || 0))}
              className="saas-input py-1.5 px-2 text-xs font-mono"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            {(shape === 'straight' || shape === 'cranked') && (
              <label className="flex items-center gap-1.5 font-semibold text-zinc-600 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeEndHooks}
                  onChange={(e) => setIncludeEndHooks(e.target.checked)}
                  className="rounded text-indigo-600"
                />
                <span>Add 2 End Hooks</span>
              </label>
            )}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-zinc-500">BBS Wastage %:</span>
              <input
                type="number"
                min="0"
                max="15"
                step="0.5"
                value={bbsWastagePercent}
                onChange={(e) => onWastageChange(Math.max(0, parseFloat(e.target.value) || 0))}
                className="saas-input py-1 px-2 text-xs font-mono w-16"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-zinc-500">Binding Wire (kg/MT):</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={bindingWireKgPerMT}
                onChange={(e) => onBindingWireRateChange(Math.max(0, parseFloat(e.target.value) || 0))}
                className="saas-input py-1 px-2 text-xs font-mono w-16"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddBar}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Bar Entry to BBS</span>
          </button>
        </div>
      </div>

      {/* BBS Schedule Output Table */}
      <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-sm text-zinc-900 dark:text-white">
            Bar Bending Schedule ({bbsSummary.rows.length} Bar Marks • {bbsSummary.totalBars} Bars)
          </h4>
          {bbsSummary.rows.length > 0 && (
            <button
              type="button"
              onClick={onClearRows}
              className="text-xs text-red-500 hover:text-red-600 font-semibold"
            >
              Clear BBS
            </button>
          )}
        </div>

        {bbsSummary.rows.length === 0 ? (
          <p className="text-xs text-zinc-500 py-4 text-center">
            No BBS entries yet. Configure bar mark dimensions above and click <strong>Add Bar Entry to BBS</strong>.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[860px]">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-bold uppercase text-zinc-400">
                  <th className="py-2 px-2">Mark</th>
                  <th className="py-2 px-2">Member Name</th>
                  <th className="py-2 px-2">Dia</th>
                  <th className="py-2 px-2">Shape &amp; Formula</th>
                  <th className="py-2 px-2 text-right">Bars</th>
                  <th className="py-2 px-2 text-right">Cut Len (m)</th>
                  <th className="py-2 px-2 text-right">Total Len (m)</th>
                  <th className="py-2 px-2 text-right">Unit Wt (kg/m)</th>
                  <th className="py-2 px-2 text-right">Total Wt (kg)</th>
                  <th className="py-2 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                {bbsSummary.rows.map((r) => (
                  <tr key={r.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="py-2 px-2 font-mono font-bold text-indigo-600">{r.barMark}</td>
                    <td className="py-2 px-2 font-semibold text-zinc-800 dark:text-zinc-200">{r.memberName}</td>
                    <td className="py-2 px-2 font-mono">Ø{r.diameterMm}mm</td>
                    <td className="py-2 px-2">
                      <div className="font-semibold text-zinc-700 dark:text-zinc-300">
                        {BBS_SHAPES.find((s) => s.id === r.shape)?.label}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-400">{r.formulaBreakdown}</div>
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-bold">{r.computedBarCount}</td>
                    <td className="py-2 px-2 text-right font-mono">
                      {editingCuttingId === r.id ? (
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={r.effectiveCuttingLengthM}
                          onChange={(e) =>
                            onUpdateRow(r.id, {
                              manualCuttingLengthM: Math.max(0, parseFloat(e.target.value) || 0),
                            })
                          }
                          onBlur={() => setEditingCuttingId(null)}
                          autoFocus
                          className="saas-input py-0.5 px-1.5 text-xs font-mono w-20 text-right"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingCuttingId(r.id)}
                          className="inline-flex items-center gap-1 hover:text-indigo-600"
                          title="Click to manually edit cutting length"
                        >
                          <span>{r.effectiveCuttingLengthM.toFixed(3)}</span>
                          {r.isManualCuttingLength && <span className="text-[9px] text-amber-600">*</span>}
                          <Edit3 className="w-3 h-3 text-zinc-400" />
                        </button>
                      )}
                    </td>
                    <td className="py-2 px-2 text-right font-mono">{r.totalLengthM.toFixed(2)}</td>
                    <td className="py-2 px-2 text-right font-mono text-zinc-500">{r.unitWeightKgPerM.toFixed(3)}</td>
                    <td className="py-2 px-2 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {r.totalWeightKg.toFixed(2)}
                    </td>
                    <td className="py-2 px-2 text-right">
                      <div className="inline-flex items-center gap-1">
                        {r.isManualCuttingLength && (
                          <button
                            type="button"
                            onClick={() => onUpdateRow(r.id, { manualCuttingLengthM: null })}
                            className="p-1 text-amber-600 hover:text-amber-700"
                            title="Revert to formula cutting length"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteRow(r.id)}
                          className="p-1 text-zinc-400 hover:text-red-500"
                          title="Delete bar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Diameter-wise & Member-wise Summaries */}
        {bbsSummary.rows.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 space-y-2 text-xs">
              <div className="font-bold text-zinc-800 dark:text-zinc-200">
                Diameter-Wise Steel Summary (incl. {bbsSummary.wastagePercent}% wastage)
              </div>
              <div className="divide-y divide-zinc-200/50 dark:divide-zinc-800/60">
                {bbsSummary.byDiameter.map((d) => (
                  <div key={d.diameterMm} className="py-1.5 flex justify-between font-mono">
                    <span>Ø{d.diameterMm} mm ({d.barCount} bars • {d.totalLengthM} m)</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      {d.procurementWeightKg.toLocaleString()} kg ({d.tonnes} MT)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70 space-y-2 text-xs">
              <div className="font-bold text-zinc-800 dark:text-zinc-200">
                Member-Wise Summary &amp; Procurement Totals
              </div>
              <div className="divide-y divide-zinc-200/50 dark:divide-zinc-800/60">
                {bbsSummary.byMember.map((m) => (
                  <div key={m.memberName} className="py-1.5 flex justify-between">
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">{m.memberName}</span>
                    <span className="font-mono font-bold">
                      {m.procurementWeightKg.toLocaleString()} kg
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex justify-between font-bold text-indigo-700 dark:text-indigo-300 font-mono">
                <span>Total Steel: {bbsSummary.procurementSteelKg.toLocaleString()} kg ({bbsSummary.procurementSteelTonnes} MT)</span>
                <span>Wire: {bbsSummary.bindingWireKg} kg</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
