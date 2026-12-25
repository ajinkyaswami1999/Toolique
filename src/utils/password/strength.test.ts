import { describe, it, expect } from 'vitest';
import { estimateTypedPasswordBits, generatedPasswordBits, passphraseBits, rateBits, secureRandomInt } from './strength';

describe('password strength', () => {
  it('generated entropy is log2(charset^length)', () => {
    expect(generatedPasswordBits({ length: 16, charsetSize: 94 })).toBeCloseTo(16 * Math.log2(94), 6);
    expect(generatedPasswordBits({ length: 8, charsetSize: 10 })).toBeCloseTo(8 * Math.log2(10), 6);
    expect(passphraseBits({ wordCount: 4, wordlistSize: 7776 })).toBeCloseTo(4 * Math.log2(7776), 6);
  });

  it('typed passwords: common/patterned ones score low, random ones high', () => {
    expect(rateBits(estimateTypedPasswordBits('password')).score).toBe(1);
    expect(rateBits(estimateTypedPasswordBits('P@ssw0rd')).score).toBe(1);
    expect(rateBits(estimateTypedPasswordBits('aaaaaaaaaaaaaaaa')).score).toBe(1);
    expect(rateBits(estimateTypedPasswordBits('abcdefghij123456')).score).toBeLessThanOrEqual(2);
    expect(estimateTypedPasswordBits('India2024!')).toBeLessThan(50);
    expect(rateBits(estimateTypedPasswordBits('q7#Lm2$vR9!xT4@w')).score).toBeGreaterThanOrEqual(4);
  });

  it('secureRandomInt stays in range and is roughly uniform', () => {
    const counts = [0, 0, 0];
    for (let i = 0; i < 3000; i++) {
      const v = secureRandomInt(0, 3);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(3);
      counts[v]++;
    }
    counts.forEach((c) => expect(c).toBeGreaterThan(800));
  });
});
