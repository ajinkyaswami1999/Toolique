import { describe, expect, it } from 'vitest';
import { biometricDevices } from '../../data/biometricDevices';
import {
  buildPidOptions,
  buildUsbVendorFilters,
  captureKind,
  detectVendor,
  matchCatalogDevice,
  modelMatches,
  parseCaptureResponse,
  parseDeviceCertificate,
  parseDeviceInfo,
  parseRdServiceDiscovery,
  sanitizePidXml,
} from './rdservice';
import { detectBrowser, detectOs } from './environment';

// Self-signed P-256 certificate, CN=Test RD Device, valid 2026-12-25T05:02:10Z to 2027-12-25T05:02:10Z.
const TEST_CERT =
  'MIIBtjCCAV2gAwIBAgIUVaI6TCFshy8FogN9VZnvxB+TbtUwCgYIKoZIzj0EAwIwMTEXMBUGA1UEAwwOVGVzdCBSRCBEZXZpY2UxFjAUBgNVBAoMDVRvb2xpcXVlIFRlc3QwHhcNMjYxMjI1MDUwMjEwWhcNMjcxMjI1MDUwMjEwWjAxMRcwFQYDVQQDDA5UZXN0IFJEIERldmljZTEWMBQGA1UECgwNVG9vbGlxdWUgVGVzdDBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABLHhXCj0PlcvFhpMbUkxAl5GVd2r+iGKEd1gh/nOec0hKCtKsGSnjBYBQcxPY0BE6B5BNY+xmj1nQXIsHu/I0cGjUzBRMB0GA1UdDgQWBBQI3G9NurnNMHxGXaXjDNz0bVX/mTAfBgNVHSMEGDAWgBQI3G9NurnNMHxGXaXjDNz0bVX/mTAPBgNVHRMBAf8EBTADAQH/MAoGCCqGSM49BAMCA0cAMEQCICT98bnlCFGHeUWwDcWJW9AX/5YK+5VxIMINbwfljTUxAiA+F3e2Ny3l/UK4oHbMZrt3hvX7Fz7eIIu5R6KMi/DDEA==';

describe('parseRdServiceDiscovery', () => {
  it('reads status, info and interface paths', () => {
    const xml = `<?xml version="1.0"?>
<RDService status="READY" info="Mantra Authentication Vendor Device Manager">
  <Interface id="CAPTURE" path="/rd/capture" />
  <Interface id="DEVICEINFO" path="/rd/info" />
</RDService>`;
    expect(parseRdServiceDiscovery(xml)).toEqual({
      status: 'READY',
      info: 'Mantra Authentication Vendor Device Manager',
      capturePath: '/rd/capture',
      infoPath: '/rd/info',
    });
  });

  it('normalises absolute and relative paths and unknown statuses', () => {
    const xml = `<RDService status='weird' info='x'><Interface id='capture' path='http://127.0.0.1:11100/cap'/><Interface id='INFO' path='info'/></RDService>`;
    const parsed = parseRdServiceDiscovery(xml);
    expect(parsed?.status).toBe('UNKNOWN');
    expect(parsed?.capturePath).toBe('/cap');
    expect(parsed?.infoPath).toBe('/info');
  });

  it('returns null for non-RD responses', () => {
    expect(parseRdServiceDiscovery('<html><body>hello</body></html>')).toBeNull();
  });
});

describe('detectVendor', () => {
  it('identifies vendors from service info', () => {
    expect(detectVendor('Mantra Authentication Vendor Device Manager').vendorId).toBe('mantra');
    expect(detectVendor('Morpho_RD_Service').vendorId).toBe('idemia_morpho');
    expect(detectVendor('MSO 1300 E3').vendorId).toBe('idemia_morpho');
    expect(detectVendor('Startek FM220 RD Service').vendorId).toBe('startek');
    expect(detectVendor('SecuGen RD Service').vendorId).toBe('secugen');
  });

  it('does not match "mso" inside unrelated words', () => {
    expect(detectVendor('Windows Remote Mso Office helper').vendorId).toBe('unknown');
    expect(detectVendor('Some Awesome RD').vendorId).toBe('unknown');
  });
});

describe('parseDeviceInfo', () => {
  it('reads device attributes and params, leaving blanks undefined', () => {
    const xml = `<DeviceInfo dpId="MANTRA.MSIPL" rdsId="MANTRA.WIN.001" rdsVer="1.0.8" dc="abc" mi="MFS110" mc="">
      <additional_info><Param name="srno" value="7654321" /><Param name="error" value="720"/></additional_info></DeviceInfo>`;
    expect(parseDeviceInfo(xml)).toEqual({
      dpId: 'MANTRA.MSIPL',
      rdsId: 'MANTRA.WIN.001',
      rdsVer: '1.0.8',
      mi: 'MFS110',
      mc: undefined,
      dc: 'abc',
      srno: '7654321',
      errorCode: '720',
    });
  });
});

