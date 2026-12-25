/**
 * Pure helpers for the UIDAI Registered Device (RD) Service protocol.
 *
 * Everything here is free of DOM and network access so it can be unit-tested in
 * Node. XML is read with small attribute extractors rather than DOMParser: RD
 * Service responses are flat, attribute-heavy documents, and this keeps parsing
 * identical in the browser and in tests.
 */
import type {
  BiometricDevice,
  BiometricModality,
  DeviceCertificateInfo,
  ParsedCaptureResponse,
  ParsedDeviceInfo,
  RDServiceStatus,
} from '../../types/biometric';

/** Loopback ports the UIDAI RD specification reserves for RD Services. */
export const RD_STANDARD_PORTS = [11100, 11101, 11102, 11103, 11104, 11105] as const;

/** Lowest and highest port a user may add as a custom probe target. */
export const CUSTOM_PORT_MIN = 1024;
export const CUSTOM_PORT_MAX = 65535;

export type CaptureKind = 'finger' | 'iris' | 'face';

export function captureKind(modality: BiometricModality): CaptureKind {
  if (modality === 'single_iris' || modality === 'dual_iris') return 'iris';
  if (modality === 'face_auth') return 'face';
  return 'finger';
}

// ---------------------------------------------------------------------------
// XML attribute extraction
// ---------------------------------------------------------------------------

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function parseAttributes(attrSource: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([A-Za-z_][\w.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(attrSource)) !== null) {
    attrs[m[1]] = decodeXmlEntities(m[2] ?? m[3] ?? '');
  }
  return attrs;
}

/** Attributes of every opening tag named `tag` (case-insensitive), in document order. */
export function findElements(xml: string, tag: string): Record<string, string>[] {
  const re = new RegExp(`<${tag}\\b([^>]*?)\\/?>`, 'gi');
  const out: Record<string, string>[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) out.push(parseAttributes(m[1]));
  return out;
}

export function findElement(xml: string, tag: string): Record<string, string> | null {
  return findElements(xml, tag)[0] ?? null;
}

/** Case-insensitive attribute lookup; returns undefined for absent attributes. */
function attr(attrs: Record<string, string> | null, name: string): string | undefined {
  if (!attrs) return undefined;
  if (name in attrs) return attrs[name];
  const key = Object.keys(attrs).find((k) => k.toLowerCase() === name.toLowerCase());
  return key === undefined ? undefined : attrs[key];
}

/** Value of `<Param name="…" value="…"/>`, matched case-insensitively. */
export function findParam(xml: string, name: string): string | undefined {
  const param = findElements(xml, 'Param').find((p) => attr(p, 'name')?.toLowerCase() === name.toLowerCase());
  return attr(param ?? null, 'value');
}

// ---------------------------------------------------------------------------
// Discovery (RDSERVICE verb)
// ---------------------------------------------------------------------------

export interface ParsedDiscovery {
  status: RDServiceStatus;
  info: string;
  capturePath: string;
  infoPath: string;
}

function normalizePath(path: string | undefined, fallback: string): string {
  if (!path) return fallback;
  let p = path.trim();
  if (/^https?:\/\//i.test(p)) {
    try {
      p = new URL(p).pathname;
    } catch {
      return fallback;
    }
  }
  return p.startsWith('/') ? p : `/${p}`;
}

export function parseRdServiceDiscovery(text: string): ParsedDiscovery | null {
  const rd = findElement(text, 'RDService');
  if (!rd) return null;

  const rawStatus = (attr(rd, 'status') || '').toUpperCase();
  const status: RDServiceStatus =
    rawStatus === 'READY' || rawStatus === 'NOTREADY' || rawStatus === 'USED' ? rawStatus : 'UNKNOWN';

  const interfaces = findElements(text, 'Interface');
  const byId = (...ids: string[]) =>
    interfaces.find((i) => ids.includes((attr(i, 'id') || '').toUpperCase()));

  return {
    status,
    info: attr(rd, 'info') || 'RD Service',
    capturePath: normalizePath(attr(byId('CAPTURE') ?? null, 'path'), '/rd/capture'),
    infoPath: normalizePath(attr(byId('DEVICEINFO', 'INFO') ?? null, 'path'), '/rd/info'),
  };
}

