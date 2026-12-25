/**
 * Insured Declared Value (IDV) depreciation for motor own-damage insurance — schedule from the
 * erstwhile India Motor Tariff, still followed by insurers under IRDAI. IDV = ex-showroom price
 * (+ fitted accessories) less this depreciation. Beyond 5 years IDV is agreed between insurer and owner.
 */

export interface IdvBand {
  maxMonths: number;
  pct: number;
  label: string;
}

export const IDV_SCHEDULE: IdvBand[] = [
  { maxMonths: 6, pct: 5, label: 'Not exceeding 6 months' },
  { maxMonths: 12, pct: 15, label: '6 months – 1 year' },
  { maxMonths: 24, pct: 20, label: '1 – 2 years' },
  { maxMonths: 36, pct: 30, label: '2 – 3 years' },
  { maxMonths: 48, pct: 40, label: '3 – 4 years' },
  { maxMonths: 60, pct: 50, label: '4 – 5 years' },
];

export interface IdvResult {
  /** Depreciation %, or null when the vehicle is older than 5 years (IDV is negotiated). */
  depreciationPct: number | null;
  idv: number | null;
  band: string;
}

export function insuranceIdv(exShowroomPrice: number, ageMonths: number): IdvResult {
  const price = Math.max(0, exShowroomPrice || 0);
  const age = Math.max(0, ageMonths || 0);
  const band = IDV_SCHEDULE.find((b) => age <= b.maxMonths);
  if (!band) return { depreciationPct: null, idv: null, band: 'Above 5 years — IDV mutually agreed with the insurer' };
  return { depreciationPct: band.pct, idv: Math.round(price * (1 - band.pct / 100)), band: band.label };
}
