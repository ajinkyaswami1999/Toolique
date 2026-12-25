/**
 * Normalise a phone number for a wa.me link. wa.me expects the full international
 * number as digits only: country code first, no "+", no leading 0 / 00.
 */
export type WhatsAppNumberResult =
  | { ok: true; digits: string }
  | { ok: false; error: string };

const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;

function validateIndian(national: string): WhatsAppNumberResult {
  if (!INDIAN_MOBILE_RE.test(national)) {
    return {
      ok: false,
      error: 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9.',
    };
  }
  return { ok: true, digits: `91${national}` };
}

export function normalizeWhatsAppNumber(countryCodeInput: string, phoneInput: string): WhatsAppNumberResult {
  const raw = phoneInput.trim();
  if (!raw) return { ok: false, error: 'Please enter a phone number.' };

  const countryCode = countryCodeInput.replace(/\D/g, '').replace(/^0+/, '');
  let digits = raw.replace(/\D/g, '');
  if (!digits) return { ok: false, error: 'Please enter a phone number.' };

  // Number typed in international form (+CC… or 00CC…): the country-code box is ignored.
  const isInternational = raw.startsWith('+') || digits.startsWith('00');
  if (isInternational) {
    digits = digits.replace(/^00/, '');
    if (digits.startsWith('91') && digits.length === 12) return validateIndian(digits.slice(2));
    if (digits.length < 8 || digits.length > 15) {
      return { ok: false, error: 'International numbers must have 8 to 15 digits including the country code.' };
    }
    return { ok: true, digits };
  }

  if (!countryCode) return { ok: false, error: 'Please enter a country code (e.g. 91 for India).' };

  if (countryCode === '91') {
    // Accept 98765 43210, 098765 43210, 91 98765 43210, 0091…
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
    return validateIndian(digits);
  }

  // Other countries: drop the national trunk prefix (leading 0s) and a repeated country code.
  digits = digits.replace(/^0+/, '');
  const full = `${countryCode}${digits}`;
  if (full.length < 8 || full.length > 15) {
    return { ok: false, error: 'Phone number looks invalid: expected 8 to 15 digits including the country code.' };
  }
  return { ok: true, digits: full };
}
