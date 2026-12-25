import { describe, expect, it } from 'vitest';
import { biometricDevices, defaultDiagnosticChecks, manufacturers } from '../../data/biometricDevices';
import type { DiagnosticCheck, DiagnosticCheckId, DiscoveredRDService } from '../../types/biometric';
import type { ClientEnvironment } from '../../utils/rdservice/environment';
import { evaluateLiveDiagnostics } from './liveDiagnostics';
import { computeVerdict } from './report';

const CERT =
  'MIIBtjCCAV2gAwIBAgIUVaI6TCFshy8FogN9VZnvxB+TbtUwCgYIKoZIzj0EAwIwMTEXMBUGA1UEAwwOVGVzdCBSRCBEZXZpY2UxFjAUBgNVBAoMDVRvb2xpcXVlIFRlc3QwHhcNMjYxMjI1MDUwMjEwWhcNMjcxMjI1MDUwMjEwWjAxMRcwFQYDVQQDDA5UZXN0IFJEIERldmljZTEWMBQGA1UECgwNVG9vbGlxdWUgVGVzdDBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABLHhXCj0PlcvFhpMbUkxAl5GVd2r+iGKEd1gh/nOec0hKCtKsGSnjBYBQcxPY0BE6B5BNY+xmj1nQXIsHu/I0cGjUzBRMB0GA1UdDgQWBBQI3G9NurnNMHxGXaXjDNz0bVX/mTAfBgNVHSMEGDAWgBQI3G9NurnNMHxGXaXjDNz0bVX/mTAPBgNVHRMBAf8EBTADAQH/MAoGCCqGSM49BAMCA0cAMEQCICT98bnlCFGHeUWwDcWJW9AX/5YK+5VxIMINbwfljTUxAiA+F3e2Ny3l/UK4oHbMZrt3hvX7Fz7eIIu5R6KMi/DDEA==';

const device = biometricDevices.find((d) => d.id === 'mantra-mfs110-l1')!;
const manufacturer = manufacturers.find((m) => m.id === 'mantra')!;
const NOW = new Date('2027-06-01T00:00:00Z');

const env: ClientEnvironment = {
  os: 'Windows 10/11',
  browser: 'Google Chrome 131',
  userAgent: 'test',
  origin: 'https://www.toolique.in',
  isSecureContext: true,
  hasFetch: true,
  hasWebUsb: true,
  localNetworkPermission: 'granted',
};

function service(overrides: Partial<DiscoveredRDService> = {}): DiscoveredRDService {
  return {
    port: 11100,
    protocol: 'http',
    host: '127.0.0.1',
    url: 'http://127.0.0.1:11100/',
    status: 'READY',
    info: 'Mantra Authentication Vendor Device Manager',
    vendorId: 'mantra',
    vendorName: 'Mantra Softech',
    capturePath: '/rd/capture',
    infoPath: '/rd/info',
    rawXml: '<RDService status="READY"/>',
    latencyMs: 30,
    deviceInfo: { dpId: 'MANTRA.MSIPL', rdsId: 'MANTRA.WIN.001', rdsVer: '1.0.8', mi: 'MFS110', mc: CERT, srno: '123' },
    ...overrides,
  };
}

function run(services: DiscoveredRDService[], environment = env): Record<DiagnosticCheckId, DiagnosticCheck> {
  const checks = evaluateLiveDiagnostics({
    baseChecks: defaultDiagnosticChecks,
    environment,
    services,
    device,
    manufacturer,
    uidaiEnv: 'P',
    portsLabel: '11100–11105',
    now: NOW,
  });
  return Object.fromEntries(checks.map((c) => [c.id, c])) as Record<DiagnosticCheckId, DiagnosticCheck>;
}

describe('evaluateLiveDiagnostics', () => {
  it('passes every check only when the device itself confirms it', () => {
    const r = run([service()]);
    for (const c of Object.values(r)) expect(c.status, c.id).toBe('pass');
    expect(r.device_detection.message).toContain('MFS110');
    expect(r.service_readiness.message).toContain('MANTRA.WIN.001');
    expect(r.l1_certificate_validation.technicalDetails).toContain('2027-12-25');
  });

  it('never reports a pass when device information could not be read', () => {
    const r = run([service({ deviceInfo: undefined })]);
    expect(r.device_detection.status).toBe('inconclusive');
    expect(r.service_readiness.status).toBe('inconclusive');
    expect(r.l1_certificate_validation.status).toBe('skipped');
  });

  it('fails detection when a different model is connected', () => {
    const r = run([service({ deviceInfo: { ...service().deviceInfo, mi: 'MFS100' } })]);
    expect(r.device_detection.status).toBe('fail');
    expect(r.device_detection.message).toContain('MFS100');
  });

  it('sets every check on a USED service, so nothing from an earlier run lingers', () => {
    const r = run([service({ status: 'USED' })]);
    expect(r.device_detection.status).toBe('inconclusive');
    expect(r.service_readiness.status).toBe('inconclusive');
    for (const c of Object.values(r)) expect(c.status).not.toBe('idle');
  });

  it('fails readiness for an unregistered device and certificate for an expired one', () => {
    const unregistered = run([service({ deviceInfo: { ...service().deviceInfo, mc: undefined, errorCode: '720' } })]);
    expect(unregistered.service_readiness.status).toBe('fail');

    const expired = evaluateLiveDiagnostics({
      baseChecks: defaultDiagnosticChecks,
      environment: env,
      services: [service()],
      device,
      manufacturer,
      uidaiEnv: 'P',
      portsLabel: '11100–11105',
      now: new Date('2028-02-01T00:00:00Z'),
    }).find((c) => c.id === 'l1_certificate_validation')!;
    expect(expired.status).toBe('fail');
  });

  it('reports NOTREADY as a disconnected scanner', () => {
    const r = run([service({ status: 'NOTREADY', deviceInfo: undefined })]);
    expect(r.device_detection.status).toBe('fail');
    expect(r.service_readiness.status).toBe('fail');
    expect(r.l1_certificate_validation.status).toBe('skipped');
  });

  it('names other vendors when the selected one is missing', () => {
    const r = run([service({ vendorId: 'startek', vendorName: 'Startek Engineering', deviceInfo: undefined })]);
    expect(r.loopback_reachability.status).toBe('fail');
    expect(r.loopback_reachability.technicalDetails).toContain('Startek');
    expect(r.device_detection.status).toBe('skipped');
  });

  it('fails the browser check when local network access is denied', () => {
    const r = run([], { ...env, localNetworkPermission: 'denied' });
    expect(r.browser_compatibility.status).toBe('fail');
  });
});

describe('computeVerdict', () => {
  const allPass = defaultDiagnosticChecks.map((c) => ({ ...c, status: 'pass' as const }));

  it('labels simulator results as simulation only', () => {
    expect(computeVerdict(allPass, 'mock').kind).toBe('simulated');
  });

  it('requires all six live checks to pass for READY', () => {
    expect(computeVerdict(allPass, 'live').kind).toBe('ready');
    const oneSkipped = allPass.map((c, i) => (i === 5 ? { ...c, status: 'skipped' as const } : c));
    expect(computeVerdict(oneSkipped, 'live').kind).toBe('incomplete');
    const oneFail = allPass.map((c, i) => (i === 2 ? { ...c, status: 'fail' as const } : c));
    expect(computeVerdict(oneFail, 'live').kind).toBe('action_required');
    expect(computeVerdict(defaultDiagnosticChecks, 'live').kind).toBe('not_run');
  });
});
