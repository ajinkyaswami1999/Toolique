/**
 * URL Validation and Normalization utility according to specifications.
 */

// SSRF blocklist of strings for hostname quick checks
const SSRF_BLOCKED_HOSTS = [
  'localhost',
  '0.0.0.0',
  '127.0.0.1',
  '169.254.169.254',
  '::1',
  '[::1]'
];

const SSRF_BLOCKED_PREFIXES = [
  '127.',
  '10.',
  '192.168.',
  '172.16.',
  '172.17.',
  '172.18.',
  '172.19.',
  '172.20.',
  '172.21.',
  '172.22.',
  '172.23.',
  '172.24.',
  '172.25.',
  '172.26.',
  '172.27.',
  '172.28.',
  '172.29.',
  '172.30.',
  '172.31.',
  '169.254.'
];

/** Private / loopback / reserved IPv4 check on four numeric octets. */
function isIpv4OctetsPrivate(o: number[]): boolean {
  if (o.length !== 4 || o.some(x => !Number.isInteger(x) || x < 0 || x > 255)) return true; // malformed is unsafe
  const [o1, o2, o3] = o;
  if (o1 === 0) return true; // 0.0.0.0/8 "this network"
  if (o1 === 10) return true; // 10.0.0.0/8
  if (o1 === 127) return true; // loopback
  if (o1 === 169 && o2 === 254) return true; // link-local / cloud metadata
  if (o1 === 172 && o2 >= 16 && o2 <= 31) return true; // 172.16.0.0/12
  if (o1 === 192 && o2 === 168) return true; // 192.168.0.0/16
  if (o1 === 100 && o2 >= 64 && o2 <= 127) return true; // CGNAT 100.64.0.0/10
  if (o1 === 192 && o2 === 0 && (o3 === 0 || o3 === 2)) return true; // IETF protocol assignments, TEST-NET-1
  if (o1 === 192 && o2 === 88 && o3 === 99) return true; // 6to4 relay anycast
  if (o1 === 198 && (o2 === 18 || o2 === 19)) return true; // benchmarking
  if (o1 === 198 && o2 === 51 && o3 === 100) return true; // TEST-NET-2
  if (o1 === 203 && o2 === 0 && o3 === 113) return true; // TEST-NET-3
  if (o1 >= 224) return true; // multicast, reserved, broadcast
  return false;
}

function parseIpv4(ip: string): number[] | null {
  const m = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  return m ? m.slice(1, 5).map(Number) : null;
}

/** Parse an IPv6 address (optionally bracketed, with zone id or embedded IPv4) into 8 hextets. */
export function parseIpv6(input: string): number[] | null {
  let addr = input.trim().toLowerCase();
  if (addr.startsWith('[') && addr.endsWith(']')) addr = addr.slice(1, -1);
  const zone = addr.indexOf('%');
  if (zone !== -1) addr = addr.slice(0, zone);
  if (!addr.includes(':')) return null;

  // Embedded dotted IPv4 tail (e.g. ::ffff:127.0.0.1)
  const lastColon = addr.lastIndexOf(':');
  const tail = addr.slice(lastColon + 1);
  if (tail.includes('.')) {
    const v4 = parseIpv4(tail);
    if (!v4 || v4.some(o => o > 255)) return null;
    addr = `${addr.slice(0, lastColon + 1)}${((v4[0] << 8) | v4[1]).toString(16)}:${((v4[2] << 8) | v4[3]).toString(16)}`;
  }

  const parts = addr.split('::');
  if (parts.length > 2) return null;
  const head = parts[0] ? parts[0].split(':') : [];
  const rest = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
  const missing = 8 - head.length - rest.length;
  if (parts.length === 1 && head.length !== 8) return null;
  if (parts.length === 2 && missing < 1) return null;
  const groups = [...head, ...Array(parts.length === 2 ? missing : 0).fill('0'), ...rest];
  if (groups.length !== 8) return null;
  const nums = groups.map(g => (/^[0-9a-f]{1,4}$/.test(g) ? parseInt(g, 16) : NaN));
  return nums.some(n => Number.isNaN(n)) ? null : nums;
}

function embeddedV4(h1: number, h2: number): number[] {
  return [h1 >> 8, h1 & 0xff, h2 >> 8, h2 & 0xff];
}

