import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { defaultDiagnosticChecks, mockScenarios } from '../../data/biometricDevices';
import type { BiometricDevice, DiagnosticCheck, DiscoveredRDService, Manufacturer } from '../../types/biometric';
import { getClientEnvironment, type ClientEnvironment } from '../../utils/rdservice/environment';
import { evaluateLiveDiagnostics } from './liveDiagnostics';
import { buildMockCheck, mockSerial } from './mockData';

interface Options {
  mode: 'mock' | 'live';
  scenarioId: string;
  device: BiometricDevice;
  manufacturer: Manufacturer;
  uidaiEnv: 'P' | 'PP';
  scan: () => Promise<DiscoveredRDService[]>;
  portsLabel: string;
}

export function useDiagnostics({ mode, scenarioId, device, manufacturer, uidaiEnv, scan, portsLabel }: Options) {
  const [checks, setChecks] = useState<DiagnosticCheck[]>(defaultDiagnosticChecks);
  const [isRunning, setIsRunning] = useState(false);
  const [environment, setEnvironment] = useState<ClientEnvironment | null>(null);
  const runSeq = useRef(0);

  useEffect(() => {
    let active = true;
    getClientEnvironment().then((env) => {
      if (active) setEnvironment(env);
    });
    return () => {
      active = false;
    };
  }, []);

  /** Clear results and drop any run in progress (its results would describe the old selection). */
  const reset = useCallback(() => {
    runSeq.current++;
    setChecks(defaultDiagnosticChecks);
    setIsRunning(false);
  }, []);

  const run = useCallback(async () => {
    const seq = ++runSeq.current;
    const isCurrent = () => seq === runSeq.current;
    setIsRunning(true);

    if (mode === 'mock') {
      const scenario = mockScenarios.find((s) => s.id === scenarioId) ?? mockScenarios[0];
      const ctx = { device, manufacturer, uidaiEnv, port: device.defaultPorts[0] ?? 11100, serial: mockSerial(device) };
      setChecks(defaultDiagnosticChecks.map((c) => ({ ...c, status: 'idle', message: 'Queued…', logs: [] })));

      for (const base of defaultDiagnosticChecks) {
        if (!isCurrent()) return;
        setChecks((prev) => prev.map((c) => (c.id === base.id ? { ...c, status: 'running', message: 'Checking…' } : c)));
        const result = buildMockCheck(base.id, scenario, ctx);
        await new Promise((r) => setTimeout(r, Math.max(100, Math.min(result.durationMs, 250))));
        if (!isCurrent()) return;
        setChecks((prev) => prev.map((c) => (c.id === base.id ? { ...base, ...result } : c)));
      }
      setIsRunning(false);
      return;
    }

    setChecks(defaultDiagnosticChecks.map((c) => ({ ...c, status: 'running', message: 'Checking…', logs: [] })));
    const [env, services] = await Promise.all([getClientEnvironment(), scan()]);
    if (!isCurrent()) return;
    setEnvironment(env);
    setChecks(
      evaluateLiveDiagnostics({
        baseChecks: defaultDiagnosticChecks,
        environment: env,
        services,
        device,
        manufacturer,
        uidaiEnv,
        portsLabel,
      })
    );
    setIsRunning(false);
  }, [mode, scenarioId, device, manufacturer, uidaiEnv, scan, portsLabel]);

  const statusCounts = useMemo(() => {
    const counts = { pass: 0, fail: 0, inconclusive: 0, skipped: 0, idle: 0, running: 0 };
    for (const c of checks) counts[c.status]++;
    return counts;
  }, [checks]);

  return { checks, isRunning, environment, statusCounts, run, reset };
}

export type Diagnostics = ReturnType<typeof useDiagnostics>;
