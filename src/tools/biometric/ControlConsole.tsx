import { useId } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Download,
  Eye,
  Fingerprint,
  Info,
  Play,
  Printer,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { manufacturers } from '../../data/biometricDevices';
import type { BiometricDevice, DiscoveredRDService, Manufacturer } from '../../types/biometric';
import { captureKind } from '../../utils/rdservice/rdservice';
import { EnvToggle, ModeToggle } from './controls';
import { pickServiceFor } from './liveDiagnostics';
import type { Capture } from './useCapture';
import type { Diagnostics } from './useDiagnostics';
import type { RdScanner } from './useRdScanner';

export type TabId = 'diagnostics' | 'capture' | 'specs' | 'troubleshoot';

const POPULAR_DEVICES = [
  { id: 'mantra-mfs110-l1', label: 'Mantra MFS110', badge: 'L1 HW' },
  { id: 'morpho-mso1300e3-l1', label: 'Morpho 1300 E3', badge: 'L1 HW' },
  { id: 'startek-fm220u-l1', label: 'Startek FM220U', badge: 'L1 HW' },
  { id: 'mantra-mis100v2-l1', label: 'Mantra MIS100 Iris', badge: 'Iris L1' },
  { id: 'mantra-mfs100-l0', label: 'Mantra MFS100', badge: 'L0 Legacy' },
  { id: 'secugen-hamster-pro20-l1', label: 'SecuGen Hamster 20', badge: 'L1 HW' },
];

const SELECT_CLASS =
  'w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-1 focus:ring-emerald-500';

interface Props {
  device: BiometricDevice;
  manufacturer: Manufacturer;
  devicesForManufacturer: BiometricDevice[];
  onSelectDevice: (id: string) => void;
  onSelectManufacturer: (id: string) => void;
  uidaiEnv: 'P' | 'PP';
  onEnvChange: (env: 'P' | 'PP') => void;
  mode: 'mock' | 'live';
  onModeChange: (mode: 'mock' | 'live') => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  activeTab: TabId;
  diagnostics: Diagnostics;
  capture: Capture;
  scanner: RdScanner;
  onRescan: () => void;
  onSwitchToService: (svc: DiscoveredRDService) => void;
  onResetTroubleshootFilters: () => void;
  scenarioLabel?: string;
  onOpenReport: () => void;
  autoSelectNotice: string | null;
  onDismissNotice: () => void;
  portsLabel: string;
}