// ---------------------------------------------------------------------------
// Vendor identification
// ---------------------------------------------------------------------------

interface VendorRule {
  id: string;
  name: string;
  pattern: RegExp;
}

const VENDOR_RULES: VendorRule[] = [
  { id: 'mantra', name: 'Mantra Softech', pattern: /\bmantra\b|\bmsipl\b|\bmfs\s?1[01]0\b|\bmis\s?100\b/i },
  { id: 'idemia_morpho', name: 'IDEMIA (Morpho)', pattern: /\bmorpho|\bidemia\b|\bsmart\s?chip\b|\bmso\s?-?\d{3,4}/i },
  { id: 'startek', name: 'Startek Engineering', pattern: /\bstartek\b|\bacpl\b|\bfm\s?220/i },
  { id: 'secugen', name: 'SecuGen Corporation', pattern: /\bsecugen\b|\bhamster\b/i },
  { id: 'precision', name: 'Precision Biometric', pattern: /\bprecision\b|\bpb\s?510\b|\bcsd\s?200\b/i },
];

export function detectVendor(...texts: (string | undefined)[]): { vendorId: string; vendorName: string } {
  const haystack = texts.filter(Boolean).join(' ');
  const rule = VENDOR_RULES.find((r) => r.pattern.test(haystack));
  return rule ? { vendorId: rule.id, vendorName: rule.name } : { vendorId: 'unknown', vendorName: 'Unknown Vendor' };
}

// ---------------------------------------------------------------------------
// DeviceInfo
// ---------------------------------------------------------------------------

/** Read the attributes a browser can trust from a DeviceInfo response. Absent values stay undefined. */
export function parseDeviceInfo(xml: string): ParsedDeviceInfo | null {
  const dev = findElement(xml, 'DeviceInfo');
  if (!dev) return null;
  const blankToUndefined = (v: string | undefined) => (v && v.trim() ? v.trim() : undefined);
  return {
    dpId: blankToUndefined(attr(dev, 'dpId')),
    rdsId: blankToUndefined(attr(dev, 'rdsId')),
    rdsVer: blankToUndefined(attr(dev, 'rdsVer')),
    mi: blankToUndefined(attr(dev, 'mi')),
    mc: blankToUndefined(attr(dev, 'mc')),
    dc: blankToUndefined(attr(dev, 'dc')),
    srno: blankToUndefined(findParam(xml, 'srno')),
    errorCode: blankToUndefined(findParam(xml, 'error')),
  };
}

