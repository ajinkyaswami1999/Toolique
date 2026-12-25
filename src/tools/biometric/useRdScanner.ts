import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DiscoveredRDService, WireLogEntry } from '../../types/biometric';
import { probePort, type WireLogger } from '../../utils/rdservice/rdClient';
import { RD_STANDARD_PORTS } from '../../utils/rdservice/rdservice';
import { mockPortStates } from './mockData';

export interface PortCell {
  status: 'idle' | 'probing' | 'open' | 'closed';
  protocol?: 'http' | 'https';
  latencyMs?: number;
  serviceName?: string;
  deviceStatus?: string;
}

const MAX_WIRE_LOG = 400;

interface Options {
  mode: 'mock' | 'live';
  scenarioId: string;
  manufacturerName: string;
  customPorts: number[];
}

export function useRdScanner({ mode, scenarioId, manufacturerName, customPorts }: Options) {
  const ports = useMemo(() => {
    const standard: number[] = [...RD_STANDARD_PORTS];
    return [...standard, ...customPorts.filter((p) => !standard.includes(p))];
  }, [customPorts]);

  const [portMatrix, setPortMatrix] = useState<Record<number, PortCell>>({});
  const [services, setServices] = useState<DiscoveredRDService[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);
  const [wireLog, setWireLog] = useState<WireLogEntry[]>([]);

  const scanSeq = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const logId = useRef(0);

  useEffect(() => () => abortRef.current?.abort(), []);

  /** Results from an earlier mode no longer describe anything; clear them when the mode changes. */
  const clear = useCallback(() => {
    abortRef.current?.abort();
    scanSeq.current++;
    setPortMatrix({});
    setServices([]);
    setIsScanning(false);
    setHasScanned(false);
  }, []);

  const scan = useCallback(async (): Promise<DiscoveredRDService[]> => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++scanSeq.current;
    const isCurrent = () => seq === scanSeq.current;

    setIsScanning(true);
    setPortMatrix(Object.fromEntries(ports.map((p) => [p, { status: 'probing' } as PortCell])));

    if (mode === 'mock') {
      await new Promise((r) => setTimeout(r, 450));
      if (isCurrent()) {
        const sim = mockPortStates(scenarioId, manufacturerName, ports);
        setPortMatrix(Object.fromEntries(ports.map((p) => [p, { ...sim[p], protocol: 'http' } as PortCell])));
        setServices([]);
        setIsScanning(false);
        setHasScanned(true);
      }
      return [];
    }

    const entries: WireLogEntry[] = [];
    const log: WireLogger = (direction, text) => {
      entries.push({ id: ++logId.current, time: new Date().toLocaleTimeString(), direction, text });
    };

    const results = await Promise.all(
      ports.map(async (port) => {
        const svc = await probePort(port, { log, signal: controller.signal });
        if (isCurrent()) {
          setPortMatrix((prev) => ({
            ...prev,
            [port]: svc
              ? { status: 'open', protocol: svc.protocol, latencyMs: svc.latencyMs, serviceName: svc.info, deviceStatus: svc.status }
              : { status: 'closed' },
          }));
        }
        return svc;
      })
    );

    const found = results.filter((r): r is DiscoveredRDService => r !== null);
    if (isCurrent()) {
      setWireLog((prev) => [...prev, ...entries].slice(-MAX_WIRE_LOG));
      setServices(found);
      setIsScanning(false);
      setHasScanned(true);
    }
    return found;
  }, [mode, ports, scenarioId, manufacturerName]);

  const clearWireLog = useCallback(() => setWireLog([]), []);

  return { ports, portMatrix, services, isScanning, hasScanned, wireLog, scan, clear, clearWireLog };
}

export type RdScanner = ReturnType<typeof useRdScanner>;
