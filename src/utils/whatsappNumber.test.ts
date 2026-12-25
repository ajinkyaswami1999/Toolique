import { describe, expect, it } from 'vitest';
import { normalizeWhatsAppNumber } from './whatsappNumber';

const ok = (digits: string) => ({ ok: true, digits });

describe('normalizeWhatsAppNumber', () => {
  it('handles Indian numbers in common formats', () => {
    expect(normalizeWhatsAppNumber('91', '98765 43210')).toEqual(ok('919876543210'));
    expect(normalizeWhatsAppNumber('91', '098765-43210')).toEqual(ok('919876543210'));
    expect(normalizeWhatsAppNumber('91', '91 98765 43210')).toEqual(ok('919876543210'));
    expect(normalizeWhatsAppNumber('91', '+91 98765 43210')).toEqual(ok('919876543210'));
    expect(normalizeWhatsAppNumber('91', '0091 9876543210')).toEqual(ok('919876543210'));
    expect(normalizeWhatsAppNumber('+91', '(987) 654-3210')).toEqual(ok('919876543210'));
  });

  it('rejects invalid Indian mobiles', () => {
    expect(normalizeWhatsAppNumber('91', '5876543210').ok).toBe(false); // starts with 5
    expect(normalizeWhatsAppNumber('91', '987654321').ok).toBe(false); // 9 digits
    expect(normalizeWhatsAppNumber('91', '+91 12345 67890').ok).toBe(false);
    expect(normalizeWhatsAppNumber('91', '').ok).toBe(false);
  });

  it('handles other countries', () => {
    expect(normalizeWhatsAppNumber('44', '07700 900123')).toEqual(ok('447700900123'));
    expect(normalizeWhatsAppNumber('1', '(415) 555-2671')).toEqual(ok('14155552671'));
    expect(normalizeWhatsAppNumber('91', '+1 415 555 2671')).toEqual(ok('14155552671'));
    expect(normalizeWhatsAppNumber('44', '12').ok).toBe(false);
  });
});
