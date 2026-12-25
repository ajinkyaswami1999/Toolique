/**
 * Simulator output. Everything here is invented for demonstration and is always
 * shown with a "Simulated" label in the UI and report.
 */
import type {
  BiometricDevice,
  CaptureResult,
  DiagnosticCheckId,
  DiagnosticStatus,
  Manufacturer,
  MockScenario,
} from '../../types/biometric';
import { captureKind } from '../../utils/rdservice/rdservice';

export type CaptureSimPreset = 'optimal' | 'borderline' | 'timeout' | 'detached' | 'quick_remove';

export const CAPTURE_SIM_PRESETS: { id: CaptureSimPreset; label: string }[] = [
  { id: 'optimal', label: '🟢 High quality scan (qScore 82–92)' },
  { id: 'borderline', label: '🟡 Borderline quality (qScore 52)' },
  { id: 'quick_remove', label: '🔴 Error 1142: removed too quickly' },
  { id: 'timeout', label: '🔴 Error 1141: capture timeout' },
  { id: 'detached', label: '🔴 Error 1140: device not attached' },
];

export interface MockContext {
  device: BiometricDevice;
  manufacturer: Manufacturer;
  uidaiEnv: 'P' | 'PP';
  port: number;
  serial: string;
}

type Outcome = NonNullable<MockScenario['outcomes'][DiagnosticCheckId]>;

export interface MockCheckResult {
  status: DiagnosticStatus;
  durationMs: number;
  message: string;
  technicalDetails?: string;
  recommendation?: string;
  rawPayload?: string;
  logs: string[];
}

export function mockSerial(device: BiometricDevice): string {
  return `SIM-${device.modelName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10)}-${Math.floor(Math.random() * 800000 + 100000)}`;
}

function svcName(ctx: MockContext): string {
  return ctx.device.serviceName || `${ctx.manufacturer.name} RD Service`;
}

function deviceInfoXml(ctx: MockContext, registered: boolean): string {
  const { device, uidaiEnv, serial } = ctx;
  const dp = device.dpId || 'VENDOR.DP';
  const rds = device.rdsId || 'VENDOR.RDS';
  return registered
    ? `<DeviceInfo dpId="${dp}" rdsId="${rds}" rdsVer="1.0.4" dc="SIMULATED-DC" mi="${device.modelName}" mc="SIMULATED_CERTIFICATE">
  <additional_info>
    <Param name="srno" value="${serial}" />
    <Param name="env" value="${uidaiEnv}" />
  </additional_info>
</DeviceInfo>`
    : `<DeviceInfo dpId="${dp}" rdsId="${rds}" rdsVer="1.0.4" dc="" mi="${device.modelName}" mc="">
  <additional_info>
    <Param name="error" value="720" />
    <Param name="error_desc" value="Device not registered in management server" />
  </additional_info>
</DeviceInfo>`;
}

