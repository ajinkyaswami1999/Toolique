/**
 * Browser-side client for local RD Services: port probing, DeviceInfo and capture.
 * Every request it makes is reported to an optional wire logger, so the UI can
 * show exactly what was sent and what came back.
 */
import type { DiscoveredRDService, ParsedDeviceInfo } from '../../types/biometric';
import { detectVendor, parseDeviceInfo, parseRdServiceDiscovery } from './rdservice';

export type WireLogger = (direction: 'out' | 'in' | 'err', text: string) => void;

/** Thrown when a request did not finish before its deadline. */
export class RdTimeoutError extends Error {
  constructor(url: string, timeoutMs: number) {
    super(`No response from ${url} within ${Math.round(timeoutMs / 100) / 10}s`);
    this.name = 'RdTimeoutError';
  }
}

export interface VerbRequestOptions {
  body?: string;
  timeoutMs: number;
  log?: WireLogger;
  /** Aborts the request early, e.g. when the user starts a new scan. */
  signal?: AbortSignal;
}

function snippet(text: string, max = 140): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max)}…` : flat;
}

/**
 * Send an RD custom verb (RDSERVICE, DEVICEINFO, CAPTURE), falling back to a
 * standard method when the browser or service rejects the verb. Both attempts
 * share one deadline, and a timeout is never retried as a fallback.
 */
export async function requestWithVerb(
  url: string,
  verb: string,
  fallbackMethod: 'GET' | 'POST',
  { body, timeoutMs, log, signal }: VerbRequestOptions
): Promise<{ text: string; status: number; method: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onOuterAbort = () => controller.abort();
  signal?.addEventListener('abort', onOuterAbort);

  const headers = body ? { 'Content-Type': 'text/xml; charset=utf-8' } : undefined;
  const attempt = async (method: string) => {
    log?.('out', `${method} ${url}`);
    const t0 = performance.now();
    const res = await fetch(url, { method, body, headers, signal: controller.signal });
    const text = await res.text();
    log?.('in', `${res.status} ${method} ${url} (${Math.round(performance.now() - t0)}ms) ${snippet(text)}`);
    return { text, status: res.status, ok: res.ok, method };
  };

  try {
    let first: Awaited<ReturnType<typeof attempt>> | null = null;
    try {
      first = await attempt(verb);
      if (first.ok) return first;
    } catch (err) {
      if (controller.signal.aborted) throw err;
      log?.('err', `${verb} ${url}: ${err instanceof Error ? err.message : 'request failed'}`);
    }
    let second: Awaited<ReturnType<typeof attempt>>;
    try {
      second = await attempt(fallbackMethod);
    } catch (err) {
      // The custom verb got an answer, so keep it rather than report the fallback's failure.
      if (first && !controller.signal.aborted) return first;
      throw err;
    }
    if (second.ok || !first) return second;
    return first;
  } catch (err) {
    if (controller.signal.aborted && !signal?.aborted) {
      log?.('err', `${url}: timed out after ${timeoutMs}ms`);
      throw new RdTimeoutError(url, timeoutMs);
    }
    if (!controller.signal.aborted) {
      log?.('err', `${fallbackMethod} ${url}: ${err instanceof Error ? err.message : 'request failed'}`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onOuterAbort);
  }
}

export function serviceUrl(svc: Pick<DiscoveredRDService, 'protocol' | 'host' | 'port'>, path: string): string {
  return `${svc.protocol}://${svc.host}:${svc.port}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function fetchDeviceInfo(
  svc: Pick<DiscoveredRDService, 'protocol' | 'host' | 'port' | 'infoPath'>,
  opts: { log?: WireLogger; signal?: AbortSignal; timeoutMs?: number } = {}
): Promise<{ info: ParsedDeviceInfo; rawXml: string } | null> {
  try {
    const { text } = await requestWithVerb(serviceUrl(svc, svc.infoPath), 'DEVICEINFO', 'POST', {
      timeoutMs: opts.timeoutMs ?? 2500,
      log: opts.log,
      signal: opts.signal,
    });
    const info = parseDeviceInfo(text);
    return info ? { info, rawXml: text } : null;
  } catch {
    return null;
  }
}

async function probeUrl(
  port: number,
  protocol: 'http' | 'https',
  host: '127.0.0.1' | 'localhost',
  log?: WireLogger,
  signal?: AbortSignal
): Promise<DiscoveredRDService | null> {
  const url = `${protocol}://${host}:${port}/`;
  const t0 = performance.now();
  try {
    const { text } = await requestWithVerb(url, 'RDSERVICE', 'GET', { timeoutMs: 1800, log, signal });
    const parsed = parseRdServiceDiscovery(text);
    if (!parsed) return null;
    const { vendorId, vendorName } = detectVendor(parsed.info, text);
    return {
      port,
      protocol,
      host,
      url,
      ...parsed,
      vendorId,
      vendorName,
      rawXml: text,
      latencyMs: Math.round(performance.now() - t0),
    };
  } catch {
    return null;
  }
}

/**
 * Probe one port: HTTPS first (needed from an HTTPS page when the service has a
 * trusted certificate), then HTTP, each on 127.0.0.1 and localhost. When a
 * service answers, its DeviceInfo is read too so callers can compare models.
 */
export async function probePort(
  port: number,
  opts: { log?: WireLogger; signal?: AbortSignal } = {}
): Promise<DiscoveredRDService | null> {
  for (const protocol of ['https', 'http'] as const) {
    const [ip, named] = await Promise.all([
      probeUrl(port, protocol, '127.0.0.1', opts.log, opts.signal),
      probeUrl(port, protocol, 'localhost', opts.log, opts.signal),
    ]);
    const found = ip ?? named;
    if (found) {
      if (found.status !== 'NOTREADY') {
        const devInfo = await fetchDeviceInfo(found, opts);
        if (devInfo) {
          found.deviceInfo = devInfo.info;
          found.deviceInfoRawXml = devInfo.rawXml;
          // DeviceInfo often names the vendor more clearly than the discovery info string.
          if (found.vendorId === 'unknown') {
            Object.assign(found, detectVendor(devInfo.info.mi, devInfo.info.dpId, devInfo.info.rdsId));
          }
        }
      }
      return found;
    }
    if (opts.signal?.aborted) return null;
  }
  return null;
}
