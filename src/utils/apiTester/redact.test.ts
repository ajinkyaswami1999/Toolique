import { describe, it, expect } from 'vitest';
import { redactRequest, redactUrl, listOutgoingSecrets, REDACTED } from './redact';

describe('API tester redaction', () => {
  it('redacts auth fields, sensitive headers, params and JSON keys', () => {
    const out = redactRequest({
      url: 'https://api.example.com/v1?access_token=abc&page=2',
      headers: [
        { key: 'Authorization', value: 'Bearer xyz' },
        { key: 'X-Api-Key', value: 'k' },
        { key: 'Accept', value: 'application/json' },
      ],
      queryParams: [{ key: 'api_key', value: 'secret' }],
      bodyJson: '{"user":"a","password":"p","nested":{"client_secret":"s"}}',
      authBearer: 'tok',
      authBasicPass: 'pw',
      authApiKeyValue: 'v',
    });
    expect(out.url).toBe(`https://api.example.com/v1?access_token=${encodeURIComponent(REDACTED)}&page=2`);
    expect(out.headers?.map((h) => h.value)).toEqual([REDACTED, REDACTED, 'application/json']);
    expect(out.queryParams?.[0].value).toBe(REDACTED);
    expect(JSON.parse(out.bodyJson!)).toEqual({ user: 'a', password: REDACTED, nested: { client_secret: REDACTED } });
    expect(out.authBearer).toBe('');
    expect(out.authBasicPass).toBe('');
    expect(out.authApiKeyValue).toBe('');
  });

  it('handles template URLs and lists outgoing secrets', () => {
    expect(redactUrl('{{base}}/x?token=1&a=2')).toBe(`{{base}}/x?token=${REDACTED}&a=2`);
    expect(listOutgoingSecrets({ Authorization: 'Bearer x', Accept: '*/*' }, 'https://a.com/?api_key=1')).toEqual([
      'Authorization',
      '?api_key=',
    ]);
  });
});