describe('modelMatches / matchCatalogDevice', () => {
  it('matches reported model identifiers to catalog names', () => {
    expect(modelMatches('MFS110', 'Mantra MFS110 L1')).toBe(true);
    expect(modelMatches('MFS110_L1', 'Mantra MFS110 L1')).toBe(true);
    expect(modelMatches('MFS100', 'Mantra MFS110 L1')).toBe(false);
    expect(modelMatches('MIS100V2', 'Mantra MIS100V2 L1 (Iris Scanner)')).toBe(true);
    expect(modelMatches('MSO1300E3', 'Morpho MSO 1300 E3 L1')).toBe(true);
  });

  it('picks the catalog device for a discovered service', () => {
    expect(matchCatalogDevice(biometricDevices, 'mantra', 'MIS100V2')?.id).toBe('mantra-mis100v2-l1');
    expect(matchCatalogDevice(biometricDevices, 'mantra')?.certificationLevel).toBe('L1');
    expect(matchCatalogDevice(biometricDevices, 'unknown')).toBeUndefined();
  });
});

describe('parseDeviceCertificate', () => {
  it('reads validity dates and names', () => {
    const cert = parseDeviceCertificate(TEST_CERT, new Date('2027-06-01T00:00:00Z'));
    expect(cert).not.toBeNull();
    expect(cert!.notBefore.toISOString()).toBe('2026-12-25T05:02:10.000Z');
    expect(cert!.notAfter.toISOString()).toBe('2027-12-25T05:02:10.000Z');
    expect(cert!.subjectCN).toBe('Test RD Device');
    expect(cert!.issuerCN).toBe('Test RD Device');
    expect(cert!.expired).toBe(false);
    expect(cert!.notYetValid).toBe(false);
  });

  it('flags expired and not-yet-valid certificates', () => {
    expect(parseDeviceCertificate(TEST_CERT, new Date('2028-01-01T00:00:00Z'))!.expired).toBe(true);
    expect(parseDeviceCertificate(TEST_CERT, new Date('2026-01-01T00:00:00Z'))!.notYetValid).toBe(true);
  });

  it('returns null for values that are not certificates', () => {
    expect(parseDeviceCertificate('not base64 !!')).toBeNull();
    expect(parseDeviceCertificate('SGVsbG8gd29ybGQ=')).toBeNull();
  });
});

describe('capture', () => {
  it('builds fingerprint and iris PidOptions', () => {
    const finger = buildPidOptions({ modality: 'single_fingerprint', timeoutMs: 10000, env: 'P', manufacturerId: 'mantra' });
    expect(finger).toContain('fCount="1" fType="2" iCount="0"');
    expect(finger).toContain('timeout="10000" env="P"');
    expect(finger).toContain('mantrakey');
    const iris = buildPidOptions({ modality: 'dual_iris', timeoutMs: 5000, env: 'PP', manufacturerId: 'startek' });
    expect(iris).toContain('fCount="0" fType="0" iCount="2"');
    expect(iris).not.toContain('mantrakey');
  });

  it('refuses face capture', () => {
    expect(captureKind('face_auth')).toBe('face');
    expect(() => buildPidOptions({ modality: 'face_auth', timeoutMs: 1, env: 'P', manufacturerId: 'x' })).toThrow();
  });

  it('keeps missing quality values null instead of inventing them', () => {
    const parsed = parseCaptureResponse('<PidData><Resp errCode="0" errInfo="Success" fCount="1"/></PidData>');
    expect(parsed).toMatchObject({ errCode: 0, qScore: null, nmPoints: null, fCount: 1, deviceInfo: null });
    expect(parseCaptureResponse('<PidData><Resp errCode="0" qScore="77" nmPoints="41"/></PidData>')).toMatchObject({ qScore: 77, nmPoints: 41 });
    expect(parseCaptureResponse('<html/>')).toBeNull();
  });

  it('masks encrypted PID content', () => {
    const masked = sanitizePidXml('<PidData><Skey ci="1">SECRETKEY</Skey><Hmac>HMACVAL</Hmac><Data type="X">PIDBLOCK</Data></PidData>');
    expect(masked).not.toMatch(/SECRETKEY|HMACVAL|PIDBLOCK/);
  });
});

describe('buildUsbVendorFilters', () => {
  it('produces one filter per catalog vendor ID', () => {
    const filters = buildUsbVendorFilters(biometricDevices);
    const ids = filters.map((f) => f.vendorId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of biometricDevices) {
      if (d.vendorId) expect(ids).toContain(parseInt(d.vendorId, 16));
    }
  });
});

describe('environment detection', () => {
  it('reads OS and browser from the user agent', () => {
    const edge = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
    expect(detectOs(edge)).toBe('Windows 10/11');
    expect(detectBrowser(edge)).toBe('Microsoft Edge 131');
    expect(detectOs('Mozilla/5.0 (X11; Linux x86_64) Firefox/133.0')).toBe('Linux');
    expect(detectBrowser('Mozilla/5.0 (X11; Linux x86_64) Gecko/20100101 Firefox/133.0')).toBe('Firefox 133');
    expect(detectBrowser('', [{ brand: 'Not_A Brand', version: '8' }, { brand: 'Chromium', version: '131' }, { brand: 'Google Chrome', version: '131' }])).toBe('Google Chrome 131');
  });
});
