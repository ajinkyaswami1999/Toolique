import { useCallback, useRef, useState } from 'react';
import type { BiometricDevice, CaptureResult, CaptureState, DiscoveredRDService, Manufacturer } from '../../types/biometric';
import { RdTimeoutError, requestWithVerb, serviceUrl } from '../../utils/rdservice/rdClient';
import {
  buildPidOptions,
  captureKind,
  modelMatches,
  parseCaptureResponse,
  sanitizePidXml,
} from '../../utils/rdservice/rdservice';
import { pickServiceFor } from './liveDiagnostics';
import { buildMockCapture, type CaptureSimPreset } from './mockData';
import type { ToneKind } from './uiHooks';

interface Options {
  mode: 'mock' | 'live';
  device: BiometricDevice;
  manufacturer: Manufacturer;
  uidaiEnv: 'P' | 'PP';
  scan: () => Promise<DiscoveredRDService[]>;
  playTone: (kind: ToneKind) => void;
  portsLabel: string;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function useCapture({ mode, device, manufacturer, uidaiEnv, scan, playTone, portsLabel }: Options) {
  const [state, setState] = useState<CaptureState>('idle');
  const [result, setResult] = useState<CaptureResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timeoutSec, setTimeoutSec] = useState(10);
  const [minQuality, setMinQuality] = useState(60);
  const [simPreset, setSimPreset] = useState<CaptureSimPreset>('optimal');
  const seqRef = useRef(0);

  const reset = useCallback(() => {
    seqRef.current++;
    setState('idle');
    setResult(null);
    setError(null);
  }, []);

  const fail = useCallback(
    (message: string, partial?: CaptureResult) => {
      setError(message);
      setResult(partial ?? null);
      setState('error');
      playTone('error');
    },
    [playTone]
  );

  const triggerMock = useCallback(async () => {
    const seq = ++seqRef.current;
    const isCurrent = () => seq === seqRef.current;
    setState('dispatched');
    setError(null);
    setResult(null);
    await wait(350);
    if (!isCurrent()) return;
    setState('waiting_finger');
    playTone('start');
    await wait(simPreset === 'timeout' ? 2600 : 1600);
    if (!isCurrent()) return;
    setState('processing');
    await wait(500);
    if (!isCurrent()) return;

    const outcome = buildMockCapture(simPreset, device, uidaiEnv);
    if (outcome.error) {
      fail(outcome.error, outcome.result);
    } else {
      setResult(outcome.result);
      setState('success');
      playTone(outcome.result.qScore !== null && outcome.result.qScore >= minQuality ? 'success' : 'start');
    }
  }, [simPreset, device, uidaiEnv, minQuality, playTone, fail]);

  const triggerLive = useCallback(async () => {
    const seq = ++seqRef.current;
    const isCurrent = () => seq === seqRef.current;
    setState('dispatched');
    setError(null);
    setResult(null);

    if (captureKind(device.modality) === 'face') {
      fail('Face authentication runs through the separate UIDAI Face RD app and cannot be captured from this page.');
      return;
    }

    const services = await scan();
    if (!isCurrent()) return;
    const svc = pickServiceFor(services, device, manufacturer);

    if (!svc) {
      const other = services[0];
      fail(
        other
          ? `Capture blocked: ${manufacturer.name} is selected, but the RD Service on port ${other.port} belongs to ${other.vendorName} (${other.status}). Select the ${other.vendorName} device or connect your ${manufacturer.name} scanner.`
          : `No ${manufacturer.name} RD Service found on ports ${portsLabel}. Start "${device.serviceName || `${manufacturer.name} RD Service`}" in services.msc.`
      );
      return;
    }
    if (svc.status === 'NOTREADY') {
      fail(`The RD Service on port ${svc.port} reports no connected scanner (status="NOTREADY"). Plug in the ${device.modelName} and try again.`);
      return;
    }
    if (svc.status === 'USED') {
      fail(`The ${device.modelName} is in use by another application (status="USED"). Close it and try again.`);
      return;
    }
    const reportedMi = svc.deviceInfo?.mi;
    if (reportedMi && !modelMatches(reportedMi, device.modelName)) {
      fail(`Capture blocked: the connected device reports "${reportedMi}", but ${device.modelName} is selected. Select the connected model first.`);
      return;
    }

    let pidOptions: string;
    try {
      pidOptions = buildPidOptions({
        modality: device.modality,
        timeoutMs: timeoutSec * 1000,
        env: uidaiEnv,
        manufacturerId: device.manufacturerId,
      });
    } catch (err) {
      fail(err instanceof Error ? err.message : 'This device type cannot be captured here.');
      return;
    }

    setState('waiting_finger');
    playTone('start');
    const captureUrl = serviceUrl(svc, svc.capturePath);
    const started = performance.now();

    try {
      const { text } = await requestWithVerb(captureUrl, 'CAPTURE', 'POST', {
        body: pidOptions,
        // Give the service time to report its own timeout before we give up on it.
        timeoutMs: (timeoutSec + 10) * 1000,
      });
      if (!isCurrent()) return;
      setState('processing');
      const durationMs = Math.round(performance.now() - started);
      const parsed = parseCaptureResponse(text);
      if (!parsed) {
        fail(`The RD Service returned a response without <Resp>. Endpoint: ${captureUrl}`);
        return;
      }

      const info = parsed.deviceInfo ?? undefined;
      const capture: CaptureResult = {
        status: parsed.errCode === 0 ? 'success' : 'error',
        errorCode: parsed.errCode,
        errorInfo: parsed.errInfo || (parsed.errCode === 0 ? 'Success' : `Device error ${parsed.errCode}`),
        qScore: parsed.qScore,
        nmPoints: parsed.nmPoints,
        fCount: parsed.fCount,
        durationMs,
        rawXml: sanitizePidXml(text),
        timestamp: new Date().toLocaleTimeString(),
        deviceInfo: info,
        modelMismatch: info?.mi && !modelMatches(info.mi, device.modelName) ? info.mi : undefined,
        isMock: false,
      };

      if (parsed.errCode === 0) {
        setResult(capture);
        setState('success');
        playTone(capture.qScore === null || capture.qScore >= minQuality ? 'success' : 'start');
      } else {
        fail(`Error ${parsed.errCode}: ${capture.errorInfo}`, capture);
      }
    } catch (err) {
      if (!isCurrent()) return;
      if (err instanceof RdTimeoutError) {
        fail(`Capture timed out: the RD Service did not answer within ${timeoutSec + 10}s. Endpoint: ${captureUrl}`);
      } else {
        fail(`Could not reach the RD Service capture endpoint (${captureUrl}): ${err instanceof Error ? err.message : 'request failed'}.`);
      }
    }
  }, [device, manufacturer, uidaiEnv, timeoutSec, minQuality, scan, playTone, fail, portsLabel]);

  const trigger = mode === 'mock' ? triggerMock : triggerLive;
  const isBusy = state === 'dispatched' || state === 'waiting_finger' || state === 'processing';

  return {
    state,
    result,
    error,
    isBusy,
    timeoutSec,
    setTimeoutSec,
    minQuality,
    setMinQuality,
    simPreset,
    setSimPreset,
    trigger,
    reset,
  };
}

export type Capture = ReturnType<typeof useCapture>;
