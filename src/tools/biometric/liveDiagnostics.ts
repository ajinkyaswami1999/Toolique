/**
 * Turns what a live scan actually observed into the six diagnostic checks.
 * Every check is set on every run, and a check only passes on evidence the
 * device returned: catalog data is never presented as device data.
 */
import type {
  BiometricDevice,
  DiagnosticCheck,
  DiagnosticCheckId,
  DiscoveredRDService,
  Manufacturer,
} from '../../types/biometric';
import type { ClientEnvironment } from '../../utils/rdservice/environment';
import { modelMatches, parseDeviceCertificate } from '../../utils/rdservice/rdservice';

export interface LiveDiagnosticsInput {
  baseChecks: DiagnosticCheck[];
  environment: ClientEnvironment;
  services: DiscoveredRDService[];
  device: BiometricDevice;
  manufacturer: Manufacturer;
  uidaiEnv: 'P' | 'PP';
  portsLabel: string;
  now?: Date;
}

type CheckResult = Omit<DiagnosticCheck, 'id' | 'title' | 'description'>;

function serviceName(device: BiometricDevice, manufacturer: Manufacturer): string {
  return device.serviceName || `${manufacturer.name} RD Service`;
}

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Pick this manufacturer's service, preferring one whose reported model matches the selected device. */
export function pickServiceFor(
  services: DiscoveredRDService[],
  device: BiometricDevice,
  manufacturer: Manufacturer
): DiscoveredRDService | undefined {
  const own = services.filter((s) => s.vendorId === manufacturer.id);
  return (
    own.find((s) => s.deviceInfo?.mi && modelMatches(s.deviceInfo.mi, device.modelName)) ??
    own.find((s) => s.status === 'READY') ??
    own[0]
  );
}

function browserCheck(env: ClientEnvironment): CheckResult {
  const logs = [
    `Browser: ${env.browser}`,
    `Operating system: ${env.os}`,
    `Page origin: ${env.origin}`,
    `Secure context: ${env.isSecureContext ? 'yes' : 'no'}`,
    `fetch API: ${env.hasFetch ? 'available' : 'missing'}`,
    `Local network access permission: ${env.localNetworkPermission}`,
  ];
  const technicalDetails = `${env.browser} on ${env.os} | Origin: ${env.origin} | Local network access: ${env.localNetworkPermission}`;

  if (!env.hasFetch) {
    return {
      status: 'fail',
      message: 'This browser cannot make the requests RD Services need.',
      technicalDetails,
      recommendation: 'Use a current version of Chrome or Edge.',
      logs,
    };
  }
  if (env.localNetworkPermission === 'denied') {
    return {
      status: 'fail',
      message: 'The browser is blocking this site from reaching services on your computer (local network access denied).',
      technicalDetails,
      recommendation:
        'Click the site settings icon left of the address bar, set "Local network access" to Allow, then run diagnostics again.',
      logs,
    };
  }
  if (/safari/i.test(env.browser) && !/chrome|edge/i.test(env.browser)) {
    return {
      status: 'inconclusive',
      message: `${env.browser} often blocks pages from reaching RD Services on localhost.`,
      technicalDetails,
      recommendation: 'If no RD Service is found, repeat the test in Chrome or Edge.',
      logs,
    };
  }
  return {
    status: 'pass',
    message:
      env.localNetworkPermission === 'prompt'
        ? `${env.browser} can reach local services. Allow local network access if the browser asks.`
        : `${env.browser} on ${env.os} can reach local RD Services.`,
    technicalDetails,
    logs,
  };
}

