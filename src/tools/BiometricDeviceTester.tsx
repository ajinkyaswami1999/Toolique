import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Cpu, Fingerprint, HelpCircle } from 'lucide-react';
import { biometricDevices, manufacturers, mockScenarios } from '../data/biometricDevices';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { DiscoveredRDService } from '../types/biometric';
import {
  CUSTOM_PORT_MAX,
  CUSTOM_PORT_MIN,
  RD_STANDARD_PORTS,
  captureKind,
  matchCatalogDevice,
  modelMatches,
} from '../utils/rdservice/rdservice';
import CaptureTab from './biometric/CaptureTab';
import ControlConsole, { type TabId } from './biometric/ControlConsole';
import DiagnosticsTab from './biometric/DiagnosticsTab';
import HealthReportModal from './biometric/HealthReportModal';
import { pickServiceFor } from './biometric/liveDiagnostics';
import QuickFixBar from './biometric/QuickFixBar';
import { buildReport } from './biometric/report';
import SpecsTab from './biometric/SpecsTab';
import TroubleshootTab from './biometric/TroubleshootTab';
import { useAcousticFeedback, useCopyFeedback } from './biometric/uiHooks';
import { useCapture } from './biometric/useCapture';
import { useDiagnostics } from './biometric/useDiagnostics';
import { useRdScanner } from './biometric/useRdScanner';
import { useUsbProbe } from './biometric/useUsbProbe';

const DEFAULT_DEVICE_ID = 'mantra-mfs110-l1';
const NO_PORTS: number[] = [];
const STORAGE = {
  device: 'toolique.biometric.deviceId',
  mode: 'toolique.biometric.mode',
  env: 'toolique.biometric.env',
  sound: 'toolique.biometric.sound',
  ports: 'toolique.biometric.customPorts',
};

const TABS: { id: TabId; label: string; icon: typeof Activity; badge?: string }[] = [
  { id: 'diagnostics', label: 'RD Service Diagnostics', icon: Activity, badge: '6 Checks' },
  { id: 'capture', label: 'Capture & Quality', icon: Fingerprint, badge: 'Live & Simulated' },
  { id: 'specs', label: 'Device Specs & Drivers', icon: Cpu },
  { id: 'troubleshoot', label: 'Troubleshooting & Error Guide', icon: HelpCircle },
];

function sanitizePorts(value: unknown): number[] {
  if (!Array.isArray(value)) return NO_PORTS;
  const standard: number[] = [...RD_STANDARD_PORTS];
  return value.filter(
    (p): p is number => Number.isInteger(p) && p >= CUSTOM_PORT_MIN && p <= CUSTOM_PORT_MAX && !standard.includes(p)
  );
}