/** Per-check overrides that tailor scenario text to the selected device. */
const TEMPLATES: Partial<Record<DiagnosticCheckId, Partial<Record<DiagnosticStatus, (ctx: MockContext, o: Outcome) => Partial<MockCheckResult>>>>> = {
  loopback_reachability: {
    pass: (ctx, o) => ({
      message: `${ctx.manufacturer.name} RD Service answering on port ${ctx.port}.`,
      technicalDetails: `Listener at http://127.0.0.1:${ctx.port}/ (simulated).`,
      logs: [`Connected to 127.0.0.1:${ctx.port} in ${o.durationMs}ms`, `Service: ${svcName(ctx)}`],
    }),
    fail: (ctx) => ({
      message: 'No RD Service answered on 127.0.0.1 (connection refused).',
      technicalDetails: `Nothing listening on 127.0.0.1:${ctx.port}.`,
      recommendation: `Press Win + R, type services.msc, find "${svcName(ctx)}" and click Start. Allow port ${ctx.port} in Windows Defender Firewall.`,
    }),
  },
  rd_service_discovery: {
    pass: (ctx) => ({
      message: `RDSERVICE discovery answered on port ${ctx.port}.`,
      technicalDetails: `<RDService status="READY" info="${ctx.manufacturer.name} (${ctx.device.modelName})">`,
      rawPayload: `<?xml version="1.0"?>
<RDService status="READY" info="${ctx.manufacturer.name} (${ctx.device.modelName})">
  <Interface id="CAPTURE" path="/rd/capture" />
  <Interface id="DEVICEINFO" path="/rd/info" />
</RDService>`,
      logs: [`RDSERVICE http://127.0.0.1:${ctx.port}/`, 'Status: READY', 'Capture path: /rd/capture', 'Info path: /rd/info'],
    }),
  },
  device_detection: {
    pass: (ctx) => ({
      message: `Connected: ${ctx.device.modelName} (serial ${ctx.serial}).`,
      technicalDetails: `mi="${ctx.device.modelName}" | Serial: ${ctx.serial}`,
      rawPayload: deviceInfoXml(ctx, true),
      logs: [`DeviceInfo mi="${ctx.device.modelName}"`, `Serial: ${ctx.serial}`, 'Model match: yes'],
    }),
    fail: (ctx) => ({
      message: `The RD Service reports no connected ${ctx.device.modelName} (status="NOTREADY").`,
      recommendation: `Plug the ${ctx.device.modelName} into a rear USB port on the computer and check Device Manager.`,
    }),
  },
  service_readiness: {
    pass: (ctx) => ({
      message: `READY and registered: ${ctx.device.rdsId || 'VENDOR.RDS'} v1.0.4.`,
      technicalDetails: `dpId="${ctx.device.dpId || 'VENDOR.DP'}" rdsId="${ctx.device.rdsId || 'VENDOR.RDS'}" rdsVer="1.0.4" mc=present | env="${ctx.uidaiEnv}"`,
      logs: [`dpId: ${ctx.device.dpId || 'VENDOR.DP'}`, `rdsId: ${ctx.device.rdsId || 'VENDOR.RDS'}`, 'rdsVer: 1.0.4', 'mc: present'],
    }),
    fail: (ctx) => ({
      message: `${ctx.device.modelName} is not registered with its vendor's management server (Error 720).`,
      technicalDetails: 'mc="" (no device certificate).',
      recommendation: `Connect the computer to the internet, then unplug and reconnect the ${ctx.device.modelName} so the RD Service can complete registration.`,
      rawPayload: deviceInfoXml(ctx, false),
    }),
  },
  l1_certificate_validation: {
    pass: (ctx) => ({
      message: 'Device certificate is within its validity period (simulated).',
      technicalDetails: `Catalog lists ${ctx.device.modelName} as UIDAI ${ctx.device.certificationLevel}.`,
      logs: ['Valid 2026-01-01 to 2028-01-01 (simulated)', `Catalog level: ${ctx.device.certificationLevel}`],
    }),
  },
};

export function buildMockCheck(checkId: DiagnosticCheckId, scenario: MockScenario, ctx: MockContext): MockCheckResult {
  const outcome: Outcome = scenario.outcomes[checkId] ?? {
    status: 'pass',
    durationMs: 120,
    message: 'Check passed.',
    logs: ['Completed'],
  };
  const base: MockCheckResult = { ...outcome, logs: [...outcome.logs] };
  const template = TEMPLATES[checkId]?.[outcome.status];
  return template ? { ...base, ...template(ctx, outcome) } : base;
}

export interface MockPortState {
  status: 'open' | 'closed';
  latencyMs?: number;
  serviceName?: string;
  deviceStatus?: string;
}

export function mockPortStates(scenarioId: string, manufacturerName: string, ports: number[]): Record<number, MockPortState> {
  const conflict = scenarioId === 'vendor_mismatch';
  const stopped = scenarioId === 'rdservice_stopped';
  const unplugged = scenarioId === 'device_unplugged';
  const out: Record<number, MockPortState> = {};
  for (const p of ports) out[p] = { status: 'closed' };
  if (!stopped && ports.includes(11100)) {
    out[11100] = {
      status: 'open',
      latencyMs: 45,
      serviceName: conflict ? 'Mantra MFS110 (other vendor)' : `${manufacturerName} RD Service`,
      deviceStatus: unplugged ? 'NOTREADY' : 'READY',
    };
  }
  if (conflict && ports.includes(11101)) {
    out[11101] = { status: 'open', latencyMs: 38, serviceName: `${manufacturerName} secondary service`, deviceStatus: 'READY' };
  }
  return out;
}

