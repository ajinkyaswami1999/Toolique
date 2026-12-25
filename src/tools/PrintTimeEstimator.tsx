import { useState, useMemo } from 'react';
import { Settings, Copy, Check, Info } from 'lucide-react';
import { estimatePrintTime } from '../utils/threeDCalc';

const fmtDuration = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return m === 60 ? `${h + 1}h 0m` : `${h}h ${m}m`;
};

export default function PrintTimeEstimator() {
  // Input States
  const [weightGrams, setWeightGrams] = useState<number>(50);
  const [density, setDensity] = useState<number>(1.24); // PLA g/cm³
  const [totalHeight, setTotalHeight] = useState<number>(100);
  const [layerHeight, setLayerHeight] = useState<number>(0.2);
  const [lineWidth, setLineWidth] = useState<number>(0.45);
  const [avgSpeed, setAvgSpeed] = useState<number>(60);
  const [travelOverhead, setTravelOverhead] = useState<number>(25);
  const [layerChangeSec, setLayerChangeSec] = useState<number>(2);
  const [startupMin, setStartupMin] = useState<number>(5);
  const [copied, setCopied] = useState<boolean>(false);

  const extrudedVolumeCm3 = density > 0 ? weightGrams / density : 0;
  const est = useMemo(
    () =>
      estimatePrintTime({
        extrudedVolumeCm3,
        layerHeightMm: layerHeight,
        lineWidthMm: lineWidth,
        printSpeedMmS: avgSpeed,
        modelHeightMm: totalHeight,
        travelOverheadPct: travelOverhead,
        layerChangeSec,
        startupMin
      }),
    [extrudedVolumeCm3, layerHeight, lineWidth, avgSpeed, totalHeight, travelOverhead, layerChangeSec, startupMin]
  );

  const results: Record<string, string> = est.valid
    ? {
        'Extruded Volume': `${extrudedVolumeCm3.toFixed(2)} cm³`,
        'Volumetric Flow': `${est.volumetricFlowMm3S.toFixed(1)} mm³/s`,
        'Total Layers': `${est.layers} layers`,
        'Pure Extrusion Time': fmtDuration(est.extrusionSeconds),
        'Travel, Layer-Change & Start-up': fmtDuration(est.overheadSeconds),
        'Estimated Time': fmtDuration(est.totalSeconds)
      }
    : { Error: 'Enter positive weight, density, layer height, line width and speed.' };

  const handleCopy = () => {
    const text = Object.entries(results).map(([k, v]) => `${k}: ${v}`).join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const numField = (label: string, value: number, set: (v: number) => void) => (
    <div className="space-y-1.5">
      <label className="text-xs font-bold text-zinc-550 dark:text-zinc-400">{label}</label>
      <input
        type="number"
        min={0}
        step="any"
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
            <div className="grid grid-cols-2 gap-3">
              {numField('Part Weight incl. supports (g)', weightGrams, setWeightGrams)}
              {numField('Filament Density (g/cm³)', density, setDensity)}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {numField('Model Height (mm)', totalHeight, setTotalHeight)}
              {numField('Layer Height (mm)', layerHeight, setLayerHeight)}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {numField('Line Width (mm)', lineWidth, setLineWidth)}
              {numField('Average Print Speed (mm/s)', avgSpeed, setAvgSpeed)}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {numField('Travel Overhead (%)', travelOverhead, setTravelOverhead)}
              {numField('Per-Layer Change (s)', layerChangeSec, setLayerChangeSec)}
              {numField('Start-up (min)', startupMin, setStartupMin)}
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
              Time = extruded volume ÷ (layer height × line width × speed), plus a travel/acceleration overhead %, a fixed
              time per layer change and start-up time. It assumes the average speed is actually reached and the flow stays
              within your hotend's limit; your slicer's preview is more accurate for a specific G-code file.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
