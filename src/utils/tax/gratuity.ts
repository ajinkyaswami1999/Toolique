/**
 * Gratuity estimate for private-sector employees in India.
 *
 * Covered by the Payment of Gratuity Act, 1972 (now subsumed in the Code on Social Security, 2020):
 *   gratuity = 15/26 × last drawn monthly wages (basic + DA) × years of service,
 *   where a final part-year of MORE than six months counts as a full year.
 *   Statutory ceiling: ₹20,00,000 (s.4(3)).
 * Not covered by the Act:
 *   gratuity = 15/30 × average monthly salary (last 10 months) × COMPLETED years of service.
 *
 * Income-tax exemption u/s 10(10) (private employees): the least of actual gratuity, ₹20,00,000 and the
 * formula amount above. Anything above that (e.g. an employer paying more than the ceiling) is taxable.
 */

export const GRATUITY_CEILING = 2000000;
export const GRATUITY_TAX_EXEMPT_LIMIT = 2000000;
export const GRATUITY_MIN_YEARS = 5;

export interface GratuityInput {
  /** Last drawn monthly basic + DA (covered) or 10-month average salary (not covered). */
  monthlyWages: number;
  years: number;
  /** Extra months beyond whole years (0-11). */
  months?: number;
  covered: boolean;
}

export interface GratuityResult {
  /** Years of service counted in the formula. */
  countedYears: number;
  /** Divisor used: 26 (covered) or 30 (not covered). */
  divisor: 26 | 30;
  /** Formula amount before the statutory ceiling. */
  formulaAmount: number;
  /** Amount payable under the Act (capped at the ceiling for covered employees). */
  statutoryAmount: number;
  cappedByCeiling: boolean;
  taxExempt: number;
  /** Taxable part of the statutory amount (normally 0). */
  taxable: number;
  meetsFiveYearRule: boolean;
}

export function countedServiceYears(years: number, months: number, covered: boolean): number {
  const y = Math.max(0, Math.floor(years || 0));
  const m = Math.min(11, Math.max(0, Math.floor(months || 0)));
  if (!covered) return y;
  return y + (m > 6 ? 1 : 0);
}

export function computeGratuity({ monthlyWages, years, months = 0, covered }: GratuityInput): GratuityResult {
  const wages = Math.max(0, monthlyWages || 0);
  const countedYears = countedServiceYears(years, months, covered);
  const divisor = covered ? 26 : 30;
  const formulaAmount = Math.round((15 * wages * countedYears) / divisor);
  const statutoryAmount = covered ? Math.min(formulaAmount, GRATUITY_CEILING) : formulaAmount;
  const taxExempt = Math.min(statutoryAmount, GRATUITY_TAX_EXEMPT_LIMIT, formulaAmount);
  const totalMonths = Math.max(0, Math.floor(years || 0)) * 12 + Math.max(0, Math.floor(months || 0));
  return {
    countedYears,
    divisor,
    formulaAmount,
    statutoryAmount,
    cappedByCeiling: covered && formulaAmount > GRATUITY_CEILING,
    taxExempt,
    taxable: Math.max(0, statutoryAmount - taxExempt),
    meetsFiveYearRule: totalMonths >= GRATUITY_MIN_YEARS * 12,
  };
}
