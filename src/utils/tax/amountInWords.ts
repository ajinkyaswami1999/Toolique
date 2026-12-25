/**
 * Indian-system amount in words (lakh / crore) with paise, e.g.
 * 12345678.5 → "INR One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight Rupees and Fifty Paise Only".
 */

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function belowHundred(n: number): string {
  if (n < 20) return ONES[n];
  return [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join(' ');
}

function belowThousand(n: number): string {
  const parts: string[] = [];
  if (n >= 100) parts.push(`${ONES[Math.floor(n / 100)]} Hundred`);
  if (n % 100) parts.push(belowHundred(n % 100));
  return parts.join(' ');
}

/** Whole number in Indian words (no currency), e.g. 150000 → "One Lakh Fifty Thousand". */
export function integerToIndianWords(value: number): string {
  let n = Math.floor(Math.abs(value));
  if (n === 0) return 'Zero';
  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  if (crore > 0) parts.push(`${integerToIndianWords(crore)} Crore`);
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  if (lakh > 0) parts.push(`${belowHundred(lakh)} Lakh`);
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (thousand > 0) parts.push(`${belowHundred(thousand)} Thousand`);
  if (n > 0) parts.push(belowThousand(n));
  return parts.join(' ');
}

export function numberToIndianWords(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'INR Zero Rupees Only';
  // Work in whole paise to avoid floating-point artefacts (e.g. 1.999 → ₹2.00, not "100 paise").
  const totalPaise = Math.round(amount * 100);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;
  if (rupees === 0 && paise === 0) return 'INR Zero Rupees Only';
  const parts: string[] = [];
  if (rupees > 0) parts.push(`${integerToIndianWords(rupees)} ${rupees === 1 ? 'Rupee' : 'Rupees'}`);
  if (paise > 0) parts.push(`${belowHundred(paise)} Paise`);
  return `INR ${parts.join(' and ')} Only`;
}

/**
 * GST invoice number rule (CGST Rule 46(b)): consecutive serial number, at most 16 characters, using
 * letters, digits, hyphen "-" and slash "/" only, unique for the financial year.
 * Returns an error message, or null when valid.
 */
export const GST_INVOICE_NO_MAX = 16;

export function validateGstInvoiceNumber(value: string): string | null {
  const v = value.trim();
  if (!v) return 'Invoice number is required.';
  if (v.length > GST_INVOICE_NO_MAX) return `GST invoice numbers can be at most ${GST_INVOICE_NO_MAX} characters (currently ${v.length}).`;
  if (!/^[A-Za-z0-9/-]+$/.test(v)) return 'Use only letters, digits, hyphen (-) and slash (/).';
  return null;
}