export interface MockCaptureOutcome {
  result: CaptureResult;
  error: string | null;
}

export function buildMockCapture(preset: CaptureSimPreset, device: BiometricDevice, uidaiEnv: 'P' | 'PP'): MockCaptureOutcome {
  const iris = captureKind(device.modality) === 'iris';
  const dpId = device.dpId || 'VENDOR.DP';
  const rdsId = device.rdsId || 'VENDOR.RDS';
  const serial = mockSerial(device);
  const timestamp = new Date().toLocaleTimeString();
  const deviceInfo = { mi: device.modelName, rdsId, rdsVer: '1.0.4', srno: serial, dpId };
  const fCount = iris ? 0 : 1;
  const iCount = iris ? 1 : 0;

  const pidData = (resp: string, withDevice: boolean) => `<?xml version="1.0"?>
<PidData>
  ${resp}${withDevice ? `
  <DeviceInfo dpId="${dpId}" rdsId="${rdsId}" rdsVer="1.0.4" dc="SIMULATED-DC" mi="${device.modelName}" mc="SIMULATED_CERTIFICATE">
    <additional_info>
      <Param name="srno" value="${serial}" />
      <Param name="env" value="${uidaiEnv}" />
    </additional_info>
  </DeviceInfo>
  <Skey ci="20260101">[ENCRYPTED_SESSION_KEY_MASKED]</Skey>
  <Hmac>[HMAC_MASKED]</Hmac>
  <Data type="X">[ENCRYPTED_PID_BLOCK_MASKED]</Data>` : ''}
</PidData>`;

  const errorResult = (code: number, info: string, durationMs: number, message: string): MockCaptureOutcome => ({
    result: {
      status: 'error',
      errorCode: code,
      errorInfo: info,
      qScore: null,
      nmPoints: null,
      fCount: 0,
      durationMs,
      rawXml: pidData(`<Resp errCode="${code}" errInfo="${info}" fCount="0" iCount="0" pCount="0" />`, false),
      timestamp,
      isMock: true,
    },
    error: message,
  });

  switch (preset) {
    case 'optimal':
    case 'borderline': {
      const score = preset === 'optimal' ? Math.floor(Math.random() * 11) + 82 : 52;
      const minutiae = iris ? null : preset === 'optimal' ? Math.floor(Math.random() * 10) + 38 : 22;
      return {
        result: {
          status: 'success',
          errorCode: 0,
          errorInfo: 'Success',
          qScore: score,
          nmPoints: minutiae,
          fCount,
          durationMs: preset === 'optimal' ? 2200 : 2050,
          rawXml: pidData(
            `<Resp errCode="0" errInfo="Success" fCount="${fCount}" fType="${iris ? 0 : 2}" iCount="${iCount}" pCount="0"${minutiae !== null ? ` nmPoints="${minutiae}"` : ''} qScore="${score}" />`,
            true
          ),
          timestamp,
          deviceInfo,
          isMock: true,
        },
        error: null,
      };
    }
    case 'quick_remove':
      return errorResult(
        1142,
        iris ? 'Eye moved or closed too quickly' : 'Finger removed too quickly',
        1200,
        iris
          ? 'Error 1142: the eye moved or blinked before capture finished. Keep the eye steady in the reticle.'
          : `Error 1142: the finger was lifted before capture finished. Keep it on the ${device.modelName} glass until the light turns off.`
      );
    case 'timeout':
      return errorResult(
        1141,
        `Capture timed out (${iris ? 'iris not aligned' : 'finger not placed'})`,
        2800,
        iris
          ? 'Error 1141: capture timed out. No eye was aligned in the reticle in time.'
          : `Error 1141: capture timed out. No finger was placed on the ${device.modelName} in time.`
      );
    default:
      return errorResult(1140, 'Device not attached', 700, `Error 1140: ${device.modelName} not attached. Check the USB connection.`);
  }
}