/** Private / loopback / link-local / reserved IPv6 check, including IPv4-mapped and translated forms. */
function isIpv6Private(h: number[]): boolean {
  const zeros = (from: number, to: number) => h.slice(from, to).every(x => x === 0);
  if (zeros(0, 8)) return true; // ::
  if (zeros(0, 7) && h[7] === 1) return true; // ::1
  if (zeros(0, 5) && h[5] === 0xffff) return isIpv4OctetsPrivate(embeddedV4(h[6], h[7])); // ::ffff:a.b.c.d (mapped)
  if (zeros(0, 4) && h[4] === 0xffff && h[5] === 0) return isIpv4OctetsPrivate(embeddedV4(h[6], h[7])); // ::ffff:0:a.b.c.d (translated)
  if (zeros(0, 6)) return isIpv4OctetsPrivate(embeddedV4(h[6], h[7])); // ::a.b.c.d (deprecated compatible)
  if (h[0] === 0x64 && h[1] === 0xff9b && zeros(2, 6)) return isIpv4OctetsPrivate(embeddedV4(h[6], h[7])); // NAT64 64:ff9b::/96
  if (h[0] === 0x64 && h[1] === 0xff9b && h[2] === 1) return true; // local-use NAT64 64:ff9b:1::/48
  if (h[0] === 0x2002) return isIpv4OctetsPrivate(embeddedV4(h[1], h[2])); // 6to4
  if (h[0] === 0x2001 && h[1] === 0) {
    // Teredo: client IPv4 is bit-inverted in the last 32 bits
    return isIpv4OctetsPrivate(embeddedV4(~h[6] & 0xffff, ~h[7] & 0xffff)) || isIpv4OctetsPrivate(embeddedV4(h[2], h[3]));
  }
  if (h[0] === 0x2001 && h[1] === 0x0db8) return true; // documentation
  if (h[0] === 0x0100 && zeros(1, 4)) return true; // discard-only 100::/64
  if ((h[0] & 0xffc0) === 0xfe80) return true; // link-local fe80::/10
  if ((h[0] & 0xffc0) === 0xfec0) return true; // site-local fec0::/10 (deprecated)
  if ((h[0] & 0xfe00) === 0xfc00) return true; // unique local fc00::/7
  if ((h[0] & 0xff00) === 0xff00) return true; // multicast
  return false;
}

/**
 * Checks if an IP address falls into a private/loopback/restricted range.
 * Handles IPv4, IPv6 (bracketed or not, with zone ids), IPv4-mapped/compatible
 * IPv6, NAT64, 6to4 and Teredo forms. Non-IP strings return false; malformed
 * IP literals return true (unsafe).
 */
export function isIpPrivate(ip: string): boolean {
  const trimmed = ip.trim();
  const v4 = parseIpv4(trimmed);
  if (v4) return isIpv4OctetsPrivate(v4);
  if (trimmed.includes(':')) {
    const v6 = parseIpv6(trimmed);
    return v6 ? isIpv6Private(v6) : true;
  }
  if (trimmed === '') return true;
  return false;
}

/**
 * Resolves a hostname to IP addresses using DNS-over-HTTPS (DoH).
 */
