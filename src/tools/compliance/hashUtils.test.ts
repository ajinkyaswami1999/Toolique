import { describe, it, expect } from 'vitest';
import { classifySha256, describeSha256, sha256Hex, EMPTY_SHA256 } from './hashUtils';

describe('hash utils', () => {
  it('empty input hash constant is correct', async () => {
    expect(await sha256Hex(new Uint8Array())).toBe(EMPTY_SHA256);
  });
  it('classifies values', () => {
    expect(classifySha256('')).toBe('missing');
    expect(classifySha256('abc')).toBe('invalid');
    expect(classifySha256(EMPTY_SHA256)).toBe('empty_input');
    expect(classifySha256('a'.repeat(64))).toBe('ok');
    expect(describeSha256('')).toBe('NOT COMPUTED');
    expect(describeSha256(EMPTY_SHA256)).toContain('EMPTY');
  });
});
