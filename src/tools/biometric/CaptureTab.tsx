import { useId, useState } from 'react';
import { Activity, AlertTriangle, Check, Copy, Eye, Fingerprint, RefreshCw, ShieldCheck } from 'lucide-react';
import type { BiometricDevice, Manufacturer } from '../../types/biometric';
import { captureKind } from '../../utils/rdservice/rdservice';
import { EnvToggle, ModeToggle } from './controls';
import { pickServiceFor } from './liveDiagnostics';
import { CAPTURE_SIM_PRESETS, type CaptureSimPreset } from './mockData';
import type { Capture } from './useCapture';
import type { RdScanner } from './useRdScanner';

interface Props {
  capture: Capture;
  mode: 'mock' | 'live';
  onModeChange: (mode: 'mock' | 'live') => void;
  uidaiEnv: 'P' | 'PP';
  onEnvChange: (env: 'P' | 'PP') => void;
  device: BiometricDevice;
  manufacturer: Manufacturer;
  scanner: RdScanner;
  copy: (text: string, key: string) => void;
  copiedKey: string | null;
  portsLabel: string;
}

const LABEL = 'block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1';

function qualityTone(q: number | null, target: number) {
  if (q === null) return { stroke: '#a1a1aa', text: 'text-zinc-500 dark:text-zinc-400' };
  if (q >= target) return { stroke: '#10b981', text: 'text-emerald-600 dark:text-emerald-400' };
  if (q >= 40) return { stroke: '#f59e0b', text: 'text-amber-600 dark:text-amber-400' };
  return { stroke: '#f43f5e', text: 'text-rose-600 dark:text-rose-400' };
}

