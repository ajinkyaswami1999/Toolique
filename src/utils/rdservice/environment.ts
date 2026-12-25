/** What the browser tells us about itself, for diagnostics and reports. */
export interface ClientEnvironment {
  os: string;
  browser: string;
  userAgent: string;
  origin: string;
  isSecureContext: boolean;
  hasFetch: boolean;
  hasWebUsb: boolean;
  /** Chrome's Local Network Access permission for reaching localhost, when the browser exposes it. */
  localNetworkPermission: 'granted' | 'denied' | 'prompt' | 'unsupported';
}

interface UADataLike {
  platform?: string;
  brands?: { brand: string; version: string }[];
}

export function detectOs(userAgent: string, uaPlatform?: string): string {
  const p = (uaPlatform || '').toLowerCase();
  if (p === 'windows' || /windows nt/i.test(userAgent)) {
    // User-Agent strings report Windows 11 as "NT 10.0", so the two cannot be told apart here.
    return 'Windows 10/11';
  }
  if (p === 'android' || /android/i.test(userAgent)) return 'Android';
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'iOS';
  if (p === 'macos' || /mac os x/i.test(userAgent)) return 'macOS';
  if (p === 'chrome os' || /cros/i.test(userAgent)) return 'ChromeOS';
  if (p === 'linux' || /linux/i.test(userAgent)) return 'Linux';
  return uaPlatform || 'Unknown OS';
}

export function detectBrowser(userAgent: string, brands?: { brand: string; version: string }[]): string {
  const real = brands?.find((b) => !/not.?a.?brand|chromium/i.test(b.brand));
  if (real) return `${real.brand} ${real.version}`;
  const rules: [RegExp, string][] = [
    [/Edg\/(\d+)/, 'Microsoft Edge'],
    [/OPR\/(\d+)/, 'Opera'],
    [/Firefox\/(\d+)/, 'Firefox'],
    [/Chrome\/(\d+)/, 'Chrome'],
    [/Version\/(\d+).*Safari/, 'Safari'],
  ];
  for (const [re, name] of rules) {
    const m = userAgent.match(re);
    if (m) return `${name} ${m[1]}`;
  }
  return 'Unknown browser';
}

async function queryLocalNetworkPermission(): Promise<ClientEnvironment['localNetworkPermission']> {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) return 'unsupported';
  // Chrome has used both names for this permission; unknown names throw.
  for (const name of ['local-network-access', 'loopback-network']) {
    try {
      const status = await navigator.permissions.query({ name } as unknown as PermissionDescriptor);
      return status.state;
    } catch {
      // try the next name
    }
  }
  return 'unsupported';
}

export async function getClientEnvironment(): Promise<ClientEnvironment> {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const uaData = typeof navigator !== 'undefined'
    ? (navigator as unknown as { userAgentData?: UADataLike }).userAgentData
    : undefined;
  return {
    os: detectOs(ua, uaData?.platform),
    browser: detectBrowser(ua, uaData?.brands),
    userAgent: ua,
    origin: typeof window !== 'undefined' ? window.location.origin : '',
    isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : false,
    hasFetch: typeof fetch === 'function',
    hasWebUsb: typeof navigator !== 'undefined' && 'usb' in navigator,
    localNetworkPermission: await queryLocalNetworkPermission(),
  };
}