export default function ControlConsole(props: Props) {
  const {
    device,
    manufacturer,
    devicesForManufacturer,
    onSelectDevice,
    onSelectManufacturer,
    uidaiEnv,
    onEnvChange,
    mode,
    onModeChange,
    soundEnabled,
    onToggleSound,
    activeTab,
    diagnostics,
    capture,
    scanner,
    onRescan,
    onSwitchToService,
    onResetTroubleshootFilters,
    scenarioLabel,
    onOpenReport,
    autoSelectNotice,
    onDismissNotice,
    portsLabel,
  } = props;
  const mfrSelectId = useId();
  const deviceSelectId = useId();

  const services = scanner.services;
  const ownService = pickServiceFor(services, device, manufacturer);
  const isIris = captureKind(device.modality) === 'iris';
  const readyOther = services.find((s) => s.status === 'READY' && s.vendorId !== manufacturer.id);

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 sm:p-4 shadow-xs space-y-3">
      {/* Quick device switcher & sound toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap flex items-center gap-1 mr-1">
            <Zap className="w-3 h-3 text-amber-500 fill-amber-500/30" aria-hidden="true" />
            Quick Device:
          </span>
          {POPULAR_DEVICES.map((dev) => {
            const isSelected = device.id === dev.id;
            return (
              <button
                key={dev.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectDevice(dev.id)}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-xs font-semibold'
                    : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200/60 dark:border-zinc-700/60'
                }`}
              >
                <span>{dev.label}</span>
                <span
                  className={`text-[9px] px-1 py-0.2 rounded font-bold ${
                    isSelected
                      ? 'bg-emerald-700 text-white'
                      : dev.badge.includes('L1')
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {dev.badge}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
              soundEnabled
                ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700'
                : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-400 border-dashed border-zinc-300 dark:border-zinc-800'
            }`}
            title={soundEnabled ? 'Sound on (click to mute)' : 'Sound off (click to enable)'}
          >
            {soundEnabled ? (
              <Volume2 className="w-3 h-3 text-emerald-500" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3 h-3 text-zinc-400" aria-hidden="true" />
            )}
            <span className="hidden md:inline">Sound: {soundEnabled ? 'ON' : 'OFF'}</span>
            <span className="sr-only md:hidden">Sound {soundEnabled ? 'on' : 'off'}</span>
          </button>
        </div>
      </div>

      {/* Selectors & primary actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 flex-1">
          <div>
            <label htmlFor={mfrSelectId} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">
              Manufacturer
            </label>
            <select id={mfrSelectId} value={manufacturer.id} onChange={(e) => onSelectManufacturer(e.target.value)} className={SELECT_CLASS}>
              {manufacturers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={deviceSelectId} className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">
              Device Model
            </label>
            <select id={deviceSelectId} value={device.id} onChange={(e) => onSelectDevice(e.target.value)} className={SELECT_CLASS}>
              {devicesForManufacturer.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.modelName} ({d.certificationLevel} • {d.modalityLabel})
                </option>
              ))}
            </select>
          </div>

          <EnvToggle env={uidaiEnv} onChange={onEnvChange} />
          <ModeToggle mode={mode} onChange={onModeChange} label="Diagnostic Mode" />
        </div>

        <div className="flex items-center gap-2 lg:border-l lg:border-zinc-200 lg:dark:border-zinc-800 lg:pl-3 shrink-0">
          {activeTab === 'diagnostics' ? (
            <>
              <button
                type="button"
                onClick={diagnostics.run}
                disabled={diagnostics.isRunning}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
                {diagnostics.isRunning ? 'Running Checks…' : mode === 'mock' ? 'Run Simulated Diagnostics' : 'Run All Diagnostics'}
              </button>
              <button
                type="button"
                onClick={diagnostics.reset}
                className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 transition-all cursor-pointer"
                title="Reset all checks"
                aria-label="Reset all checks"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </>
          ) : activeTab === 'capture' ? (
            <>
              <button
                type="button"
                onClick={capture.trigger}
                disabled={capture.isBusy}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
              >
                {isIris ? <Eye className="w-3.5 h-3.5" aria-hidden="true" /> : <Fingerprint className="w-3.5 h-3.5" aria-hidden="true" />}
                {capture.state === 'waiting_finger'
                  ? isIris
                    ? 'Align Eye…'
                    : 'Place Finger…'
                  : capture.state === 'processing'
                  ? 'Processing…'
                  : mode === 'live' && ownService?.status === 'NOTREADY'
                  ? `Plug in ${device.modelName} (NOTREADY)`
                  : mode === 'mock'
                  ? `Run Simulated Capture (${uidaiEnv})`
                  : `Trigger Capture (${uidaiEnv})`}
              </button>
              {(capture.result || capture.error) && (
                <button
                  type="button"
                  onClick={capture.reset}
                  className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 transition-all cursor-pointer"
                  title="Reset capture"
                  aria-label="Reset capture"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </>
          ) : activeTab === 'specs' ? (
            <a
              href={device.driverDownloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-all whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download {device.modelName} Drivers
            </a>
          ) : (
            <button
              type="button"
              onClick={onResetTroubleshootFilters}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold text-xs transition-all whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Status strip */}
      <div className="flex items-center justify-between gap-2 flex-wrap pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80 text-[11px] text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-zinc-800 dark:text-zinc-200">
            {manufacturer.name} {device.modelName}
          </span>
          <span aria-hidden="true">•</span>
          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            UIDAI {device.certificationLevel} (catalog)
          </span>
          <span className="px-1.5 py-0.2 rounded text-[9px] bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium">
            {device.modalityLabel}
          </span>
          <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
            {mode === 'live' && ownService ? `Found: ${ownService.protocol}://${ownService.host}:${ownService.port}` : `Ports: ${portsLabel}`}
          </span>
          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            env=&quot;{uidaiEnv}&quot;
          </span>
          {mode === 'mock' && (
            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
              SIMULATOR{scenarioLabel ? `: ${scenarioLabel}` : ''}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-medium text-[11px] transition-all cursor-pointer shadow-2xs"
            title="View, copy, download or print the diagnostic report"
          >
            <Printer className="w-3 h-3" aria-hidden="true" />
            Export Health Report
          </button>
          <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Runs in your browser • No biometric data stored</span>
          </div>
        </div>
      </div>

      {autoSelectNotice && (
        <div className="p-2 rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-[11px] text-sky-800 dark:text-sky-200 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {autoSelectNotice}
          </span>
          <button type="button" onClick={onDismissNotice} className="cursor-pointer" aria-label="Dismiss notice">
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Live hardware strip */}
      {mode === 'live' && (
        <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-zinc-50 dark:bg-zinc-800/50 p-2 rounded-lg border border-zinc-200 dark:border-zinc-700/60">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1 text-[11px]">
                <Radio className="w-3 h-3 text-emerald-500" aria-hidden="true" />
                RD Services on this computer:
              </span>
              {scanner.isScanning ? (
                <span className="text-zinc-500 dark:text-zinc-400 flex items-center gap-1 text-[11px]">
                  <Activity className="w-3 h-3 animate-spin" aria-hidden="true" />
                  Scanning ports {portsLabel} over HTTPS and HTTP…
                </span>
              ) : !scanner.hasScanned ? (
                <span className="text-zinc-500 text-[11px]">Not scanned yet</span>
              ) : services.length === 0 ? (
                <span className="text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1 text-[11px]">
                  <XCircle className="w-3 h-3" aria-hidden="true" />
                  None answered on ports {portsLabel}
                </span>
              ) : (
                <div className="flex items-center gap-1 flex-wrap">
                  {services.map((svc) => (
                    <span
                      key={`${svc.protocol}-${svc.port}`}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded font-mono text-[9px] font-bold border ${
                        svc.status === 'READY'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${svc.status === 'READY' ? 'bg-emerald-500' : 'bg-amber-500'}`} aria-hidden="true" />
                      {svc.vendorName}
                      {svc.deviceInfo?.mi ? ` ${svc.deviceInfo.mi}` : ''} ({svc.protocol.toUpperCase()}:{svc.port}) — {svc.status}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onRescan}
              disabled={scanner.isScanning}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[10px] font-medium transition-all cursor-pointer self-start sm:self-auto shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${scanner.isScanning ? 'animate-spin' : ''}`} aria-hidden="true" />
              Re-scan Ports
            </button>
          </div>

          {ownService?.status === 'NOTREADY' && (
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-lg text-xs flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-bold text-amber-900 dark:text-amber-200 text-xs">
                  {device.modelName} is not connected (status=&quot;NOTREADY&quot;)
                </span>
                <p className="text-amber-700 dark:text-amber-300 text-[11px] mt-0.5">
                  The {manufacturer.name} RD Service is running on port {ownService.port}, but it does not see a scanner. Plug the device into a USB port.
                </p>
              </div>
            </div>
          )}

          {scanner.hasScanned && !scanner.isScanning && services.length > 0 && !ownService && (
            <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 rounded-lg text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="font-bold text-rose-900 dark:text-rose-200 text-xs">
                    Vendor mismatch: {manufacturer.name} is selected, but {services[0].vendorName} is running
                  </span>
                  <p className="text-rose-700 dark:text-rose-300 text-[11px] mt-0.5">
                    Capture is blocked so the wrong scanner is never triggered. Switch to the device that is connected to test it.
                  </p>
                </div>
              </div>
              {readyOther && readyOther.vendorId !== 'unknown' && (
                <button
                  type="button"
                  onClick={() => onSwitchToService(readyOther)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-all whitespace-nowrap cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Switch to {readyOther.vendorName}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
