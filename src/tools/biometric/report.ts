import type { BiometricDevice, DiagnosticCheck, DiscoveredRDService, Manufacturer } from '../../types/biometric';
import type { ClientEnvironment } from '../../utils/rdservice/environment';

export type VerdictKind = 'simulated' | 'not_run' | 'ready' | 'action_required' | 'incomplete';

export interface Verdict {
  kind: VerdictKind;
  label: string;
  detail: string;
}

export function computeVerdict(checks: DiagnosticCheck[], mode: 'mock' | 'live'): Verdict {
  const ran = checks.filter((c) => c.status !== 'idle' && c.status !== 'running');
  if (ran.length === 0) {
    return { kind: 'not_run', label: 'NOT RUN', detail: 'Run diagnostics to produce a verdict.' };
  }
  if (mode === 'mock') {
    return {
      kind: 'simulated',
      label: 'SIMULATION ONLY',
      detail: 'These results come from the simulator, not from a connected device. They say nothing about this computer.',
    };
  }
  if (checks.some((c) => c.status === 'fail')) {
    return { kind: 'action_required', label: 'ACTION REQUIRED', detail: 'One or more checks failed. Follow the recommended actions.' };
  }
  if (ran.length === checks.length && checks.every((c) => c.status === 'pass')) {
    return { kind: 'ready', label: 'READY', detail: 'All checks passed on the connected device.' };
  }
  return {
    kind: 'incomplete',
    label: 'INCOMPLETE',
    detail: 'No check failed, but some were skipped or inconclusive, so readiness is not confirmed.',
  };
}

export interface ReportInput {
  mode: 'mock' | 'live';
  checks: DiagnosticCheck[];
  device: BiometricDevice;
  manufacturer: Manufacturer;
  uidaiEnv: 'P' | 'PP';
  environment: ClientEnvironment | null;
  services: DiscoveredRDService[];
  generatedAt?: Date;
}

export interface DiagnosticReport {
  generatedAt: string;
  generatedAtIST: string;
  mode: 'simulated' | 'live';
  verdict: Verdict;
  selectedDevice: {
    manufacturer: string;
    model: string;
    catalogCertificationLevel: string;
    modality: string;
  };
  uidaiEnv: 'P' | 'PP';
  environment: ClientEnvironment | null;
  servicesFound: {
    url: string;
    vendor: string;
    status: string;
    info: string;
    model?: string;
    serial?: string;
    rdsId?: string;
    rdsVer?: string;
  }[];
  checks: { id: string; title: string; status: string; message: string; technicalDetails?: string; recommendation?: string }[];
}

export function buildReport(input: ReportInput): DiagnosticReport {
  const at = input.generatedAt ?? new Date();
  return {
    generatedAt: at.toISOString(),
    generatedAtIST: at.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    mode: input.mode === 'mock' ? 'simulated' : 'live',
    verdict: computeVerdict(input.checks, input.mode),
    selectedDevice: {
      manufacturer: input.manufacturer.name,
      model: input.device.modelName,
      catalogCertificationLevel: input.device.certificationLevel,
      modality: input.device.modalityLabel,
    },
    uidaiEnv: input.uidaiEnv,
    environment: input.environment,
    servicesFound:
      input.mode === 'live'
        ? input.services.map((s) => ({
            url: s.url,
            vendor: s.vendorName,
            status: s.status,
            info: s.info,
            model: s.deviceInfo?.mi,
            serial: s.deviceInfo?.srno,
            rdsId: s.deviceInfo?.rdsId,
            rdsVer: s.deviceInfo?.rdsVer,
          }))
        : [],
    checks: input.checks.map((c) => ({
      id: c.id,
      title: c.title,
      status: c.status,
      message: c.message || c.description,
      technicalDetails: c.technicalDetails,
      recommendation: c.recommendation,
    })),
  };
}

const RULE = '='.repeat(60);

export function reportToText(r: DiagnosticReport): string {
  const lines: string[] = [RULE, 'TOOLIQUE BIOMETRIC RD SERVICE DIAGNOSTIC REPORT', RULE];
  if (r.mode === 'simulated') {
    lines.push('*** SIMULATED RESULTS - NOT FROM A REAL DEVICE ***', '');
  }
  lines.push(
    `Generated (IST): ${r.generatedAtIST}`,
    `Mode: ${r.mode === 'simulated' ? 'Simulator' : 'Live device'}`,
    `Selected device: ${r.selectedDevice.manufacturer} ${r.selectedDevice.model} (${r.selectedDevice.modality}, catalog level ${r.selectedDevice.catalogCertificationLevel})`,
    `UIDAI env: ${r.uidaiEnv}`
  );
  if (r.environment) {
    lines.push(
      `Browser: ${r.environment.browser}`,
      `OS: ${r.environment.os}`,
      `Page origin: ${r.environment.origin}`,
      `Local network access: ${r.environment.localNetworkPermission}`
    );
  }
  if (r.mode === 'live') {
    lines.push('', 'RD SERVICES FOUND:');
    if (r.servicesFound.length === 0) lines.push('  none');
    for (const s of r.servicesFound) {
      lines.push(`  ${s.url}  ${s.vendor}  status=${s.status}`);
      if (s.model || s.serial) lines.push(`    model=${s.model ?? 'n/a'} serial=${s.serial ?? 'n/a'} rds=${s.rdsId ?? 'n/a'} v${s.rdsVer ?? 'n/a'}`);
    }
  }
  lines.push('', 'CHECKS:');
  for (const c of r.checks) {
    lines.push(`  [${c.status.toUpperCase()}] ${c.title}`, `    ${c.message}`);
    if (c.recommendation) lines.push(`    Action: ${c.recommendation}`);
  }
  lines.push('', `VERDICT: ${r.verdict.label}`, `  ${r.verdict.detail}`, '', 'Generated by Toolique (https://www.toolique.in/compliance/biometric-device-tester)', 'No Aadhaar number, biometric image or PID data is included in this report.', RULE);
  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
