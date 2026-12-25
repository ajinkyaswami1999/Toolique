/**
 * GST rate slabs.
 *
 * GST 2.0 (56th GST Council meeting; rates effective 22 Sep 2025): the main slabs are 0%, 5% and 18%,
 * with a 40% "demerit" rate for luxury/sin goods. Special rates continue for gold, silver & jewellery
 * (3%) and cut/rough diamonds & precious stones (0.25%). The old 12% and 28% slabs were removed for
 * almost all goods and services and are kept here only for invoices dated before 22 Sep 2025.
 */

export const GST_RATES_EFFECTIVE = '22 Sep 2025';

export const GST_MAIN_SLABS = [0, 5, 18, 40] as const;

export const GST_SPECIAL_SLABS: { rate: number; label: string }[] = [
  { rate: 3, label: 'Gold, silver & jewellery' },
  { rate: 0.25, label: 'Rough/cut diamonds & precious stones' },
];

export const GST_LEGACY_SLABS: { rate: number; label: string }[] = [
  { rate: 12, label: 'Legacy (before 22 Sep 2025)' },
  { rate: 28, label: 'Legacy (before 22 Sep 2025)' },
];

/** All selectable rates, current first. */
export const GST_ALL_RATES: number[] = [
  ...GST_MAIN_SLABS,
  ...GST_SPECIAL_SLABS.map((s) => s.rate),
  ...GST_LEGACY_SLABS.map((s) => s.rate),
];

export function isLegacyGstRate(rate: number): boolean {
  return GST_LEGACY_SLABS.some((s) => s.rate === rate);
}

/** Half of the GST rate, formatted for CGST/SGST labels (e.g. 18 → "9", 5 → "2.5", 0.25 → "0.125"). */
export function halfRateLabel(rate: number): string {
  return String(Number((rate / 2).toFixed(3)));
}
