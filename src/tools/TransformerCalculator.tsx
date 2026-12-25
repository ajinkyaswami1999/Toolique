import { useState, useMemo } from 'react';
import { RefreshCw, Copy, Check } from 'lucide-react';

type Connection = 'star' | 'delta';

const SQRT3 = Math.sqrt(3);

/**
 * Winding (phase) quantities from line quantities.
 * Star (Y):   V_L = √3 · V_ph,  I_L = I_ph
 * Delta (Δ):  V_L = V_ph,       I_L = √3 · I_ph
 */
function phaseQuantities(conn: Connection, lineV: number, lineI: number) {
  return conn === 'star'
    ? { vPh: lineV / SQRT3, iPh: lineI }
    : { vPh: lineV, iPh: lineI / SQRT3 };
}

const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export default function TransformerCalculator() {
  const [kva, setKva] = useState<number>(10); // 10 kVA default
  const [phase, setPhase] = useState<'1phase' | '3phase'>('1phase');
  const [vPrimary, setVPrimary] = useState<number>(440); // 440V Primary default (line voltage for 3-phase)
  const [vSecondary, setVSecondary] = useState<number>(220); // 220V Secondary default (line voltage for 3-phase)
  const [primaryConn, setPrimaryConn] = useState<Connection>('delta');
  const [secondaryConn, setSecondaryConn] = useState<Connection>('star');
  const [turnsPerVolt, setTurnsPerVolt] = useState<number>(4); // default 4 turns/volt
  const [copied, setCopied] = useState<boolean>(false);

  const result = useMemo(() => {
    const va = kva * 1000;
    if (phase === '1phase') {
      const ip = safe(va / vPrimary);
      const is = safe(va / vSecondary);
      return {
        iPrimary: ip,
        iSecondary: is,
        vPhPrimary: vPrimary,
        vPhSecondary: vSecondary,
        iPhPrimary: ip,
        iPhSecondary: is,
      };
    }
    // Three-phase: S = √3 · V_L · I_L  →  I_L = S / (√3 · V_L), independent of star/delta.
    const ip = safe(va / (SQRT3 * vPrimary));
    const is = safe(va / (SQRT3 * vSecondary));
    const p = phaseQuantities(primaryConn, vPrimary, ip);
    const s = phaseQuantities(secondaryConn, vSecondary, is);
    return {
      iPrimary: ip,
      iSecondary: is,
      vPhPrimary: p.vPh,
      vPhSecondary: s.vPh,
      iPhPrimary: p.iPh,
      iPhSecondary: s.iPh,
    };
  }, [kva, phase, vPrimary, vSecondary, primaryConn, secondaryConn]);

  const { iPrimary, iSecondary, vPhPrimary, vPhSecondary, iPhPrimary, iPhSecondary } = result;
  // Turns follow the voltage across each winding (phase voltage), not the line voltage.
  const turnsRatio = safe(vPhPrimary / vPhSecondary);
  const nPrimary = Math.round(safe(vPhPrimary * turnsPerVolt));
  const nSecondary = Math.round(safe(vPhSecondary * turnsPerVolt));
  const connLabel = (c: Connection) => (c === 'star' ? 'Star (Y)' : 'Delta (Δ)');

  const handleCopy = () => {
    const summary = `Transformer Sizing & Winding Report
--------------------------------------
Rating: ${kva} kVA
System Phase: ${phase === '1phase' ? 'Single Phase' : `Three Phase (${connLabel(primaryConn)} / ${connLabel(secondaryConn)})`}
Primary ${phase === '3phase' ? 'Line ' : ''}Voltage: ${vPrimary} V
Secondary ${phase === '3phase' ? 'Line ' : ''}Voltage: ${vSecondary} V
Turns per Volt Constant: ${turnsPerVolt}
--------------------------------------
Primary Full-Load ${phase === '3phase' ? 'Line ' : ''}Current: ${iPrimary.toFixed(2)} A
Secondary Full-Load ${phase === '3phase' ? 'Line ' : ''}Current: ${iSecondary.toFixed(2)} A${phase === '3phase' ? `
Primary Winding (Phase) Voltage / Current: ${vPhPrimary.toFixed(1)} V / ${iPhPrimary.toFixed(2)} A
Secondary Winding (Phase) Voltage / Current: ${vPhSecondary.toFixed(1)} V / ${iPhSecondary.toFixed(2)} A` : ''}
Turns Ratio (Np/Ns): ${turnsRatio.toFixed(3)}
Primary Winding Turns (Np): ${nPrimary} turns
Secondary Winding Turns (Ns): ${nSecondary} turns
--------------------------------------
Indicative design values only. Turns/volt depends on core area and flux density;
verify with the transformer manufacturer / IS 2026 before construction.`;

    navigator.clipboard.writeText(summary).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleReset = () => {
    setKva(10);
    setPhase('1phase');
    setVPrimary(440);
    setVSecondary(220);
    setTurnsPerVolt(4);
    setPrimaryConn('delta');
    setSecondaryConn('star');
  };

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
      {/* Inputs (Left) */}
      <div className="lg:col-span-7 space-y-6">
        <div className="saas-card p-6 space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-zinc-150 dark:border-zinc-800">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">Transformer Parameters</h3>
            <button
              onClick={handleReset}
              className="text-zinc-400 hover:text-zinc-650 dark:hover:text-zinc-300 transition cursor-pointer"
              title="Reset Parameters"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-500 mb-1.5">TRANSFORMER RATING (kVA)</label>
              <input
                type="number"
                value={kva}
                onChange={(e) => setKva(Math.max(0.1, Number(e.target.value)))}
                className="saas-input w-full"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-500 mb-1.5">WINDING CONFIGURATION</label>
              <select
                value={phase}
                onChange={(e) => {
                  const val = e.target.value as '1phase' | '3phase';
                  setPhase(val);
                  if (val === '3phase') {
                    setVPrimary(11000);
                    setVSecondary(415);
                  } else {
                    setVPrimary(440);
                    setVSecondary(220);
                  }
                }}
                className="saas-select w-full"
              >
                <option value="1phase">Single-Phase (1-Ph)</option>
                <option value="3phase">Three-Phase (3-Ph)</option>
              </select>
            </div>
          </div>

          {phase === '3phase' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-1.5">PRIMARY CONNECTION</label>
                <select
                  value={primaryConn}
                  onChange={(e) => setPrimaryConn(e.target.value as Connection)}
                  className="saas-select w-full"
                >
                  <option value="delta">Delta (Δ)</option>
                  <option value="star">Star / Wye (Y)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-1.5">SECONDARY CONNECTION</label>
                <select
                  value={secondaryConn}
                  onChange={(e) => setSecondaryConn(e.target.value as Connection)}
                  className="saas-select w-full"
                >
                  <option value="star">Star / Wye (Y)</option>
                  <option value="delta">Delta (Δ)</option>
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-500 mb-1.5">PRIMARY {phase === '3phase' ? 'LINE ' : ''}VOLTAGE (V_PRIMARY)</label>
              <input
                type="number"
                value={vPrimary}
                onChange={(e) => setVPrimary(Math.max(1, Number(e.target.value)))}
                className="saas-input w-full"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-500 mb-1.5">SECONDARY {phase === '3phase' ? 'LINE ' : ''}VOLTAGE (V_SECONDARY)</label>
              <input
                type="number"
                value={vSecondary}
                onChange={(e) => setVSecondary(Math.max(1, Number(e.target.value)))}
                className="saas-input w-full"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-500 mb-1.5">TURNS PER VOLT CONSTANT (Te)</label>
            <input
              type="number"
              step="0.1"
              value={turnsPerVolt}
              onChange={(e) => setTurnsPerVolt(Math.max(0.1, Number(e.target.value)))}
              className="saas-input w-full"
              title="Specific constant used to calculate core coil rotations based on iron cross-sectional area"
            />
          </div>
        </div>
      </div>

      {/* Outputs (Right) */}
      <div className="lg:col-span-5 space-y-6">
        <div className="saas-card p-6 space-y-5">
          <div className="flex justify-between items-center border-b border-zinc-150 dark:border-zinc-800 pb-2">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">Calculated Specifications</h3>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1 text-xs font-bold text-indigo-500 hover:text-indigo-650 transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Report</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
              <span className="block text-[10px] font-bold text-zinc-400">PRIMARY {phase === '3phase' ? 'LINE ' : ''}CURRENT (Ip)</span>
              <span className="text-lg font-black text-zinc-850 dark:text-zinc-100">
                {iPrimary.toFixed(2)} A
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
              <span className="block text-[10px] font-bold text-zinc-400">SECONDARY {phase === '3phase' ? 'LINE ' : ''}CURRENT (Is)</span>
              <span className="text-lg font-black text-zinc-850 dark:text-zinc-100">
                {iSecondary.toFixed(2)} A
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
              <span className="block text-[10px] font-bold text-zinc-400">PRIMARY COIL WINDING</span>
              <span className="text-lg font-black text-zinc-850 dark:text-zinc-100 font-mono">
                {nPrimary} <span className="text-xs font-sans">Turns</span>
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
              <span className="block text-[10px] font-bold text-zinc-400">SECONDARY COIL WINDING</span>
              <span className="text-lg font-black text-zinc-850 dark:text-zinc-100 font-mono">
                {nSecondary} <span className="text-xs font-sans">Turns</span>
              </span>
            </div>
          </div>

          <div className="space-y-2.5 text-xs border-t border-zinc-100 dark:border-zinc-850 pt-4">
            <div className="flex justify-between text-zinc-650 dark:text-zinc-400">
              <span>Turns Ratio (Np / Ns):</span>
              <span className="font-bold text-zinc-800 dark:text-zinc-200">
                {turnsRatio.toFixed(3)}
              </span>
            </div>
            {phase === '3phase' && (
              <>
                <div className="flex justify-between text-zinc-650 dark:text-zinc-400">
                  <span>Primary Winding V / I ({connLabel(primaryConn)}):</span>
                  <span className="font-bold text-zinc-800 dark:text-zinc-200">
                    {vPhPrimary.toFixed(1)} V / {iPhPrimary.toFixed(2)} A
                  </span>
                </div>
                <div className="flex justify-between text-zinc-650 dark:text-zinc-400">
                  <span>Secondary Winding V / I ({connLabel(secondaryConn)}):</span>
                  <span className="font-bold text-zinc-800 dark:text-zinc-200">
                    {vPhSecondary.toFixed(1)} V / {iPhSecondary.toFixed(2)} A
                  </span>
                </div>
              </>
            )}
            <div className="flex justify-between text-zinc-650 dark:text-zinc-400">
              <span>Transformer Type:</span>
              <span className="font-bold text-zinc-800 dark:text-zinc-200">
                {vPrimary > vSecondary ? 'Step-Down Transformer' : vPrimary < vSecondary ? 'Step-Up Transformer' : 'Isolation Transformer'}
              </span>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400 border-t border-zinc-100 dark:border-zinc-850 pt-3">
            Formulas: 1-phase I = kVA × 1000 / V. 3-phase I<sub>L</sub> = kVA × 1000 / (√3 × V<sub>L</sub>).
            Star: V<sub>L</sub> = √3·V<sub>ph</sub>, I<sub>L</sub> = I<sub>ph</sub>. Delta: V<sub>L</sub> = V<sub>ph</sub>, I<sub>L</sub> = √3·I<sub>ph</sub>.
            Winding turns use the phase (winding) voltage. Values are indicative; turns per volt depends on core
            area and flux density — confirm with the manufacturer / IS 2026 and a qualified engineer.
          </p>
        </div>
      </div>
    </div>
  );
}
