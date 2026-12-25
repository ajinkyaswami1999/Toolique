import { useState, useMemo } from 'react';
import { Settings, Copy, Check, Info } from 'lucide-react';
import { calculateShippingCost } from '../utils/threeDCalc';

export default function ShippingCostCalculator() {
  // Input States
  const [weightKg, setWeightKg] = useState<number>(0.5);
  const [lengthCm, setLengthCm] = useState<number>(20);
  const [widthCm, setWidthCm] = useState<number>(15);
  const [heightCm, setHeightCm] = useState<number>(10);
  const [divisor, setDivisor] = useState<number>(5000);
  const [baseRate, setBaseRate] = useState<number>(80);
  const [weightSurcharge, setWeightSurcharge] = useState<number>(50);
  const [slabKg, setSlabKg] = useState<number>(0.5);
  const [copied, setCopied] = useState<boolean>(false);

  const calc = useMemo(
    () =>
      calculateShippingCost({
        actualWeightKg: weightKg,
        lengthCm,
        widthCm,
        heightCm,
        volumetricDivisor: divisor,
        baseRate,
        baseWeightKg: 1,
        ratePerAdditionalKg: weightSurcharge,
        slabKg
      }),
    [weightKg, lengthCm, widthCm, heightCm, divisor, baseRate, weightSurcharge, slabKg]
  );

  const results: Record<string, string> = {
    'Actual Weight': `${weightKg.toFixed(2)} kg`,
    'Volumetric Weight': `${calc.volumetricWeightKg.toFixed(2)} kg (L×W×H ÷ ${divisor})`,
    'Chargeable Weight': `${calc.chargeableWeightKg.toFixed(2)} kg (${calc.billedOn === 'volumetric' ? 'volumetric' : 'actual'} weight is higher)`,
    'Billed Weight (slab-rounded)': `${calc.billedWeightKg.toFixed(2)} kg`,
    'Estimated Shipping Cost': '₹' + calc.totalCost.toFixed(2)
  };

  const handleCopy = () => {
    const text = Object.entries(results).map(([k, v]) => `${k}: ${v}`).join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const numField = (label: string, value: number, set: (v: number) => void, step = 'any') => (
    <div className="space-y-1.5">
      <label className="text-xs font-bold text-zinc-550 dark:text-zinc-400">{label}</label>
      <input
        type="number"
        min={0}
        step={step}
        value={value}
        onChange={(e) => set(Math.max(0, Number(e.target.value)))}
        className="saas-input"
      />
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Inputs */}
        <div className="md:col-span-6 p-6 saas-card space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-zinc-200/60 dark:border-zinc-800/60">
            <Settings className="w-4 h-4 text-indigo-650 dark:text-indigo-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Settings</h3>
          </div>

          {/* Form fields */}
          <div className="space-y-4">
            {numField('Package Actual Weight (kg)', weightKg, setWeightKg)}
            <div className="grid grid-cols-3 gap-2">
              {numField('Length (cm)', lengthCm, setLengthCm)}
              {numField('Width (cm)', widthCm, setWidthCm)}
              {numField('Height (cm)', heightCm, setHeightCm)}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-550 dark:text-zinc-400">Volumetric Divisor (carrier, cm³/kg)</label>
              <select
                value={divisor}
                onChange={(e) => setDivisor(Number(e.target.value))}
                className="saas-input"
              >
                <option value={5000}>5000 (most couriers / express)</option>
                <option value={4000}>4000 (some surface/air cargo)</option>
                <option value={6000}>6000 (some economy services)</option>
              </select>
            </div>
            {numField('Base Delivery Rate, first 1 kg (₹)', baseRate, setBaseRate)}
            {numField('Charge per Additional kg (₹)', weightSurcharge, setWeightSurcharge)}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-550 dark:text-zinc-400">Weight Slab Rounding</label>
              <select value={slabKg} onChange={(e) => setSlabKg(Number(e.target.value))} className="saas-input">
                <option value={0.5}>Round up to 0.5 kg</option>
                <option value={1}>Round up to 1 kg</option>
                <option value={0}>No rounding</option>
              </select>
            </div>
          </div>
        </div>

        {/* Outputs */}
        <div className="md:col-span-6 p-6 saas-card flex flex-col space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-zinc-200/60 dark:border-zinc-800/60">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Calculated Results</h3>
            <button
              onClick={handleCopy}
              className="text-xs font-bold text-indigo-650 dark:text-indigo-400 hover:underline flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex-grow space-y-4">
            {Object.entries(results).map(([key, val]) => (
              <div key={key} className="flex justify-between items-center gap-3 py-2.5 border-b border-zinc-100 dark:border-zinc-800/50">
                <span className="text-xs font-bold text-zinc-550 dark:text-zinc-400">{key}</span>
                <span className="text-sm font-extrabold text-zinc-900 dark:text-white text-right">{val}</span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200/40 dark:border-zinc-800/40 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <span className="text-[10px] text-zinc-450 dark:text-zinc-500 leading-relaxed font-semibold">
              Couriers bill the greater of actual and volumetric weight (L × W × H in cm ÷ divisor), rounded up to their weight slab.
              Check your carrier's divisor and rate card; this is an estimate. All computations run locally in your browser.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
