import { describe, it, expect, afterEach } from 'vitest';
import { isIpPrivate, isSafeUrl, parseIpv6 } from './url';

describe('isIpPrivate', () => {
  it.each([
    '127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254', '0.0.0.0', '100.64.0.1',
    '224.0.0.1', '255.255.255.255',
    '::1', '[::1]', '::', '0:0:0:0:0:0:0:1', 'fe80::1', 'fe80::1%eth0', 'fc00::1', 'fd12:3456::1', 'ff02::1', 'fec0::1',
    '::ffff:127.0.0.1', '[::ffff:7f00:1]', '::ffff:10.0.0.1', '::ffff:c0a8:101', '::127.0.0.1', '64:ff9b::a00:1',
    '2002:7f00:1::', '2001:db8::1', 'not:an:ip::zz',
  ])('%s is private/unsafe', (ip) => {
    expect(isIpPrivate(ip)).toBe(true);
  });

  it.each(['8.8.8.8', '1.1.1.1', '172.32.0.1', '2606:4700:4700::1111', '::ffff:8.8.8.8', '[2001:4860:4860::8888]', 'example.com'])(
    '%s is public',
    (ip) => {
      expect(isIpPrivate(ip)).toBe(false);
    }
  );

  it('parses compressed IPv6 forms', () => {
    expect(parseIpv6('::ffff:1.2.3.4')).toEqual([0, 0, 0, 0, 0, 0xffff, 0x102, 0x304]);
    expect(parseIpv6('1::')).toEqual([1, 0, 0, 0, 0, 0, 0, 0]);
    expect(parseIpv6('1:2:3:4:5:6:7:8:9')).toBeNull();
  });
});

describe('isSafeUrl (production rules)', () => {
  const prev = process.env.NODE_ENV;
  afterEach(() => {
    process.env.NODE_ENV = prev;
  });

  it('blocks private, mapped and obfuscated hosts', () => {
    process.env.NODE_ENV = 'production';
    for (const u of [
      'http://localhost/', 'http://localhost./', 'http://app.localhost/', 'http://127.1/', 'http://2130706433/',
      'http://0x7f000001/', 'http://[::ffff:127.0.0.1]/', 'http://[::1]/', 'http://[fd00::1]/', 'http://169.254.169.254/latest',
      'http://user:pw@example.com/', 'http://example.com:8080/', 'ftp://example.com/', 'javascript:alert(1)',
    ]) {
      expect(isSafeUrl(u), u).toBe(false);
    }
    expect(isSafeUrl('https://example.com/page')).toBe(true);
    expect(isSafeUrl('https://[2606:4700:4700::1111]/')).toBe(true);
  });
});