function alnum(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** The model token of a catalog name, e.g. "Mantra MFS110 L1" → "mfs110". */
function catalogModelToken(modelName: string): string {
  const words = modelName.split(/[\s()]+/).filter(Boolean);
  const token = words.find((w) => /\d/.test(w) && !/^L[01]$/i.test(w));
  return alnum(token ?? modelName);
}

/**
 * Whether the model identifier a device reports (`mi`) belongs to a catalog model.
 * Matching uses the model token (MFS110, MSO1300, FM220…) so firmware suffixes
 * such as "MFS110_L1" still match.
 */
export function modelMatches(reportedMi: string, catalogModelName: string): boolean {
  const token = catalogModelToken(catalogModelName);
  return token.length >= 3 && alnum(reportedMi).includes(token);
}

/** Pick the catalog device that best explains a discovered service. */
export function matchCatalogDevice(
  devices: BiometricDevice[],
  vendorId: string,
  mi?: string
): BiometricDevice | undefined {
  const candidates = devices.filter((d) => d.manufacturerId === vendorId);
  if (candidates.length === 0) return undefined;
  if (mi) {
    const byModel = candidates.filter((d) => modelMatches(mi, d.modelName));
    if (byModel.length > 0) {
      // Prefer L1 when the device does not say which level it is.
      return byModel.find((d) => d.certificationLevel === 'L1') ?? byModel[0];
    }
  }
  return candidates.find((d) => d.certificationLevel === 'L1') ?? candidates[0];
}

// ---------------------------------------------------------------------------
// Device certificate (mc)
// ---------------------------------------------------------------------------

function base64ToBytes(b64: string): Uint8Array | null {
  try {
    const clean = b64.replace(/\s+/g, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

interface DerNode {
  tag: number;
  start: number; // first content byte
  end: number; // one past last content byte
}

function readDer(bytes: Uint8Array, offset: number): DerNode | null {
  if (offset + 2 > bytes.length) return null;
  const tag = bytes[offset];
  let len = bytes[offset + 1];
  let pos = offset + 2;
  if (len & 0x80) {
    const n = len & 0x7f;
    if (n === 0 || n > 4 || pos + n > bytes.length) return null;
    len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + bytes[pos + i];
    pos += n;
  }
  if (pos + len > bytes.length) return null;
  return { tag, start: pos, end: pos + len };
}

function children(bytes: Uint8Array, node: DerNode): DerNode[] {
  const out: DerNode[] = [];
  let pos = node.start;
  while (pos < node.end) {
    const child = readDer(bytes, pos);
    if (!child) break;
    out.push(child);
    pos = child.end;
  }
  return out;
}

function asciiOf(bytes: Uint8Array, node: DerNode): string {
  return new TextDecoder().decode(bytes.subarray(node.start, node.end));
}

function parseAsn1Time(bytes: Uint8Array, node: DerNode): Date | null {
  const s = asciiOf(bytes, node);
  let m: RegExpMatchArray | null;
  if (node.tag === 0x17 && (m = s.match(/^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?Z$/))) {
    const yy = Number(m[1]);
    const year = yy >= 50 ? 1900 + yy : 2000 + yy;
    return new Date(Date.UTC(year, Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] ?? 0)));
  }
  if (node.tag === 0x18 && (m = s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?(?:\.\d+)?Z$/))) {
    return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] ?? 0)));
  }
  return null;
}

const OID_COMMON_NAME = [0x55, 0x04, 0x03];

function commonNameOf(bytes: Uint8Array, name: DerNode): string | undefined {
  for (const rdn of children(bytes, name)) {
    for (const atv of children(bytes, rdn)) {
      const [oid, value] = children(bytes, atv);
      if (!oid || !value || oid.tag !== 0x06) continue;
      const oidBytes = bytes.subarray(oid.start, oid.end);
      if (oidBytes.length === 3 && OID_COMMON_NAME.every((b, i) => oidBytes[i] === b)) {
        return asciiOf(bytes, value);
      }
    }
  }
  return undefined;
}

/**
 * Read validity dates and names from a base64 DER X.509 certificate, as RD
 * Services put in DeviceInfo `mc`. This does not verify the signature or chain:
 * UIDAI does that server-side during authentication.
 */
export function parseDeviceCertificate(mcBase64: string, now: Date = new Date()): DeviceCertificateInfo | null {
  const bytes = base64ToBytes(mcBase64);
  if (!bytes) return null;
  const cert = readDer(bytes, 0);
  if (!cert || cert.tag !== 0x30) return null;
  const tbs = children(bytes, cert)[0];
  if (!tbs || tbs.tag !== 0x30) return null;

  const fields = children(bytes, tbs);
  // Skip the optional explicit [0] version tag.
  const f = fields[0]?.tag === 0xa0 ? fields.slice(1) : fields;
  // f: serial, signature alg, issuer, validity, subject, …
  const [, , issuer, validity, subject] = f;
  if (!validity || validity.tag !== 0x30) return null;
  const [nb, na] = children(bytes, validity);
  if (!nb || !na) return null;
  const notBefore = parseAsn1Time(bytes, nb);
  const notAfter = parseAsn1Time(bytes, na);
  if (!notBefore || !notAfter) return null;

  return {
    notBefore,
    notAfter,
    subjectCN: subject ? commonNameOf(bytes, subject) : undefined,
    issuerCN: issuer ? commonNameOf(bytes, issuer) : undefined,
    expired: now.getTime() > notAfter.getTime(),
    notYetValid: now.getTime() < notBefore.getTime(),
  };
}

