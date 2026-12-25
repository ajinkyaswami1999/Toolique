/**
 * Fixed-deposit maths and TDS on deposit interest.
 *
 * Assumptions (common Indian bank practice — e.g. SBI's published method; individual banks differ):
 * - Tenure below 6 months (< 180 days): simple interest.
 * - Tenure of 6 months or more: compounded quarterly for complete quarters; the remaining days of an
 *   incomplete quarter earn simple interest on the compounded balance.
 * - Day count: actual days / 365.
 *
 * TDS u/s 194A (FY 2025-26, Finance Act 2025): 10% when interest paid/credited by one bank in a
 * financial year exceeds ₹50,000 (₹1,00,000 for senior citizens). 20% if PAN is not furnished.
 * Form 15G/15H can avoid TDS when total income is below the taxable limit.
 */

export const FD_SIMPLE_INTEREST_BELOW_DAYS = 180;

export const DEPOSIT_TDS = {
  fyLabel: 'FY 2025-26',
  rate: 10,
  noPanRate: 20,
  thresholdGeneral: 50000,
  thresholdSenior: 100000,
} as const;

export type TenureUnit = 'days' | 'months' | 'years';

/** Converts a tenure to days by calendar arithmetic from the start date (defaults to today). */
export function tenureToDays(value: number, unit: TenureUnit, start: Date = new Date()): number {
  const v = Math.max(0, Number.isFinite(value) ? value : 0);
  if (unit === 'days') return Math.round(v);
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = new Date(s);
  if (unit === 'months') {
    const whole = Math.floor(v);
    e.setMonth(e.getMonth() + whole);
    e.setDate(e.getDate() + Math.round((v - whole) * 30));
  } else {
    const months = Math.round(v * 12);
    e.setMonth(e.getMonth() + months);
  }
  return Math.round((e.getTime() - s.getTime()) / 86400000);
}

export interface FdResult {
  maturityValue: number;
  interest: number;
  method: 'simple' | 'quarterly';
  years: number;
}

/** Cumulative (re-investment) FD maturity value. */
export function fdMaturity(principal: number, annualRatePct: number, days: number): FdResult {
  const P = Math.max(0, principal || 0);
  const r = Math.max(0, annualRatePct || 0) / 100;
  const d = Math.max(0, days || 0);
  const years = d / 365;
  if (d < FD_SIMPLE_INTEREST_BELOW_DAYS) {
    const interest = P * r * years;
    return { maturityValue: P + interest, interest, method: 'simple', years };
  }
  const quarters = Math.floor(years * 4 + 1e-9);
  const remainderYears = years - quarters / 4;
  const compounded = P * Math.pow(1 + r / 4, quarters);
  const maturityValue = compounded * (1 + r * remainderYears);
  return { maturityValue, interest: maturityValue - P, method: 'quarterly', years };
}

/** Non-cumulative FD: total periodic interest paid out over the tenure (simple interest). */
export function fdPayoutInterest(principal: number, annualRatePct: number, days: number): number {
  return Math.max(0, principal || 0) * (Math.max(0, annualRatePct || 0) / 100) * (Math.max(0, days || 0) / 365);
}

/**
 * Rough interest earned per financial year, used for the TDS estimate. For tenures under a year the
 * whole interest falls in (at most) one FY, so it is not annualised upward.
 */
export function averageInterestPerYear(totalInterest: number, years: number): number {
  if (!(years > 0)) return 0;
  return years >= 1 ? totalInterest / years : totalInterest;
}

export function depositTdsThreshold(senior: boolean): number {
  return senior ? DEPOSIT_TDS.thresholdSenior : DEPOSIT_TDS.thresholdGeneral;
}

/** Estimated TDS on the interest a single bank pays in one FY. */
export function estimateDepositTds(interestInFy: number, senior: boolean, panAvailable = true): number {
  if (!(interestInFy > depositTdsThreshold(senior))) return 0;
  const rate = panAvailable ? DEPOSIT_TDS.rate : DEPOSIT_TDS.noPanRate;
  return (interestInFy * rate) / 100;
}
