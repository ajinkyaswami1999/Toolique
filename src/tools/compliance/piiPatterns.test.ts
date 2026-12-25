import { describe, it, expect } from 'vitest';
import { findIndianPII, applyMasks, defaultMask, verhoeffValid, luhnValid, isValidAadhaar, maskAadhaar, maskSixteen } from './piiPatterns';

const mask = (t: string) => applyMasks(t, findIndianPII(t), defaultMask);

describe('checksums', () => {
  it('verhoeff', () => {
    expect(verhoeffValid('234567890124')).toBe(true);
    expect(isValidAadhaar('234567890124')).toBe(true);
    expect(isValidAadhaar('234567890125')).toBe(false);
    expect(isValidAadhaar('134567890124')).toBe(false);
  });
  it('luhn', () => {
    expect(luhnValid('4111111111111111')).toBe(true);
    expect(luhnValid('4111111111111112')).toBe(false);
  });
});

describe('masking order', () => {
  it('masks a spaced card number fully, not as Aadhaar', () => {
    const r = findIndianPII('card 4111 1111 1111 1111 end');
    expect(r).toHaveLength(1);
    expect(r[0].type).toBe('card');
    expect(mask('card 4111 1111 1111 1111 end')).toBe('card XXXX XXXX XXXX 1111 end');
  });

  it('masks Aadhaar to last 4', () => {
    expect(mask('Aadhaar 2345 6789 0124.')).toBe('Aadhaar XXXX XXXX 0124.');
    expect(mask('"234567890124"')).toBe('"XXXX XXXX 0124"');
  });

  it('detects a 16-digit VID that is not Luhn valid', () => {
    // build a Verhoeff-valid 16 digit number that fails Luhn
    let vid = '';
    for (let base = 912345678901234; base < 912345678901334 && !vid; base++) {
      for (let d = 0; d <= 9; d++) {
        const cand = `${base}${d}`;
        if (verhoeffValid(cand) && !luhnValid(cand)) { vid = cand; break; }
      }
    }
    const r = findIndianPII(`VID ${vid}`);
    expect(r[0].type).toBe('vid');
    expect(maskSixteen(vid)).toBe(`XXXX XXXX XXXX ${vid.slice(-4)}`);
  });

  it('does not match Aadhaar inside a longer number', () => {
    expect(findIndianPII('id 12345678901234567890123').filter((m) => m.type === 'aadhaar')).toHaveLength(0);
  });

  it('masks phones, PAN and email', () => {
    const out = mask('PAN ABCDE1234F phone +91 98765 43210 mail a.b@example.com');
    expect(out).toContain('ABXXXXXX4F');
    expect(out).toContain('XXXXXX3210');
    expect(out).toContain('a***b@example.com');
  });

  it('maskAadhaar helper', () => {
    expect(maskAadhaar('234567890124', '*', '-')).toBe('****-****-0124');
  });
});