export default function CaptureTab(props: Props) {
  const { capture, mode, onModeChange, uidaiEnv, onEnvChange, device, manufacturer, scanner, copy, copiedKey, portsLabel } = props;
  const presetId = useId();
  const timeoutId = useId();
  const qualityId = useId();
  const [showRawXml, setShowRawXml] = useState(false);
  const { state, result, error } = capture;
  const kind = captureKind(device.modality);
  const isIris = kind === 'iris';
  const target = pickServiceFor(scanner.services, device, manufacturer);
  const tone = qualityTone(result?.qScore ?? null, capture.minQuality);
  const q = result?.qScore ?? null;

  return (
    <div className="space-y-4">
      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-2.5 sm:p-3 flex items-center gap-2.5 dark:bg-emerald-950/20">
        <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
        </div>
        <div>
          <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Capture stays on your computer</h4>
          <p className="text-[10px] text-emerald-800/80 dark:text-emerald-300/80">
            Requests go straight from this page to the RD Service on your computer. Toolique does not receive, save or send biometric or PID data, and the encrypted
            blocks are masked before display.
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 sm:p-3.5 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <ModeToggle mode={mode} onChange={onModeChange} label="Capture Mode" size="md" />
          <EnvToggle env={uidaiEnv} onChange={onEnvChange} size="md" />

          {mode === 'mock' ? (
            <div>
              <label htmlFor={presetId} className={LABEL}>
                Simulation preset
              </label>
              <select
                id={presetId}
                value={capture.simPreset}
                onChange={(e) => {
                  capture.setSimPreset(e.target.value as CaptureSimPreset);
                  capture.reset();
                }}
                className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-2.5 py-1 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
              >
                {CAPTURE_SIM_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label htmlFor={timeoutId} className={LABEL}>
                Capture timeout
              </label>
              <div className="flex items-center gap-2">
                <input
                  id={timeoutId}
                  type="range"
                  min="5"
                  max="20"
                  step="1"
                  value={capture.timeoutSec}
                  onChange={(e) => capture.setTimeoutSec(parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-600 cursor-pointer h-1.5"
                />
                <span className="font-mono text-xs font-bold text-zinc-700 dark:text-zinc-300 w-7 text-right">{capture.timeoutSec}s</span>
              </div>
            </div>
          )}

          <div>
            <label htmlFor={qualityId} className={LABEL}>
              Minimum quality (qScore)
            </label>
            <select
              id={qualityId}
              value={capture.minQuality}
              onChange={(e) => capture.setMinQuality(parseInt(e.target.value, 10))}
              className="w-full bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-lg px-2 py-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300 focus:outline-hidden cursor-pointer"
            >
              <option value={50}>50 (permissive)</option>
              <option value={60}>60 (common default)</option>
              <option value={70}>70 (high quality)</option>
              <option value={80}>80 (strict)</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={capture.trigger}
              disabled={capture.isBusy}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs shadow-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isIris ? <Eye className="w-3.5 h-3.5" aria-hidden="true" /> : <Fingerprint className="w-3.5 h-3.5" aria-hidden="true" />}
              {state === 'dispatched'
                ? 'Finding RD Service…'
                : state === 'waiting_finger'
                ? isIris
                  ? 'Sensor active — align eye…'
                  : 'Sensor active — place finger…'
                : state === 'processing'
                ? 'Processing…'
                : mode === 'mock'
                ? `Run Simulated Capture (${uidaiEnv})`
                : target?.status === 'NOTREADY'
                ? `Plug in ${device.modelName} (NOTREADY)`
                : `Trigger Live Capture (${uidaiEnv})`}
            </button>
            {(result || error) && (
              <button
                type="button"
                onClick={capture.reset}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium hover:bg-zinc-100 transition-all cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" /> Reset
              </button>
            )}
          </div>

          {mode === 'live' && (
            <span className="text-[10px] text-zinc-400 hidden sm:inline">
              Target:{' '}
              <code className="bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-emerald-600 dark:text-emerald-400 font-bold">
                {target ? `${target.protocol}://${target.host}:${target.port}${target.capturePath}` : `ports ${portsLabel} (found at capture time)`}
              </code>
              {target ? ` (${target.status})` : ''}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Sensor illustration */}
        <div className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center text-center relative overflow-hidden shadow-xs">
          <div className="mb-3 flex items-center justify-between w-full px-1">
            <span className="text-[9px] uppercase font-bold tracking-widest text-zinc-400">
              {manufacturer.name} {device.modelName}
            </span>
            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-semibold">
              {mode === 'mock' ? 'SIMULATED' : isIris ? 'IRIS' : 'FINGERPRINT'}
            </span>
          </div>

          <div
            aria-hidden="true"
            className={`relative w-40 h-52 sm:w-44 sm:h-56 rounded-2xl border-3 transition-all duration-300 flex flex-col items-center justify-center p-3 select-none ${
              state === 'waiting_finger'
                ? isIris
                  ? 'border-cyan-500 bg-cyan-950/20 shadow-[0_0_25px_rgba(6,182,212,0.6)] animate-pulse'
                  : 'border-red-500 bg-red-950/20 shadow-[0_0_25px_rgba(239,68,68,0.6)] animate-pulse'
                : state === 'processing'
                ? 'border-amber-500 bg-amber-950/20 shadow-[0_0_20px_rgba(245,158,11,0.5)]'
                : state === 'success'
                ? 'border-emerald-500 bg-emerald-950/20 shadow-[0_0_20px_rgba(16,185,129,0.5)]'
                : state === 'error'
                ? 'border-rose-500 bg-rose-950/20 shadow-[0_0_15px_rgba(244,63,94,0.4)]'
                : 'border-zinc-300 dark:border-zinc-700 bg-zinc-100/80 dark:bg-zinc-800/60 shadow-inner'
            }`}
          >
            <div
              className={`w-28 h-36 sm:w-32 sm:h-42 rounded-xl border-2 transition-all flex flex-col items-center justify-center relative overflow-hidden ${
                state === 'waiting_finger'
                  ? isIris
                    ? 'border-cyan-400 bg-gradient-to-b from-cyan-600/40 via-sky-500/20 to-cyan-700/40'
                    : 'border-red-400 bg-gradient-to-b from-red-600/40 via-red-500/20 to-red-700/40'
                  : state === 'processing'
                  ? 'border-amber-400 bg-gradient-to-b from-amber-500/30 via-yellow-500/20 to-amber-600/30'
                  : state === 'success'
                  ? 'border-emerald-400 bg-gradient-to-b from-emerald-500/30 via-teal-500/20 to-emerald-600/30'
                  : 'border-zinc-400/50 dark:border-zinc-600 bg-zinc-200/50 dark:bg-zinc-900/50'
              }`}
            >
              <span className="absolute top-1.5 left-2 text-[8px] font-mono font-bold text-zinc-400/80 dark:text-zinc-500">┌ {device.resolutionDpi}DPI</span>
              <span className="absolute bottom-1.5 right-2 text-[8px] font-mono font-bold text-zinc-400/80 dark:text-zinc-500">{device.certificationLevel} ┘</span>
              <div className="relative z-10 flex flex-col items-center justify-center">
                {isIris ? (
                  <Eye
                    className={`w-12 h-12 transition-all duration-300 ${
                      state === 'waiting_finger'
                        ? 'text-cyan-400 animate-pulse scale-105'
                        : state === 'processing'
                        ? 'text-amber-400 animate-pulse'
                        : state === 'success'
                        ? 'text-emerald-400 scale-110'
                        : state === 'error'
                        ? 'text-rose-400'
                        : 'text-zinc-400/60 dark:text-zinc-600'
                    }`}
                  />
                ) : (
                  <Fingerprint
                    className={`w-12 h-12 transition-all duration-300 ${
                      state === 'waiting_finger'
                        ? 'text-red-400 animate-pulse scale-105'
                        : state === 'processing'
                        ? 'text-amber-400 animate-pulse'
                        : state === 'success'
                        ? 'text-emerald-400 scale-110'
                        : state === 'error'
                        ? 'text-rose-400'
                        : 'text-zinc-400/60 dark:text-zinc-600'
                    }`}
                  />
                )}
                <span className="text-[9px] font-mono uppercase tracking-wider font-bold mt-1.5 px-2 py-0.2 rounded-full text-zinc-200 bg-zinc-700/70">
                  {state === 'waiting_finger' ? (isIris ? 'ALIGN EYE' : 'PLACE FINGER') : state === 'processing' ? 'SCANNING' : state === 'success' ? 'CAPTURED' : state === 'error' ? 'FAILED' : 'STANDBY'}
                </span>
              </div>
              {state === 'processing' && (
                <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent animate-bounce top-1/2 z-20" />
              )}
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[9px] text-zinc-400 font-mono">
              <span>{device.platenSize}</span>
              <span>•</span>
              <span>{device.resolutionDpi} DPI</span>
            </div>
          </div>

          <div className="mt-3 text-xs font-medium max-w-xs text-center min-h-[30px] flex items-center justify-center">
            {state === 'dispatched' && <p className="text-zinc-500 text-[11px]">{mode === 'live' ? 'Finding the RD Service…' : 'Starting simulated capture…'}</p>}
            {state === 'waiting_finger' && (
              <p className="text-red-600 dark:text-red-400 font-semibold text-[11px]">
                {isIris ? 'Look into the scanner, 70–120 mm away.' : 'Place your finger firmly on the scanner.'}
              </p>
            )}
            {state === 'processing' && <p className="text-amber-600 dark:text-amber-400 font-semibold text-[11px]">Reading the response…</p>}
            {state === 'success' && result && (
              <p className="text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                Capture complete. Quality: {q === null ? 'not reported' : q} ({result.durationMs}ms)
              </p>
            )}
            {state === 'error' && <p className="text-rose-600 dark:text-rose-400 font-semibold text-[11px]">{error || 'Capture failed. Please retry.'}</p>}
            {state === 'idle' && <p className="text-zinc-400 text-[11px]">Ready to capture.</p>}
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sm:p-4.5 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2.5">
            <h3 className="text-xs sm:text-[13px] font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              Capture Results
            </h3>
            {result && (
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                  result.isMock ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                }`}
              >
                {result.timestamp} • {result.isMock ? 'SIMULATED' : 'Live device'}
              </span>
            )}
          </div>

          {result ? (
            <div className="space-y-3">
              {result.modelMismatch && (
                <div className="p-2.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  The capture came from &quot;{result.modelMismatch}&quot;, not the selected {device.modelName}.
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center gap-4 p-3 sm:p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-800">
                <div className="relative w-22 h-22 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center" aria-hidden="true">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" className="stroke-zinc-200 dark:stroke-zinc-700/60" strokeWidth="8" fill="transparent" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke={tone.stroke}
                      strokeWidth="8"
                      strokeDasharray={251.3}
                      strokeDashoffset={251.3 - (251.3 * Math.min(100, Math.max(0, q ?? 0))) / 100}
                      strokeLinecap="round"
                      fill="transparent"
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className={`text-xl sm:text-2xl font-black tracking-tight leading-none ${tone.text}`}>{q === null ? '—' : q}</span>
                    <span className="text-[8px] font-mono uppercase text-zinc-400 mt-0.5">qScore</span>
                  </div>
                </div>

                <div className="flex-1 space-y-1 text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start gap-2">
                    <span
                      className={`px-1.5 py-0.2 rounded-md text-[9px] font-bold uppercase tracking-wider ${
                        q === null
                          ? 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                          : q >= capture.minQuality
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                      }`}
                    >
                      {q === null ? 'Not reported' : q >= capture.minQuality ? 'Meets target' : 'Below target'}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400">Target: ≥ {capture.minQuality}</span>
                  </div>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    {result.status === 'error'
                      ? `The device returned error ${result.errorCode}. No quality score is available.`
                      : q === null
                      ? 'The device did not include a quality score (qScore) in its response, so quality cannot be judged here.'
                      : q >= capture.minQuality
                      ? 'The quality score the device reported meets your target. The scale is vendor-defined, so compare readings from the same device model.'
                      : `The reported score is below ${capture.minQuality}. Clean the sensor and retry with steady, even pressure.`}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800 rounded-lg p-2.5 text-center">
                  <span className="text-[9px] uppercase font-bold text-zinc-400 block mb-0.5">{isIris ? 'Irises captured' : 'Minutiae points'}</span>
                  <div className="text-lg sm:text-xl font-black text-zinc-900 dark:text-zinc-100">
                    {isIris ? (result.status === 'success' ? (device.modality === 'dual_iris' ? 2 : 1) : 0) : result.nmPoints ?? '—'}
                  </div>
                  <span className="text-[9px] text-zinc-500 mt-0.5 block">{isIris || result.nmPoints !== null ? 'Reported by device' : 'Not reported'}</span>
                </div>
                <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800 rounded-lg p-2.5 text-center">
                  <span className="text-[9px] uppercase font-bold text-zinc-400 block mb-0.5">Response time</span>
                  <div className="text-lg sm:text-xl font-black text-zinc-900 dark:text-zinc-100">
                    {result.durationMs}
                    <span className="text-xs font-normal text-zinc-400 ml-0.5">ms</span>
                  </div>
                  <span className="text-[9px] text-zinc-500 mt-0.5 block">Includes time to place finger</span>
                </div>
                <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800 rounded-lg p-2.5 text-center">
                  <span className="text-[9px] uppercase font-bold text-zinc-400 block mb-0.5">Certification</span>
                  <div className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-1">UIDAI {device.certificationLevel}</div>
                  <span className="text-[9px] text-zinc-500 mt-0.5 block">Per catalog, not measured</span>
                </div>
                <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800 rounded-lg p-2.5 text-center">
                  <span className="text-[9px] uppercase font-bold text-zinc-400 block mb-0.5">UIDAI env</span>
                  <div className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-1">env=&quot;{uidaiEnv}&quot;</div>
                  <span className="text-[9px] text-zinc-500 mt-0.5 block">{uidaiEnv === 'P' ? 'Production' : 'Pre-production'}</span>
                </div>
              </div>

              <dl className="bg-zinc-50 dark:bg-zinc-800/40 rounded-lg p-2.5 border border-zinc-200/60 dark:border-zinc-800 text-[11px] space-y-1.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-500">Device status:</dt>
                  <dd className="font-semibold text-zinc-900 dark:text-zinc-100 text-right">
                    Code {result.errorCode} ({result.errorInfo})
                  </dd>
                </div>
                {result.deviceInfo && (
                  <>
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-500">Reported model & RD Service:</dt>
                      <dd className="font-semibold text-zinc-900 dark:text-zinc-100 text-right">
                        {result.deviceInfo.mi ?? 'not reported'} ({result.deviceInfo.rdsId ?? 'RDS n/a'} v{result.deviceInfo.rdsVer ?? 'n/a'})
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-500">Serial number:</dt>
                      <dd className="font-mono text-zinc-700 dark:text-zinc-300 text-right">{result.deviceInfo.srno ?? 'not reported'}</dd>
                    </div>
                  </>
                )}
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-500">Privacy:</dt>
                  <dd className="text-emerald-600 dark:text-emerald-400 font-semibold text-right">Encrypted PID masked • Nothing stored</dd>
                </div>
              </dl>

              <div>
                <button
                  type="button"
                  onClick={() => setShowRawXml((v) => !v)}
                  aria-expanded={showRawXml}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {showRawXml ? 'Hide response XML (masked)' : 'Show response XML (masked)'}
                </button>
                {showRawXml && (
                  <div className="mt-1.5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-mono text-zinc-400">&lt;PidData&gt; with encrypted blocks masked</span>
                      <button
                        type="button"
                        onClick={() => copy(result.rawXml, 'capture-xml')}
                        className="inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                      >
                        {copiedKey === 'capture-xml' ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" aria-hidden="true" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" /> Copy XML
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="text-[10px] font-mono bg-zinc-950 text-emerald-400 p-2.5 rounded-lg overflow-x-auto border border-zinc-800 leading-relaxed max-h-44">
                      {result.rawXml}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="min-h-[190px] flex flex-col items-center justify-center text-center p-4 bg-zinc-50/50 dark:bg-zinc-800/20 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800">
              <div className="w-12 h-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 dark:text-zinc-600 mb-2 shadow-inner">
                {isIris ? <Eye className="w-6 h-6" aria-hidden="true" /> : <Fingerprint className="w-6 h-6" aria-hidden="true" />}
              </div>
              <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">No capture yet</p>
              <p className="text-[10px] text-zinc-400 max-w-sm mt-1 leading-relaxed">
                {mode === 'mock' ? (
                  <>
                    Run a simulated capture to see example results, or switch to <strong>Live USB</strong> to capture from your {manufacturer.name} {device.modelName}.
                  </>
                ) : (
                  <>Trigger a live capture to read quality and device details from your {manufacturer.name} {device.modelName}.</>
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
