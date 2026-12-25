import { useState } from 'react';
import { Copy, Check, Info, Users, DoorOpen, ArrowDown } from 'lucide-react';
import { SQFT_PER_SQM } from '../utils/civilMath';
import {
  type EgressCode,
  EGRESS_CODE_LABELS,
  LOAD_FACTORS_BY_CODE,
  calculateOccupantLoad,
  ibcEgressWidths,
  ibcMinimumExits,
  nbcEgressWidthsMm,
} from '../utils/egress';

type UnitType = 'sqft' | 'sqm';

export default function OccupancyLoadCalculator() {
  const [unit, setUnit] = useState<UnitType>('sqft');
  const [area, setArea] = useState<number>(3000);
  const [code, setCode] = useState<EgressCode>('IBC2021');
  const [presetKey, setPresetKey] = useState<string>('ibc_business');
  const [sprinklered, setSprinklered] = useState<boolean>(true);
  const [copied, setCopied] = useState(false);

  const factors = LOAD_FACTORS_BY_CODE[code];
  const preset = factors.find((f) => f.id === presetKey) ?? factors[0];

  const changeCode = (next: EgressCode) => {
    setCode(next);
    setPresetKey(LOAD_FACTORS_BY_CODE[next][0].id);
  };

  const calculate = () => {
    // Shared tables (src/utils/egress.ts): IBC 2021 Table 1004.5 / NBC 2016 Part 4 Table 3
    const safeArea = Number.isFinite(area) && area > 0 ? area : 0;
    const areaSqm = unit === 'sqm' ? safeArea : safeArea / SQFT_PER_SQM;

    // Occupant load always rounds UP to a whole person
    const occupants = calculateOccupantLoad(areaSqm, preset);

    const exits = ibcMinimumExits(occupants);
    const ibc = ibcEgressWidths(occupants, sprinklered);
    const nbc = preset.nbcGroup ? nbcEgressWidthsMm(occupants, preset.nbcGroup) : null;

    // Density in the selected display unit
    const densityRatio = occupants > 0 ? safeArea / occupants : 0;

    return {
      occupants,
      minExits: exits.exits,
      exitNote: exits.note,
      stairWidth: Number(ibc.stairWidthIn.toFixed(1)),
      levelWidth: Number(Math.max(ibc.minCorridorIn, ibc.otherWidthIn).toFixed(1)),
      ibc,
      nbc,
      loadType: preset.basis ?? 'gross',
      densityRatio,
      densityRatioSqft: unit === 'sqm' ? densityRatio * SQFT_PER_SQM : densityRatio,
    };
  };

  const results = calculate();

  // Determine density crowding levels
  const getDensityStatus = (ratio: number) => {
    if (ratio < 8) return { label: 'Extreme Crowding (Concentrated assembly loads)', color: 'text-rose-500 bg-rose-500/10 border-rose-500/30' };
    if (ratio < 25) return { label: 'Moderate Density (Classrooms / Dining)', color: 'text-amber-500 bg-amber-500/10 border-amber-500/30' };
    return { label: 'Low Density (Spacious Office / Residential)', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30' };
  };

  const densityStatus = getDensityStatus(results.densityRatioSqft);

  // Maximum occupant avatar rendering limit (to avoid viewport crashing)
  const dotCount = Math.min(80, results.occupants);

  const copyReport = () => {
    const text = `Occupant Load & Fire Safety Audit
----------------------------------------
Floor Area: ${area} ${unit === 'sqft' ? 'Sq. Ft' : 'm²'}
Code: ${EGRESS_CODE_LABELS[code]}
Occupancy Classification: ${preset.label} (${preset.factor} ${preset.factorUnit === 'sqft' ? 'sq ft' : 'm²'}/person, ${preset.ref})
Load Factor Type: ${results.loadType.toUpperCase()}
Sprinklered + Voice Alarm: ${sprinklered ? 'Yes' : 'No'}

Design Occupant Load (rounded up): ${results.occupants} Persons
Crowd Density Status: ${densityStatus.label}
Minimum Exits (IBC 2021 §1006.3.2): ${results.minExits}
IBC Egress Width (Stairs, ${results.ibc.stairFactorIn} in/occ, min ${results.ibc.minStairIn} in): ${results.stairWidth} inches
IBC Egress Width (Other components, ${results.ibc.otherFactorIn} in/occ, corridor min ${results.ibc.minCorridorIn} in): ${results.levelWidth} inches${results.nbc ? `
NBC 2016 Table 4 widths: stairs ${results.nbc.stairsMm} mm, ramps ${results.nbc.rampsMm} mm, doors ${results.nbc.doorsMm} mm` : ''}

Indicative only — verify with the local fire authority.`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
      {/* Configuration Column */}
      <div className="lg:col-span-7 space-y-6">
        {/* Specifications */}
        <div className="saas-card p-6 space-y-4">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-500" />
            <span>Room Specifications</span>
          </h3>

          <div className="flex gap-2 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg max-w-[200px]">
            {(['sqft', 'sqm'] as const).map((u) => (
              <button
                key={u}
                onClick={() => {
                  if (u === unit) return;
                  setArea(Number((u === 'sqm' ? area / SQFT_PER_SQM : area * SQFT_PER_SQM).toFixed(1)));
                  setUnit(u);
                }}
                className={`flex-1 py-1 rounded-md text-xs font-bold transition ${
                  unit === u
                    ? 'bg-white dark:bg-zinc-700 text-indigo-650 dark:text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-650'
                }`}
              >
                {u === 'sqft' ? 'Sq. Feet' : 'Sq. Meters'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-450 dark:text-zinc-500 mb-1.5">
                Total Floor Area
              </label>
              <input
                type="number"
                value={area}
                onChange={(e) => setArea(parseFloat(e.target.value) || 0)}
                className="saas-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-455 dark:text-zinc-500 mb-1.5">
                Building Code
              </label>
              <select
                value={code}
                onChange={(e) => changeCode(e.target.value as EgressCode)}
                className="saas-input mb-3"
              >
                {(Object.keys(EGRESS_CODE_LABELS) as EgressCode[]).map((c) => (
                  <option key={c} value={c}>
                    {EGRESS_CODE_LABELS[c]}
                  </option>
                ))}
              </select>
              <label className="block text-xs font-semibold text-zinc-455 dark:text-zinc-500 mb-1.5">
                Occupancy Category ({preset.ref})
              </label>
              <select
                value={preset.id}
                onChange={(e) => setPresetKey(e.target.value)}
                className="saas-input"
              >
                {factors.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label} — {f.factor} {f.factorUnit === 'sqft' ? 'sq ft' : 'm²'}{f.basis ? ` ${f.basis}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <input
              type="checkbox"
              checked={sprinklered}
              id="sprinkler"
              onChange={(e) => setSprinklered(e.target.checked)}
              className="rounded border-zinc-300 text-indigo-650 focus:ring-indigo-500"
            />
            <label htmlFor="sprinkler" className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Fully sprinklered AND emergency voice/alarm system (IBC 2021 §1005.3.1/§1005.3.2 exception — not Group H or I-2)
            </label>
          </div>
        </div>

        {/* Live CSS Interactive Layout Simulator */}
        <div className="saas-card p-6 space-y-4">
          <h3 className="font-bold text-sm">Visual Spatial Egress Simulator</h3>
          <p className="text-xs text-zinc-400">
            Top-down architectural blueprint showing building walls, exit door swing clearance, and occupant density grids.
          </p>

          <div className="relative w-full aspect-[16/9] bg-zinc-950 border-4 border-zinc-800 rounded-2xl p-6 shadow-inner flex items-center justify-center overflow-hidden">
            {/* Grid Pattern Background */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-20 pointer-events-none" />

            {/* ADA 60-inch Wheelchair Turning Space dashed circle */}
            <div className="absolute w-36 h-36 border-2 border-dashed border-indigo-500/30 rounded-full flex items-center justify-center pointer-events-none">
              <span className="text-[8px] font-black text-indigo-500/50 uppercase tracking-widest text-center">
                ADA 60"<br />Turning Circle
              </span>
            </div>

            {/* Visual Egress Door Swing Arc (Bottom Door) */}
            <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-12 h-12 pointer-events-none">
              <svg className="w-12 h-12 text-emerald-500" viewBox="0 0 100 100">
                {/* Swing path arc */}
                <path d="M 50 100 A 50 50 0 0 0 100 50" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="6 6" />
                {/* Door leaf */}
                <line x1="50" y1="100" x2="50" y2="50" stroke="currentColor" strokeWidth="6" />
              </svg>
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-emerald-500/10 text-emerald-500 text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded flex items-center gap-0.5 border border-emerald-500/20">
                <span>EGRESS EXIT</span>
                <ArrowDown className="w-2.5 h-2.5" />
              </div>
            </div>

            {/* Occupants grid distribution */}
            <div className="w-full h-full max-h-[80%] max-w-[90%] grid grid-cols-6 sm:grid-cols-10 gap-2 overflow-y-auto p-4 relative z-10 justify-items-center items-center">
              {Array.from({ length: dotCount }).map((_, i) => (
                <div
                  key={i}
                  className="w-5 h-5 rounded-full bg-indigo-500/20 border border-indigo-500 flex items-center justify-center text-indigo-400 shadow-sm transition hover:scale-125"
                  title="Occupant Person"
                >
                  <span className="text-[8px] font-black font-mono">P</span>
                </div>
              ))}
              {results.occupants > dotCount && (
                <div className="col-span-full text-center text-[9px] font-black text-indigo-500 bg-indigo-500/10 px-3 py-1 rounded-full mt-2">
                  + {results.occupants - dotCount} occupants not shown in simulator
                </div>
              )}
            </div>
          </div>

          {/* Legend and Density Status */}
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
            {/* Legend */}
            <div className="flex flex-wrap gap-3 text-[9px] font-bold uppercase tracking-wider text-zinc-450 dark:text-zinc-500">
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-indigo-500/20 border border-indigo-500 flex items-center justify-center text-indigo-400 text-[6px]">P</span>
                <span>Occupant (1 Person)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 border border-dashed border-indigo-500/40 rounded-full" />
                <span>ADA Turning Circle</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-emerald-500" />
                <span>Egress Exit Swing</span>
              </div>
            </div>

            {/* Density status badge */}
            <div className={`border rounded-xl px-4 py-2 text-xs font-semibold shrink-0 text-center ${densityStatus.color}`}>
              <span className="font-bold">{densityStatus.label}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Results Column */}
      <div className="lg:col-span-5 space-y-6">
        <div className="saas-card p-6 flex flex-col justify-between h-full space-y-6">
          <div>
            <div className="flex justify-between items-center mb-4">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                Safety Load Audit
              </span>
              <button
                onClick={copyReport}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition shadow-sm"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <span className="text-xs text-zinc-400">Max Permissible Occupancy</span>
                <div className="text-3xl font-black mt-1 font-mono text-zinc-950 dark:text-white">
                  {results.occupants} Persons
                </div>
              </div>

              <div className="border-t border-zinc-100 dark:border-zinc-800 pt-4 space-y-3 text-xs">
                <div className="flex justify-between items-center p-2 bg-zinc-50 dark:bg-zinc-800/40 rounded-lg">
                  <span className="font-semibold text-zinc-550 flex items-center gap-1.5">
                    <DoorOpen className="w-4 h-4 text-indigo-500" />
                    <span>Minimum Required Exits</span>
                  </span>
                  <span className="font-bold font-mono text-indigo-650 dark:text-indigo-400">
                    {results.minExits} Doors
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 bg-zinc-50 dark:bg-zinc-800/40 rounded-lg">
                  <span className="font-semibold text-zinc-550">IBC Exit Width (Stairs)</span>
                  <span className="font-bold font-mono text-zinc-950 dark:text-white">
                    {results.stairWidth} inches
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 bg-zinc-50 dark:bg-zinc-800/40 rounded-lg">
                  <span className="font-semibold text-zinc-550">IBC Width (Doors/Corridors)</span>
                  <span className="font-bold font-mono text-zinc-950 dark:text-white">
                    {results.levelWidth} inches
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 bg-zinc-50 dark:bg-zinc-800/40 rounded-lg">
                  <span className="font-semibold text-zinc-550">Average Spatial Area Share</span>
                  <span className="font-bold font-mono text-zinc-950 dark:text-white">
                    {results.densityRatio.toFixed(1)} {unit}/person
                  </span>
                </div>
                {results.nbc && (
                  <div className="flex justify-between items-center p-2 bg-zinc-50 dark:bg-zinc-800/40 rounded-lg">
                    <span className="font-semibold text-zinc-550">NBC 2016 Table 4 (stairs / ramps / doors)</span>
                    <span className="font-bold font-mono text-zinc-950 dark:text-white">
                      {results.nbc.stairsMm} / {results.nbc.rampsMm} / {results.nbc.doorsMm} mm
                    </span>
                  </div>
                )}
                <p className="text-[10px] text-zinc-400">{results.exitNote} Door leaves: min {results.ibc.minDoorClearIn} in clear (IBC §1010.1.1).</p>
              </div>

              <div className="border-t border-zinc-100 dark:border-zinc-800 pt-4 text-[11px] text-zinc-400 leading-relaxed flex gap-2">
                <Info className="w-5 h-5 text-indigo-500 shrink-0" />
                <p>
                  Occupant load = area ÷ load factor, rounded up. Exit counts and capacity widths use IBC 2021 Chapter 10; NBC 2016 widths use Part 4 Table 4 (500 mm unit exit width). Minimum stair/corridor widths under NBC vary by occupancy (Part 4 cl. 4.4.2.4). Indicative only — verify with the local fire authority.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}