export function evaluateLiveDiagnostics(input: LiveDiagnosticsInput): DiagnosticCheck[] {
  const { environment, services, device, manufacturer, uidaiEnv, portsLabel } = input;
  const now = input.now ?? new Date();
  const results: Partial<Record<DiagnosticCheckId, CheckResult>> = {};
  const skip = (reason: string): CheckResult => ({ status: 'skipped', message: `Skipped: ${reason}`, logs: [reason] });

  results.browser_compatibility = browserCheck(environment);

  const svc = pickServiceFor(services, device, manufacturer);
  const others = services.filter((s) => s.vendorId !== manufacturer.id);

  if (!svc) {
    results.loopback_reachability = {
      status: 'fail',
      message: `No ${manufacturer.name} RD Service answered on ports ${portsLabel}.`,
      technicalDetails:
        others.length > 0
          ? `Services found: ${others.map((s) => `${s.vendorName} on ${s.protocol.toUpperCase()}:${s.port} (${s.status})`).join(', ')}.`
          : 'No RD Service answered on 127.0.0.1 or localhost over HTTPS or HTTP.',
      recommendation:
        others.length > 0
          ? `${others[0].vendorName} is running on this computer. Switch the selected device to test it, or start "${serviceName(device, manufacturer)}" in services.msc.`
          : `Press Win + R, type services.msc, find "${serviceName(device, manufacturer)}" and click Start. If it is running, allow local network access in the browser and check the Windows firewall.`,
      logs: [
        `Probed ports ${portsLabel} on 127.0.0.1 and localhost (HTTPS, then HTTP)`,
        ...others.map((s) => `Port ${s.port} (${s.protocol}): ${s.vendorName} — "${s.info}"`),
        `${manufacturer.name} service: not found`,
      ],
    };
    const reason = `${manufacturer.name} RD Service was not found.`;
    results.rd_service_discovery = skip(reason);
    results.device_detection = skip(reason);
    results.service_readiness = skip(reason);
    results.l1_certificate_validation = skip(reason);
    return merge(input.baseChecks, results);
  }

  const endpoint = `${svc.protocol}://${svc.host}:${svc.port}/`;
  results.loopback_reachability = {
    status: 'pass',
    durationMs: svc.latencyMs,
    message: `${svc.vendorName} RD Service is answering on port ${svc.port} (${svc.protocol.toUpperCase()}).`,
    technicalDetails: `Listener confirmed at ${endpoint}`,
    logs: [`Connected to ${endpoint} in ${svc.latencyMs}ms`, `Service info: "${svc.info}"`],
  };

  results.rd_service_discovery = {
    status: 'pass',
    message: `RDSERVICE discovery answered with status="${svc.status}".`,
    technicalDetails: `<RDService status="${svc.status}" info="${svc.info}">`,
    rawPayload: svc.rawXml,
    logs: [`RDSERVICE ${endpoint}`, `Status: ${svc.status}`, `Capture path: ${svc.capturePath}`, `Info path: ${svc.infoPath}`],
  };

  const info = svc.deviceInfo;

  // --- Device detection -----------------------------------------------------
  if (svc.status === 'NOTREADY') {
    results.device_detection = {
      status: 'fail',
      message: `The RD Service reports no connected scanner (status="NOTREADY").`,
      technicalDetails: `The service on port ${svc.port} is running but does not see the ${device.modelName}.`,
      recommendation: `Plug the ${device.modelName} into a rear USB port on the computer, wait 5 seconds, then run diagnostics again.`,
      logs: ['RDService status="NOTREADY"'],
    };
    results.service_readiness = {
      status: 'fail',
      message: 'Not ready: the scanner is not connected.',
      recommendation: 'Connect the scanner and wait for Windows to finish installing it.',
      logs: ['Readiness requires status="READY"'],
    };
    results.l1_certificate_validation = skip('the device certificate can only be read from a connected scanner.');
    return merge(input.baseChecks, results);
  }

  if (svc.status === 'USED') {
    results.device_detection = {
      status: 'inconclusive',
      message: 'The scanner is in use by another application (status="USED").',
      recommendation: 'Close other banking or Aadhaar applications and browser tabs using the scanner, then run diagnostics again.',
      logs: ['RDService status="USED"'],
    };
  } else if (svc.status === 'UNKNOWN') {
    results.device_detection = {
      status: 'inconclusive',
      message: 'The RD Service did not report a recognised status.',
      technicalDetails: `Discovery response: ${svc.info}`,
      logs: ['RDService status attribute missing or unrecognised'],
    };
  } else if (!info) {
    results.device_detection = {
      status: 'inconclusive',
      message: 'The service reports READY, but its device information could not be read.',
      technicalDetails: `DEVICEINFO request to ${endpoint.replace(/\/$/, '')}${svc.infoPath} returned no DeviceInfo.`,
      recommendation: 'Restart the RD Service and run diagnostics again.',
      logs: ['DEVICEINFO: no usable response'],
    };
  } else if (!info.mi) {
    results.device_detection = {
      status: 'inconclusive',
      message: 'A scanner is connected, but it did not report its model.',
      technicalDetails: `DeviceInfo has no mi attribute. Serial: ${info.srno ?? 'not reported'}`,
      rawPayload: svc.deviceInfoRawXml,
      logs: ['DeviceInfo mi: not reported'],
    };
  } else if (!modelMatches(info.mi, device.modelName)) {
    results.device_detection = {
      status: 'fail',
      message: `A different model is connected: the device reports "${info.mi}", but ${device.modelName} is selected.`,
      technicalDetails: `mi="${info.mi}" | Serial: ${info.srno ?? 'not reported'}`,
      recommendation: 'Select the model that is actually connected, then run diagnostics again.',
      rawPayload: svc.deviceInfoRawXml,
      logs: [`DeviceInfo mi="${info.mi}"`, `Selected model: ${device.modelName}`, 'Model match: no'],
    };
  } else {
    results.device_detection = {
      status: 'pass',
      message: `Connected: ${info.mi}${info.srno ? ` (serial ${info.srno})` : ''}.`,
      technicalDetails: `mi="${info.mi}" | Serial: ${info.srno ?? 'not reported'}`,
      rawPayload: svc.deviceInfoRawXml,
      logs: [`DeviceInfo mi="${info.mi}"`, `Serial: ${info.srno ?? 'not reported'}`, 'Model match: yes'],
    };
  }

  // --- Readiness and registration ------------------------------------------
  if (svc.status === 'USED') {
    results.service_readiness = {
      status: 'inconclusive',
      message: 'Readiness cannot be confirmed while another application holds the scanner.',
      logs: ['status="USED"'],
    };
  } else if (!info) {
    results.service_readiness = {
      status: 'inconclusive',
      message: 'Registration state unknown: device information could not be read.',
      logs: ['DeviceInfo unavailable'],
    };
  } else {
    const missing = (['dpId', 'rdsId', 'rdsVer', 'mc'] as const).filter((k) => !info[k]);
    const technicalDetails = `dpId="${info.dpId ?? ''}" rdsId="${info.rdsId ?? ''}" rdsVer="${info.rdsVer ?? ''}" mc=${info.mc ? 'present' : 'missing'} | env="${uidaiEnv}"`;
    if (!info.mc || info.errorCode === '720') {
      results.service_readiness = {
        status: 'fail',
        message: 'The device is not registered with its vendor\'s management server (no device certificate).',
        technicalDetails: `${technicalDetails}${info.errorCode ? ` | error=${info.errorCode}` : ''}`,
        recommendation:
          'Connect the computer to the internet, then unplug and reconnect the scanner so the RD Service can complete registration. If it persists, contact the vendor with the serial number.',
        rawPayload: svc.deviceInfoRawXml,
        logs: [`Missing fields: ${missing.join(', ') || 'none'}`, ...(info.errorCode ? [`Vendor error: ${info.errorCode}`] : [])],
      };
    } else if (missing.length > 0) {
      results.service_readiness = {
        status: 'inconclusive',
        message: `The device answered but left out: ${missing.join(', ')}.`,
        technicalDetails,
        rawPayload: svc.deviceInfoRawXml,
        logs: [`Missing fields: ${missing.join(', ')}`],
      };
    } else {
      results.service_readiness = {
        status: 'pass',
        message: `READY and registered: ${info.rdsId} v${info.rdsVer} (provider ${info.dpId}).`,
        technicalDetails,
        logs: [`dpId: ${info.dpId}`, `rdsId: ${info.rdsId}`, `rdsVer: ${info.rdsVer}`, 'mc: present'],
      };
    }
  }

  // --- Device certificate --------------------------------------------------
  if (!info?.mc) {
    results.l1_certificate_validation = skip('the device did not provide a certificate (mc).');
  } else {
    const cert = parseDeviceCertificate(info.mc, now);
    const scopeNote = 'Dates checked in the browser; UIDAI verifies the certificate chain during authentication.';
    if (!cert) {
      results.l1_certificate_validation = {
        status: 'inconclusive',
        message: 'The device certificate is present but could not be read.',
        technicalDetails: `mc starts with ${info.mc.slice(0, 24)}… ${scopeNote}`,
        logs: ['mc is not a base64 DER X.509 certificate this page can read'],
      };
    } else {
      const dates = `Valid ${formatDate(cert.notBefore)} to ${formatDate(cert.notAfter)}`;
      const names = `Subject: ${cert.subjectCN ?? 'n/a'} | Issuer: ${cert.issuerCN ?? 'n/a'}`;
      const logs = [dates, names, `Selected model is listed as UIDAI ${device.certificationLevel} in the catalog`];
      if (cert.expired || cert.notYetValid) {
        results.l1_certificate_validation = {
          status: 'fail',
          message: cert.expired
            ? `The device certificate expired on ${formatDate(cert.notAfter)}.`
            : `The device certificate is not valid until ${formatDate(cert.notBefore)}. Check the computer's date and time.`,
          technicalDetails: `${dates}. ${names}. ${scopeNote}`,
          recommendation: cert.expired
            ? 'Reconnect the scanner with internet access so the RD Service can renew the certificate, or contact the vendor.'
            : 'Set Windows to sync date and time automatically, then run diagnostics again.',
          logs,
        };
      } else {
        const daysLeft = Math.floor((cert.notAfter.getTime() - now.getTime()) / 86_400_000);
        results.l1_certificate_validation = {
          status: 'pass',
          message: `Device certificate is within its validity period (${daysLeft} days left).`,
          technicalDetails: `${dates}. ${names}. ${scopeNote}`,
          logs,
        };
      }
    }
  }

  return merge(input.baseChecks, results);
}

function merge(base: DiagnosticCheck[], results: Partial<Record<DiagnosticCheckId, CheckResult>>): DiagnosticCheck[] {
  return base.map((check) => {
    const r = results[check.id];
    return r
      ? { ...check, durationMs: undefined, technicalDetails: undefined, recommendation: undefined, rawPayload: undefined, ...r }
      : check;
  });
}
