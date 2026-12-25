import { useId, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Layers,
  Plus,
  RefreshCw,
  Terminal,
  Trash2,
  Usb,
  X,
  XCircle,
} from 'lucide-react';
import { mockScenarios } from '../../data/biometricDevices';
import { CUSTOM_PORT_MAX, CUSTOM_PORT_MIN, RD_STANDARD_PORTS } from '../../utils/rdservice/rdservice';
import { StatusBadge } from './controls';
import type { Diagnostics } from './useDiagnostics';
import type { PortCell, RdScanner } from './useRdScanner';
import type { UsbProbe } from './useUsbProbe';

interface Props {
  diagnostics: Diagnostics;
  scanner: RdScanner;
  usb: UsbProbe;
  mode: 'mock' | 'live';
  scenarioId: string;
  onScenarioChange: (id: string) => void;
  uidaiEnv: 'P' | 'PP';
  onRescan: () => void;
  customPorts: number[];
  onAddCustomPort: (port: number) => void;
  onRemoveCustomPort: (port: number) => void;
  copy: (text: string, key: string) => void;
  copiedKey: string | null;
  portsLabel: string;
}

function cellClasses(item: PortCell) {
  switch (item.status) {
    case 'open':
      return { box: 'bg-emerald-500/10 border-emerald-500/30', dot: 'bg-emerald-500', pill: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' };
    case 'probing':
      return { box: 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-400 animate-pulse', dot: 'bg-indigo-500', pill: 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-300' };
    case 'closed':
      return { box: 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-800', dot: 'bg-zinc-400', pill: 'bg-zinc-200/60 dark:bg-zinc-800 text-zinc-500' };
    default:
      return { box: 'bg-zinc-50/50 dark:bg-zinc-800/20 border-dashed border-zinc-200 dark:border-zinc-800', dot: 'bg-zinc-300', pill: 'bg-zinc-200/40 dark:bg-zinc-800 text-zinc-400' };
  }
}

export default function DiagnosticsTab(props: Props) {
  const {
    diagnostics,
    scanner,
    usb,
    mode,
    scenarioId,
    onScenarioChange,
    uidaiEnv,
    onRescan,
    customPorts,
    onAddCustomPort,
    onRemoveCustomPort,
    copy,
    copiedKey,
    portsLabel,
  } = props;
  const scenarioSelectId = useId();
  const customPortId = useId();
  const [expandedCheckId, setExpandedCheckId] = useState<string | null>('rd_service_discovery');
  const [showWireLog, setShowWireLog] = useState(false);
  const [portInput, setPortInput] = useState('');
  const [portError, setPortError] = useState<string | null>(null);
  const { statusCounts } = diagnostics;
  const standard: number[] = [...RD_STANDARD_PORTS];

  const submitPort = () => {
    const n = Number(portInput.trim());
    if (!Number.isInteger(n) || n < CUSTOM_PORT_MIN || n > CUSTOM_PORT_MAX) {
      setPortError(`Enter a port between ${CUSTOM_PORT_MIN} and ${CUSTOM_PORT_MAX}.`);
      return;
    }
    if (standard.includes(n) || customPorts.includes(n)) {
      setPortError(`Port ${n} is already scanned.`);
      return;
    }
    onAddCustomPort(n);
    setPortInput('');
    setPortError(null);
  };

  const wireLogText = scanner.wireLog.map((e) => `[${e.time}] ${e.direction.toUpperCase()} ${e.text}`).join('\n');
  const showHttpsHint =
    mode === 'live' &&
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    scanner.hasScanned &&
    scanner.services.length === 0 &&
    !scanner.isScanning;

  return (
    <div className="space-y-4">
      {/* Status counters & scenario selector */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 sm:p-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> Pass: {statusCounts.pass}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20">
            <XCircle className="w-3 h-3" aria-hidden="true" /> Fail: {statusCounts.fail}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
            <AlertTriangle className="w-3 h-3" aria-hidden="true" /> Inconclusive: {statusCounts.inconclusive}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
            Skipped: {statusCounts.skipped}
          </span>
        </div>

        {mode === 'mock' ? (
          <div className="flex items-center gap-2">
            <label htmlFor={scenarioSelectId} className="text-xs text-zinc-500 font-medium whitespace-nowrap">
              Simulated scenario:
            </label>
            <select
              id={scenarioSelectId}
              value={scenarioId}
              onChange={(e) => onScenarioChange(e.target.value)}
              className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-2.5 py-1 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
            >
              {mockScenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.label}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <span className="text-xs text-zinc-500 font-mono">Ports: {portsLabel}</span>
        )}
      </div>

      {/* Port matrix & USB */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <div className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              <h3 className="text-xs sm:text-[13px] font-bold text-zinc-900 dark:text-zinc-100">Loopback Port Scan (127.0.0.1 / localhost)</h3>
              <span
                className={`text-[9px] font-mono px-1.5 py-0.2 rounded-full font-bold ${
                  mode === 'mock'
                    ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {mode === 'mock' ? 'SIMULATED' : 'HTTPS + HTTP'}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Probes the UIDAI RD Service ports {standard[0]}–{standard[standard.length - 1]}
              {customPorts.length > 0 ? ` plus ${customPorts.join(', ')}` : ''} for Mantra, Morpho, Startek, SecuGen and Precision services.
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={onRescan}
              disabled={scanner.isScanning}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-medium text-[11px] transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${scanner.isScanning ? 'animate-spin' : ''}`} aria-hidden="true" />
              Scan {scanner.ports.length} Ports
            </button>
            <button
              type="button"
              onClick={usb.probe}
              disabled={usb.isProbing}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-[11px] shadow-xs transition-all cursor-pointer disabled:opacity-50"
              title="Ask the browser to list connected biometric USB devices (WebUSB)"
            >
              <Usb className={`w-3 h-3 ${usb.isProbing ? 'animate-pulse' : ''}`} aria-hidden="true" />
              Check USB Connection
            </button>
          </div>
        </div>

        {/* Custom ports */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-[11px]">
          <label htmlFor={customPortId} className="text-zinc-500 font-medium whitespace-nowrap">
            Add a custom port:
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id={customPortId}
              type="number"
              inputMode="numeric"
              min={CUSTOM_PORT_MIN}
              max={CUSTOM_PORT_MAX}
              value={portInput}
              onChange={(e) => {
                setPortInput(e.target.value);
                setPortError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitPort();
              }}
              placeholder="e.g. 11106"
              aria-invalid={portError ? true : undefined}
              aria-describedby={portError ? `${customPortId}-err` : undefined}
              className="w-28 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-2 py-1 text-xs font-mono text-zinc-800 dark:text-zinc-200 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={submitPort}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Plus className="w-3 h-3" aria-hidden="true" /> Add
            </button>
          </div>
          {customPorts.map((p) => (
            <span key={p} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-zinc-700 dark:text-zinc-300">
              {p}
              <button type="button" onClick={() => onRemoveCustomPort(p)} aria-label={`Remove port ${p}`} className="cursor-pointer text-zinc-400 hover:text-rose-500">
                <Trash2 className="w-3 h-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          {portError && (
            <span id={`${customPortId}-err`} className="text-rose-600 dark:text-rose-400">
              {portError}
            </span>
          )}
        </div>

        {showHttpsHint && (
          <div className="p-3 rounded-lg border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 text-[11px] text-amber-900 dark:text-amber-200 space-y-1.5">
            <div className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>No RD Service answered. Checklist for HTTPS pages ({window.location.origin}):</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-[10.5px]">
              <li>
                <strong>Allow local network access:</strong> if Chrome or Edge asks whether this site may access devices on your local network, click <strong>Allow</strong>.
                {diagnostics.environment?.localNetworkPermission === 'denied' && ' This site is currently blocked: change it in site settings (icon left of the address bar).'}
              </li>
              <li>
                <strong>Trust the RD Service certificate:</strong> if the service uses HTTPS with a self-signed certificate, open{' '}
                <a href="https://127.0.0.1:11100" target="_blank" rel="noopener noreferrer" className="underline font-bold">
                  https://127.0.0.1:11100
                </a>{' '}
                once, choose <em>Advanced → Proceed</em>, then scan again.
              </li>
              <li>
                <strong>Brave / Safari:</strong> turn off Brave Shields for this site, or test in Chrome or Edge.
              </li>
            </ul>
          </div>
        )}

        {usb.result && (
          <div
            role="status"
            className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
              usb.result.success && usb.result.matchesSelected !== false
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                : usb.result.success
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              <Usb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="text-[11px]">
                <strong>USB:</strong> {usb.result.message}
                {usb.result.vendorId && (
                  <span className="font-mono ml-1.5 opacity-80">
                    (VID {usb.result.vendorId} • PID {usb.result.productId}
                    {usb.result.serialNumber ? ` • S/N ${usb.result.serialNumber}` : ''})
                  </span>
                )}
              </span>
            </div>
            <button type="button" onClick={usb.dismiss} className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer" aria-label="Dismiss USB result">
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {scanner.ports.map((portNum) => {
            const item = scanner.portMatrix[portNum] ?? { status: 'idle' };
            const cls = cellClasses(item);
            return (
              <div key={portNum} className={`p-2 sm:p-2.5 rounded-lg border transition-all text-center flex flex-col justify-between ${cls.box}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-[11px] font-bold text-zinc-800 dark:text-zinc-200">:{portNum}</span>
                  <span className={`inline-block w-1.5 h-1.5 rounded-full ${cls.dot}`} aria-hidden="true" />
                </div>
                <div className="my-0.5">
                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${cls.pill}`}>{item.deviceStatus || item.status}</span>
                </div>
                <div className="text-[9px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5" title={item.serviceName}>
                  {item.serviceName || (item.status === 'open' ? 'Service answering' : item.status === 'closed' ? 'No RD Service' : 'Not scanned')}
                </div>
                {item.latencyMs !== undefined && item.latencyMs > 0 && (
                  <div className="text-[9px] font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 font-semibold">
                    {item.protocol?.toUpperCase()}: {item.latencyMs}ms
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Wire log */}
        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowWireLog((v) => !v)}
            aria-expanded={showWireLog}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
            {showWireLog ? 'Hide request log' : `Show request log (${scanner.wireLog.length})`}
          </button>
          <span className="text-[10px] text-zinc-400 font-mono">Every request this page sent to your computer</span>
        </div>

        {showWireLog && (
          <div className="space-y-1.5 pt-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono text-zinc-400">{mode === 'mock' ? 'The simulator sends no requests.' : 'Live requests, newest last'}</span>
              {scanner.wireLog.length > 0 && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => copy(wireLogText, 'wire-log')}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    {copiedKey === 'wire-log' ? (
                      <>
                        <CheckCheck className="w-3 h-3 text-emerald-500" aria-hidden="true" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" aria-hidden="true" /> Copy log
                      </>
                    )}
                  </button>
                  <button type="button" onClick={scanner.clearWireLog} className="text-[11px] font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer">
                    Clear
                  </button>
                </div>
              )}
            </div>
            <div className="p-3 rounded-xl bg-zinc-950 font-mono text-[10px] text-zinc-300 border border-zinc-800 overflow-auto space-y-0.5 leading-relaxed max-h-56">
              {scanner.wireLog.length === 0 ? (
                <div className="text-zinc-500">No requests yet. Switch to Live USB and scan.</div>
              ) : (
                scanner.wireLog.map((e) => (
                  <div key={e.id} className="whitespace-pre-wrap break-all">
                    <span className="text-zinc-500">[{e.time}] </span>
                    <span className={e.direction === 'out' ? 'text-indigo-400' : e.direction === 'in' ? 'text-emerald-400' : 'text-rose-400'}>
                      {e.direction === 'out' ? '[OUT]' : e.direction === 'in' ? '[IN] ' : '[ERR]'}
                    </span>{' '}
                    {e.text}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {diagnostics.isRunning && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 flex items-center gap-2.5">
          <Activity className="w-4 h-4 text-emerald-500 animate-spin" aria-hidden="true" />
          <div>
            <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 block">
              {mode === 'mock' ? 'Running simulated diagnostics…' : 'Running diagnostics against this computer…'}
            </span>
            <span className="text-[10px] text-zinc-500">
              Probing RD Service ports, reading device information and checking the device certificate (env=&quot;{uidaiEnv}&quot;)
            </span>
          </div>
        </div>
      )}

      {/* Checks */}
      <div className="space-y-2.5">
        {diagnostics.checks.map((check, index) => {
          const isExpanded = expandedCheckId === check.id;
          const panelId = `check-panel-${check.id}`;
          return (
            <div
              key={check.id}
              className={`bg-white dark:bg-zinc-900 border rounded-xl transition-all ${
                check.status === 'pass'
                  ? 'border-emerald-200 dark:border-emerald-900/40'
                  : check.status === 'fail'
                  ? 'border-rose-200 dark:border-rose-900/40'
                  : check.status === 'inconclusive'
                  ? 'border-amber-200 dark:border-amber-900/40'
                  : 'border-zinc-200 dark:border-zinc-800'
              }`}
            >
              <button
                type="button"
                onClick={() => setExpandedCheckId(isExpanded ? null : check.id)}
                aria-expanded={isExpanded}
                aria-controls={panelId}
                className="w-full text-left p-3 sm:p-3.5 flex items-center justify-between gap-3 cursor-pointer select-none"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 flex items-center justify-center font-bold text-[11px] shrink-0">
                    {index + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-xs sm:text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">{check.title}</h3>
                      {check.durationMs !== undefined && <span className="text-[10px] text-zinc-400 font-mono">({check.durationMs}ms)</span>}
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{check.message || check.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <StatusBadge status={check.status} />
                  <div className="text-zinc-400" aria-hidden="true">
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </div>
                </div>
              </button>

              {isExpanded && (
                <div id={panelId} className="px-3.5 pb-3.5 pt-1.5 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
                  {check.technicalDetails && (
                    <div className="text-xs text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800/50 p-2.5 rounded-lg border border-zinc-200/60 dark:border-zinc-800 break-words">
                      <strong>Details:</strong> {check.technicalDetails}
                    </div>
                  )}
                  {check.recommendation && (
                    <div className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 p-2.5 rounded-lg border border-amber-200 dark:border-amber-800 flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" aria-hidden="true" />
                      <div>
                        <strong>Recommended action:</strong> {check.recommendation}
                      </div>
                    </div>
                  )}
                  {check.rawPayload && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                          {mode === 'mock' ? 'Simulated RD Service XML' : 'RD Service response XML'}
                        </span>
                        <button
                          type="button"
                          onClick={() => copy(check.rawPayload || '', `xml-${check.id}`)}
                          className="inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                        >
                          {copiedKey === `xml-${check.id}` ? (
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
                      <pre className="text-[10px] font-mono bg-zinc-950 text-emerald-400 p-2.5 rounded-lg overflow-x-auto border border-zinc-800 leading-relaxed max-h-60">
                        {check.rawPayload}
                      </pre>
                    </div>
                  )}
                  {check.logs && check.logs.length > 0 && (
                    <div>
                      <span className="block text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-1">Log</span>
                      <div className="text-[10px] font-mono bg-zinc-900 text-zinc-300 p-2.5 rounded-lg space-y-0.5 border border-zinc-800">
                        {check.logs.map((log, i) => (
                          <div key={i} className="flex items-start gap-1.5 break-all">
                            <span className="text-zinc-500 select-none" aria-hidden="true">
                              &gt;
                            </span>
                            <span>{log}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