export default function BiometricDeviceTester() {
  // Persisted settings
  const [storedDeviceId, setStoredDeviceId] = useLocalStorage<string>(STORAGE.device, DEFAULT_DEVICE_ID);
  const [storedMode, setStoredMode] = useLocalStorage<string>(STORAGE.mode, 'mock');
  const [storedEnv, setStoredEnv] = useLocalStorage<string>(STORAGE.env, 'P');
  const [soundEnabled, setSoundEnabled] = useLocalStorage<boolean>(STORAGE.sound, false);
  const [storedPorts, setStoredPorts] = useLocalStorage<number[]>(STORAGE.ports, NO_PORTS);

  const device =
    biometricDevices.find((d) => d.id === storedDeviceId) ??
    biometricDevices.find((d) => d.id === DEFAULT_DEVICE_ID) ??
    biometricDevices[0];
  const manufacturer = manufacturers.find((m) => m.id === device.manufacturerId) ?? manufacturers[0];
  const mode: 'mock' | 'live' = storedMode === 'live' ? 'live' : 'mock';
  const uidaiEnv: 'P' | 'PP' = storedEnv === 'PP' ? 'PP' : 'P';
  const customPorts = useMemo(() => sanitizePorts(storedPorts), [storedPorts]);

  // Session state
  const [scenarioId, setScenarioId] = useState('healthy_device');
  const [activeTab, setActiveTab] = useState<TabId>('diagnostics');
  const [tsQuery, setTsQuery] = useState('');
  const [tsCategory, setTsCategory] = useState('all');
  const [tsExpandedId, setTsExpandedId] = useState<string | null>('err-1140');
  const [reportOpenedAt, setReportOpenedAt] = useState<Date | null>(null);
  const [autoSelectNotice, setAutoSelectNotice] = useState<string | null>(null);

  const devicesForManufacturer = useMemo(
    () => biometricDevices.filter((d) => d.manufacturerId === manufacturer.id),
    [manufacturer.id]
  );
  const portsLabel = useMemo(() => {
    const std = `${RD_STANDARD_PORTS[0]}–${RD_STANDARD_PORTS[RD_STANDARD_PORTS.length - 1]}`;
    return customPorts.length ? `${std}, ${customPorts.join(', ')}` : std;
  }, [customPorts]);

  const playTone = useAcousticFeedback(soundEnabled);
  const { copy, copiedKey } = useCopyFeedback();
  const scanner = useRdScanner({ mode, scenarioId, manufacturerName: manufacturer.name, customPorts });
  const { scan } = scanner;
  const diagnostics = useDiagnostics({ mode, scenarioId, device, manufacturer, uidaiEnv, scan, portsLabel });
  const capture = useCapture({ mode, device, manufacturer, uidaiEnv, scan, playTone, portsLabel });
  const usb = useUsbProbe(device);

  const { reset: resetDiagnostics } = diagnostics;
  const { reset: resetCapture } = capture;

  /** Change the selected device. Results for the previous device no longer apply, so they are cleared. */
  const selectDevice = useCallback(
    (id: string, notice: string | null = null) => {
      setStoredDeviceId(id);
      resetDiagnostics();
      resetCapture();
      setAutoSelectNotice(notice);
    },
    [setStoredDeviceId, resetDiagnostics, resetCapture]
  );

  const selectManufacturer = (mfrId: string) => {
    const options = biometricDevices.filter((d) => d.manufacturerId === mfrId);
    const pick = options.find((d) => d.certificationLevel === 'L1') ?? options[0];
    if (pick) selectDevice(pick.id);
  };

  const changeMode = (next: 'mock' | 'live') => {
    if (next === mode) return;
    setStoredMode(next);
    resetDiagnostics();
    resetCapture();
    scanner.clear();
    setAutoSelectNotice(null);
  };

  const changeEnv = (next: 'P' | 'PP') => {
    if (next === uidaiEnv) return;
    setStoredEnv(next);
    resetDiagnostics();
    resetCapture();
  };

  const switchToService = useCallback(
    (svc: DiscoveredRDService) => {
      const match = matchCatalogDevice(biometricDevices, svc.vendorId, svc.deviceInfo?.mi);
      if (!match) return;
      const mfrName = manufacturers.find((m) => m.id === match.manufacturerId)?.name ?? svc.vendorName;
      selectDevice(
        match.id,
        `Selected ${mfrName} ${match.modelName} because its RD Service answered on port ${svc.port}` +
          (svc.deviceInfo?.mi ? ` and reported model "${svc.deviceInfo.mi}".` : '.')
      );
    },
    [selectDevice]
  );

  /** Scan, and if the selected device is not the one connected, select the one that is. */
  const scanAndAutoSelect = useCallback(async () => {
    const found = await scan();
    if (mode !== 'live' || found.length === 0) return;
    const own = pickServiceFor(found, device, manufacturer);
    if (own && (!own.deviceInfo?.mi || modelMatches(own.deviceInfo.mi, device.modelName))) return;
    const best =
      (own?.deviceInfo?.mi ? own : undefined) ??
      found.find((s) => s.status === 'READY' && s.vendorId !== 'unknown') ??
      found.find((s) => s.vendorId !== 'unknown');
    if (!best) return;
    const match = matchCatalogDevice(biometricDevices, best.vendorId, best.deviceInfo?.mi);
    if (match && match.id !== device.id) switchToService(best);
  }, [scan, mode, device, manufacturer, switchToService]);

  // Scan automatically when Live mode starts (including on page load if Live was saved).
  const autoScanRef = useRef(scanAndAutoSelect);
  useEffect(() => {
    autoScanRef.current = scanAndAutoSelect;
  });
  useEffect(() => {
    if (mode !== 'live') return;
    const timer = setTimeout(() => void autoScanRef.current(), 0);
    return () => clearTimeout(timer);
  }, [mode]);

  const onRescan = mode === 'live' ? () => void scanAndAutoSelect() : () => void scan();

  const addCustomPort = (port: number) => setStoredPorts(sanitizePorts([...customPorts, port]));
  const removeCustomPort = (port: number) => setStoredPorts(customPorts.filter((p) => p !== port));

  const jumpToTroubleshoot = (guideId: string) => {
    setActiveTab('troubleshoot');
    setTsCategory('all');
    setTsQuery('');
    setTsExpandedId(guideId);
    setTimeout(() => {
      const el = document.getElementById(guideId);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.querySelector('button')?.focus({ preventScroll: true });
    }, 120);
  };

  const report = useMemo(
    () =>
      reportOpenedAt
        ? buildReport({
            mode,
            checks: diagnostics.checks,
            device,
            manufacturer,
            uidaiEnv,
            environment: diagnostics.environment,
            services: scanner.services,
            generatedAt: reportOpenedAt,
          })
        : null,
    [reportOpenedAt, mode, diagnostics.checks, diagnostics.environment, device, manufacturer, uidaiEnv, scanner.services]
  );
  const closeReport = useCallback(() => setReportOpenedAt(null), []);

  // Screen-reader announcements for progress and results.
  const { statusCounts } = diagnostics;
  const announcement = (() => {
    if (diagnostics.isRunning) return 'Running diagnostics.';
    if (capture.state === 'waiting_finger') {
      return captureKind(device.modality) === 'iris' ? 'Scanner active. Look into the scanner.' : 'Scanner active. Place your finger on the scanner.';
    }
    if (capture.state === 'success' && capture.result) {
      return `Capture complete. Quality ${capture.result.qScore ?? 'not reported'}.`;
    }
    if (capture.state === 'error') return `Capture failed. ${capture.error ?? ''}`;
    if (scanner.isScanning) return 'Scanning RD Service ports.';
    if (statusCounts.idle === 0 && statusCounts.running === 0) {
      return `Diagnostics finished: ${statusCounts.pass} passed, ${statusCounts.fail} failed, ${statusCounts.inconclusive} inconclusive, ${statusCounts.skipped} skipped.`;
    }
    return '';
  })();

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      <ControlConsole
        device={device}
        manufacturer={manufacturer}
        devicesForManufacturer={devicesForManufacturer}
        onSelectDevice={(id) => selectDevice(id)}
        onSelectManufacturer={selectManufacturer}
        uidaiEnv={uidaiEnv}
        onEnvChange={changeEnv}
        mode={mode}
        onModeChange={changeMode}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((v) => !v)}
        activeTab={activeTab}
        diagnostics={diagnostics}
        capture={capture}
        scanner={scanner}
        onRescan={onRescan}
        onSwitchToService={switchToService}
        onResetTroubleshootFilters={() => {
          setTsCategory('all');
          setTsQuery('');
        }}
        scenarioLabel={mockScenarios.find((s) => s.id === scenarioId)?.label.replace(/^\S+\s/, '')}
        onOpenReport={() => setReportOpenedAt(new Date())}
        autoSelectNotice={autoSelectNotice}
        onDismissNotice={() => setAutoSelectNotice(null)}
        portsLabel={portsLabel}
      />

      <QuickFixBar onJump={jumpToTroubleshoot} />

      <div className="flex border-b border-zinc-200 dark:border-zinc-800 gap-1 overflow-x-auto" role="tablist" aria-label="Biometric tester sections">
        {TABS.map(({ id, label, icon: Icon, badge }) => (
          <button
            key={id}
            id={`bio-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            aria-controls={`bio-panel-${id}`}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 whitespace-nowrap transition-all cursor-pointer ${
              activeTab === id
                ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            {label}
            {badge && (
              <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold">
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      <div id={`bio-panel-${activeTab}`} role="tabpanel" aria-labelledby={`bio-tab-${activeTab}`}>
        {activeTab === 'diagnostics' && (
          <DiagnosticsTab
            diagnostics={diagnostics}
            scanner={scanner}
            usb={usb}
            mode={mode}
            scenarioId={scenarioId}
            onScenarioChange={(id) => {
              setScenarioId(id);
              resetDiagnostics();
            }}
            uidaiEnv={uidaiEnv}
            onRescan={onRescan}
            customPorts={customPorts}
            onAddCustomPort={addCustomPort}
            onRemoveCustomPort={removeCustomPort}
            copy={copy}
            copiedKey={copiedKey}
            portsLabel={portsLabel}
          />
        )}
        {activeTab === 'capture' && (
          <CaptureTab
            capture={capture}
            mode={mode}
            onModeChange={changeMode}
            uidaiEnv={uidaiEnv}
            onEnvChange={changeEnv}
            device={device}
            manufacturer={manufacturer}
            scanner={scanner}
            copy={copy}
            copiedKey={copiedKey}
            portsLabel={portsLabel}
          />
        )}
        {activeTab === 'specs' && <SpecsTab device={device} manufacturer={manufacturer} />}
        {activeTab === 'troubleshoot' && (
          <TroubleshootTab
            query={tsQuery}
            onQueryChange={setTsQuery}
            category={tsCategory}
            onCategoryChange={setTsCategory}
            expandedId={tsExpandedId}
            onExpandedChange={setTsExpandedId}
            copy={copy}
            copiedKey={copiedKey}
          />
        )}
      </div>

      {report && <HealthReportModal report={report} onClose={closeReport} copy={copy} copiedKey={copiedKey} />}
    </div>
  );
}
