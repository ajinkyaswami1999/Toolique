export type CertificationLevel = 'L0' | 'L1';

export type BiometricModality =
  | 'single_fingerprint'
  | 'dual_fingerprint'
  | 'single_iris'
  | 'dual_iris'
  | 'face_auth';

export type DiagnosticStatus = 'pass' | 'fail' | 'skipped' | 'inconclusive' | 'running' | 'idle';

export type DiagnosticCheckId =
  | 'browser_compatibility'
  | 'loopback_reachability'
  | 'rd_service_discovery'
  | 'device_detection'
  | 'service_readiness'
  | 'l1_certificate_validation';

export interface Manufacturer {
  id: string;
  name: string;
  shortName: string;
  country: string;
  description: string;
  website: string;
  isAvailable: boolean;
  comingSoon?: boolean;
}

export interface BiometricDevice {
  id: string;
  manufacturerId: string;
  modelName: string;
  certificationLevel: CertificationLevel;
  modality: BiometricModality;
  modalityLabel: string;
  sensorTechnology: string;
  resolutionDpi: number;
  platenSize: string;
  interfaceType: string;
  supportedOS: string[];
  defaultPorts: number[];
  stqcCertified: boolean;
  uidaiL1Approved: boolean;
  driverDownloadUrl: string;
  rdServiceDownloadUrl: string;
  documentationUrl: string;
  isAvailable: boolean;
  vendorId?: string;
  productId?: string;
  dpId?: string;
  rdsId?: string;
  serviceName?: string;
}

export type RDServiceStatus = 'READY' | 'NOTREADY' | 'USED' | 'UNKNOWN';

/** DeviceInfo attributes as the device reported them. Absent values are undefined. */
export interface ParsedDeviceInfo {
  dpId?: string;
  rdsId?: string;
  rdsVer?: string;
  mi?: string;
  mc?: string;
  dc?: string;
  srno?: string;
  /** Vendor error code from <Param name="error">, e.g. 720 for an unregistered device. */
  errorCode?: string;
}

/** Validity data read from the device certificate (mc). The signature is not verified. */
export interface DeviceCertificateInfo {
  notBefore: Date;
  notAfter: Date;
  subjectCN?: string;
  issuerCN?: string;
  expired: boolean;
  notYetValid: boolean;
}

export interface DiscoveredRDService {
  port: number;
  protocol: 'http' | 'https';
  host: '127.0.0.1' | 'localhost';
  url: string;
  status: RDServiceStatus;
  info: string;
  vendorId: string;
  vendorName: string;
  capturePath: string;
  infoPath: string;
  rawXml: string;
  latencyMs: number;
  /** DeviceInfo fetched during the scan, when the service answered. */
  deviceInfo?: ParsedDeviceInfo;
  deviceInfoRawXml?: string;
}

/** One request or response line in the live wire log. */
export interface WireLogEntry {
  id: number;
  time: string;
  direction: 'out' | 'in' | 'err';
  text: string;
}

export interface ParsedCaptureResponse {
  errCode: number;
  errInfo: string;
  qScore: number | null;
  nmPoints: number | null;
  fCount: number | null;
  iCount: number | null;
  deviceInfo: ParsedDeviceInfo | null;
}

export interface DiagnosticCheck {
  id: DiagnosticCheckId;
  title: string;
  description: string;
  status: DiagnosticStatus;
  durationMs?: number;
  message?: string;
  technicalDetails?: string;
  recommendation?: string;
  rawPayload?: string;
  logs?: string[];
}

export interface MockScenario {
  id: string;
  label: string;
  description: string;
  outcomes: Partial<Record<DiagnosticCheckId, {
    status: DiagnosticStatus;
    durationMs: number;
    message: string;
    technicalDetails?: string;
    recommendation?: string;
    rawPayload?: string;
    logs: string[];
  }>>;
}

export interface TroubleshootingGuideItem {
  id: string;
  category: 'driver' | 'service' | 'browser' | 'hardware' | 'registration';
  categoryLabel: string;
  title: string;
  errorCode?: string;
  symptoms: string[];
  rootCause: string;
  resolutionSteps: string[];
  affectedDevices: string[];
  windowsVersions: string[];
}

export type CaptureState =
  | 'idle'
  | 'dispatched'
  | 'waiting_finger'
  | 'processing'
  | 'success'
  | 'error';

export interface CaptureResult {
  status: 'success' | 'error';
  errorCode: number;
  errorInfo: string;
  /** Null when the device did not report a quality score. */
  qScore: number | null;
  nmPoints: number | null;
  fCount: number | null;
  durationMs: number;
  rawXml: string;
  timestamp: string;
  deviceInfo?: ParsedDeviceInfo;
  /** Set when the device's reported model (mi) does not match the selected model. */
  modelMismatch?: string;
  isMock: boolean;
}
