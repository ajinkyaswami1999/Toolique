/**
 * NPS tax deductions and exit rules.
 *
 * Deductions (Income-tax Act 1961 sections, carried into the Income-tax Act 2025):
 * - 80CCD(1): employee's own contribution — counts within the common ₹1,50,000 limit of 80C/80CCC/80CCD(1),
 *   and for employees is limited to 10% of basic + DA (20% of gross income for self-employed). Old regime only.
 * - 80CCD(1B): additional ₹50,000 for own Tier-I contribution, over and above ₹1.5 lakh. Old regime only.
 * - 80CCD(2): employer's contribution — up to 14% of basic + DA in the new regime (all employers, from
 *   FY 2024-25) and in the old regime for government employers; 10% for other employers in the old regime.
 *
 * Exit (PFRDA (Exits and Withdrawals under NPS) Regulations, as amended in December 2025):
 * - Non-government subscribers (corporate / all-citizen): at normal exit at least 20% of the corpus must
 *   buy an annuity; up to 80% may be withdrawn as lump sum.
 * - Government-sector subscribers: at least 40% annuity, up to 60% lump sum.
 * - Premature exit: at least 80% annuity.
 * - Small corpus thresholds allow full withdrawal — check the current PFRDA circular.
 * - Lump sum up to 60% of the corpus is tax-free u/s 10(12A); verify the tax treatment of any withdrawal
 *   beyond 60%.
 */

export type NpsSubscriber = 'government' | 'corporate' | 'citizen';
export type NpsExit = 'normal' | 'premature' | 'death';
export type NpsRegime = 'new' | 'old';

export const SEC_80C_LIMIT = 150000;
export const SEC_80CCD1B_LIMIT = 50000;
export const NPS_TAX_FREE_LUMPSUM_PCT = 60;

export function minAnnuityPercent(subscriber: NpsSubscriber, exit: NpsExit): number {
  if (exit === 'death') return 0;
  if (exit === 'premature') return 80;
  return subscriber === 'government' ? 40 : 20;
}

export function employerDeductionLimitPct(subscriber: NpsSubscriber, regime: NpsRegime): number {
  if (subscriber === 'citizen') return 0;
  if (regime === 'new') return 14;
  return subscriber === 'government' ? 14 : 10;
}

export interface NpsDeductionInput {
  regime: NpsRegime;
  subscriber: NpsSubscriber;
  /** Employee's own annual Tier-I contribution. */
  employeeContribution: number;
  /** Employer's annual contribution. */
  employerContribution: number;
  /** Annual basic + DA (for the 80CCD(2) limit). */
  basicPlusDa: number;
  /** Other investments already claimed under 80C/80CCC (PF, ELSS, LIC…). */
  other80C?: number;
}

export interface NpsDeductionResult {
  deduction80ccd1: number;
  deduction80ccd1b: number;
  deduction80ccd2: number;
  total: number;
  employerLimitPct: number;
}

export function npsDeductions(input: NpsDeductionInput): NpsDeductionResult {
  const emp = Math.max(0, input.employeeContribution || 0);
  const employer = Math.max(0, input.employerContribution || 0);
  const employerLimitPct = employerDeductionLimitPct(input.subscriber, input.regime);
  const deduction80ccd2 = Math.min(employer, (Math.max(0, input.basicPlusDa || 0) * employerLimitPct) / 100);

  let deduction80ccd1 = 0;
  let deduction80ccd1b = 0;
  if (input.regime === 'old') {
    // Use 80CCD(1B) first (it is exclusive to NPS), then any room left in the ₹1.5 lakh pool.
    deduction80ccd1b = Math.min(emp, SEC_80CCD1B_LIMIT);
    const room80c = Math.max(0, SEC_80C_LIMIT - Math.max(0, input.other80C || 0));
    // 80CCD(1) is also limited to 10% of salary (basic + DA) for employees.
    const salaryCap = input.subscriber === 'citizen' ? Infinity : (Math.max(0, input.basicPlusDa || 0) * 10) / 100;
    deduction80ccd1 = Math.min(emp - deduction80ccd1b, room80c, salaryCap);
  }
  return {
    deduction80ccd1,
    deduction80ccd1b,
    deduction80ccd2,
    total: deduction80ccd1 + deduction80ccd1b + deduction80ccd2,
    employerLimitPct,
  };
}