// ---------------------------------------------------------------------------
// Capture
// ---------------------------------------------------------------------------

export interface PidOptionsInput {
  modality: BiometricModality;
  timeoutMs: number;
  env: 'P' | 'PP';
  manufacturerId: string;
}

/** Build PidOptions for one finger or the device's iris count. Face capture is not supported. */
export function buildPidOptions({ modality, timeoutMs, env, manufacturerId }: PidOptionsInput): string {
  const kind = captureKind(modality);
  if (kind === 'face') {
    throw new Error('Face authentication uses a separate Face RD app and cannot be captured from this page.');
  }
  const iCount = kind === 'iris' ? (modality === 'dual_iris' ? 2 : 1) : 0;
  const fCount = kind === 'finger' ? 1 : 0;
  // fType 2 (FMR+FIR) is what this tool has always sent for fingerprint PID 2.0 captures.
  const fType = kind === 'finger' ? 2 : 0;
  const custParams = manufacturerId === 'mantra' ? '    <Param name="mantrakey" value="" />\n' : '';

  return `<?xml version="1.0"?>
<PidOptions ver="1.0">
  <Opts fCount="${fCount}" fType="${fType}" iCount="${iCount}" iType="0" pCount="0" format="0" pidVer="2.0" timeout="${timeoutMs}" env="${env}" />
  <Demo></Demo>
  <CustOpts>
${custParams}  </CustOpts>
</PidOptions>`;
}

function optionalInt(value: string | undefined): number | null {
  if (value === undefined || value.trim() === '') return null;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : null;
}

/** Parse a PidData capture response. Values the device did not send are null, never guessed. */
export function parseCaptureResponse(xml: string): ParsedCaptureResponse | null {
  const resp = findElement(xml, 'Resp');
  if (!resp) return null;
  return {
    errCode: optionalInt(attr(resp, 'errCode')) ?? -1,
    errInfo: attr(resp, 'errInfo') || '',
    qScore: optionalInt(attr(resp, 'qScore')),
    nmPoints: optionalInt(attr(resp, 'nmPoints')),
    fCount: optionalInt(attr(resp, 'fCount')),
    iCount: optionalInt(attr(resp, 'iCount')),
    deviceInfo: parseDeviceInfo(xml),
  };
}

/** Mask the encrypted PID block, session key and HMAC before showing XML on screen. */
export function sanitizePidXml(xml: string): string {
  return xml
    .replace(/<Skey\b[^>]*>[\s\S]*?<\/Skey>/gi, '<Skey ci="…">[ENCRYPTED_SESSION_KEY_MASKED]</Skey>')
    .replace(/<Data\b[^>]*>[\s\S]*?<\/Data>/gi, '<Data type="X">[ENCRYPTED_PID_BLOCK_MASKED]</Data>')
    .replace(/<Hmac\b[^>]*>[\s\S]*?<\/Hmac>/gi, '<Hmac>[HMAC_MASKED]</Hmac>');
}

// ---------------------------------------------------------------------------
// WebUSB
// ---------------------------------------------------------------------------

export function parseHexId(value: string | undefined): number | null {
  if (!value) return null;
  const n = Number.parseInt(value.replace(/^0x/i, ''), 16);
  return Number.isFinite(n) ? n : null;
}

/** One WebUSB filter per distinct vendor ID in the catalog. */
export function buildUsbVendorFilters(devices: BiometricDevice[]): { vendorId: number }[] {
  const ids = new Set<number>();
  for (const d of devices) {
    const id = parseHexId(d.vendorId);
    if (id !== null) ids.add(id);
  }
  return [...ids].map((vendorId) => ({ vendorId }));
}

export function formatHexId(n: number): string {
  return `0x${n.toString(16).toUpperCase().padStart(4, '0')}`;
}