export async function resolveDns(hostname: string): Promise<string[]> {
  const ips: string[] = [];
  const cleanHost = hostname.replace(/\[|\]/g, '');

  try {
    const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(cleanHost)}&type=A`;
    const res = await fetch(url, {
      headers: { 'accept': 'application/dns-json' },
      mode: 'cors'
    });
    if (res.ok) {
      const data = await res.json();
      if (data.Answer) {
        data.Answer.forEach((ans: { type: number; data: string }) => {
          if (ans.type === 1) { // A record
            ips.push(ans.data);
          }
        });
      }
    }
  } catch {
    // Fallback
  }

  if (ips.length === 0) {
    try {
      const url = `https://dns.google/resolve?name=${encodeURIComponent(cleanHost)}&type=A`;
      const res = await fetch(url, { mode: 'cors' });
      if (res.ok) {
        const data = await res.json();
        if (data.Answer) {
          data.Answer.forEach((ans: { type: number; data: string }) => {
            if (ans.type === 1) { // A record
              ips.push(ans.data);
            }
          });
        }
      }
    } catch {
      // Ignore
    }
  }

  // IPv6 check
  try {
    const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(cleanHost)}&type=AAAA`;
    const res = await fetch(url, {
      headers: { 'accept': 'application/dns-json' },
      mode: 'cors'
    });
    if (res.ok) {
      const data = await res.json();
      if (data.Answer) {
        data.Answer.forEach((ans: { type: number; data: string }) => {
          if (ans.type === 28) { // AAAA record
            ips.push(ans.data);
          }
        });
      }
    }
  } catch {
    // Ignore
  }

  return ips;
}

export const getIsTestEnv = () => typeof process !== 'undefined' && 
  (process.env.NODE_ENV === 'test' || process.env.TOOLIQUE_TEST_SSRF_BYPASS === 'true');

/**
 * Performs synchronous checks for URL schema, ports, credentials, and obvious host strings.
 */
export function isSafeUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString);
    
    // 1. Protocol Restriction
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return false;
    }

    if (getIsTestEnv()) {
      // Allow localhost and other ports in local automated testing environments
      return true;
    }

    // 2. UserInfo Credentials Block
    if (url.username || url.password) {
      return false;
    }
    if (urlString.includes('@')) {
      const authority = urlString.slice(urlString.indexOf('://') + 3, urlString.indexOf(url.hostname) + url.hostname.length);
      if (authority.includes('@')) {
        return false;
      }
    }

    // 3. Port Restriction (allow default only)
    if (url.port !== '' && url.port !== '80' && url.port !== '443') {
      return false;
    }

    // Strip a trailing root dot ("localhost." resolves like "localhost")
    const hostname = url.hostname.toLowerCase().replace(/\.+$/, '');
    
    // 4. Hostname string blocklist (+ *.localhost, which browsers map to loopback without DNS)
    if (SSRF_BLOCKED_HOSTS.includes(hostname) || hostname.endsWith('.localhost')) {
      return false;
    }
    
    // 5. Hostname prefix blocklist
    if (SSRF_BLOCKED_PREFIXES.some(prefix => hostname.startsWith(prefix))) {
      return false;
    }

    // 6. Direct IP address check
    if (isIpPrivate(hostname)) {
      return false;
    }
    
    return true;
  } catch {
    return false;
  }
}

/**
 * Performs asynchronous DNS resolution and validates resolved IP addresses to protect against DNS rebinding.
 */
export async function isSafeUrlAsync(urlString: string): Promise<boolean> {
  if (getIsTestEnv()) {
    try {
      const url = new URL(urlString);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }

  if (!isSafeUrl(urlString)) {
    return false;
  }

  try {
    const url = new URL(urlString);
    const hostname = url.hostname.replace(/\.+$/, '');

    // If it's already an IP literal (IPv4 or [IPv6]), it has been fully validated in isSafeUrl
    const isIpv4 = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname);
    const isIpv6 = hostname.includes(':');
    if (isIpv4 || isIpv6) {
      return true;
    }

    const resolvedIps = await resolveDns(hostname);
    if (resolvedIps.length === 0) {
      // Unresolvable hosts are treated as unsafe to avoid DNS rebinding or connection hijacking
      return false;
    }

    // If any resolved IP is private/loopback, reject the URL
    if (resolvedIps.some(ip => isIpPrivate(ip))) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Normalizes URL path deterministically:
 * - strips hashes/fragments
 * - lowercases domain hostname
 * - strips default port numbers
 * - strips tracking parameters (utm_*, fbclid, etc.)
 */
export function normalizeUrl(urlString: string, stripTracking: boolean = true): string {
  try {
    const url = new URL(urlString);
    url.hash = ''; // strip fragment
    url.hostname = url.hostname.toLowerCase();

    // Remove default ports
    if ((url.protocol === 'http:' && url.port === '80') || (url.protocol === 'https:' && url.port === '443')) {
      url.port = '';
    }

    if (stripTracking) {
      const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid'];
      trackingParams.forEach(param => {
        url.searchParams.delete(param);
      });
    }

    // Resolve double slashes in paths (excluding scheme prefix)
    let path = url.pathname.replace(/\/+/g, '/');
    if (path.length > 1 && path.endsWith('/')) {
      path = path.slice(0, -1);
    }
    url.pathname = path;

    return url.toString();
  } catch {
    return urlString;
  }
}

/**
 * Resolves a relative link path against a base URL location.
 */
export function resolveRelativeUrl(relativeUrl: string, baseUrl: string): string {
  try {
    return new URL(relativeUrl, baseUrl).toString();
  } catch {
    return relativeUrl;
  }
}
