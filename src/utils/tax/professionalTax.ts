/**
 * State professional tax (PT) — indicative monthly slabs for salaried employees.
 *
 * PT is levied by states under Article 276 of the Constitution and capped at ₹2,500 per year.
 * Slabs change by state notification and some states differ for women / specific months, so these
 * values are indicative only — verify with your state's current PT schedule or your payslip, or use
 * the "custom" option to enter the exact annual amount.
 */

export const PT_ANNUAL_CAP = 2500;

export interface PtState {
  name: string;
  /** Monthly PT for a given gross monthly salary (regular months). */
  monthly: (grossMonthly: number) => number;
  /** Amount charged in February instead of the regular amount, if different (top slab only). */
  february?: (grossMonthly: number) => number | undefined;
  note?: string;
}

export const PT_STATES: Record<string, PtState> = {
  maharashtra: {
    name: 'Maharashtra',
    monthly: (g) => (g > 10000 ? 200 : g > 7500 ? 175 : 0),
    february: (g) => (g > 10000 ? 300 : undefined),
    note: '₹200/month, ₹300 in February (₹2,500/yr) above ₹10,000; women earning up to ₹25,000 are exempt.',
  },
  karnataka: {
    name: 'Karnataka',
    monthly: (g) => (g >= 25000 ? 200 : 0),
    february: (g) => (g >= 25000 ? 300 : undefined),
    note: '₹200/month from ₹25,000 gross, ₹300 in February (₹2,500/yr).',
  },
  west_bengal: {
    name: 'West Bengal',
    monthly: (g) => (g > 40000 ? 200 : g > 25000 ? 150 : g > 15000 ? 130 : g > 10000 ? 110 : 0),
  },
  telangana: {
    name: 'Telangana',
    monthly: (g) => (g > 20000 ? 200 : g > 15000 ? 150 : 0),
  },
  andhra_pradesh: {
    name: 'Andhra Pradesh',
    monthly: (g) => (g > 20000 ? 200 : g > 15000 ? 150 : 0),
  },
  gujarat: {
    name: 'Gujarat',
    monthly: (g) => (g >= 12000 ? 200 : 0),
  },
  none: {
    name: 'No PT (e.g. Delhi, Haryana, UP, Rajasthan)',
    monthly: () => 0,
  },
};

export const PT_CUSTOM = 'custom';

/** Annual PT for a state (or a custom annual amount), capped at ₹2,500. */
export function annualProfessionalTax(stateCode: string, grossMonthly: number, customAnnual = 0): number {
  if (stateCode === PT_CUSTOM) return Math.min(PT_ANNUAL_CAP, Math.max(0, customAnnual || 0));
  const st = PT_STATES[stateCode] ?? PT_STATES.none;
  const regular = st.monthly(grossMonthly);
  const feb = st.february?.(grossMonthly);
  const total = regular * 11 + (feb ?? regular);
  return Math.min(PT_ANNUAL_CAP, total);
}

/** Employee PF: 12% of basic (+DA), optionally on wages capped at the ₹15,000 EPF wage ceiling. */
export const EPF_WAGE_CEILING = 15000;
export const EPF_RATE = 0.12;

export function monthlyEpf(basicPlusDaMonthly: number, capAtCeiling: boolean): number {
  const wages = Math.max(0, basicPlusDaMonthly || 0);
  return EPF_RATE * (capAtCeiling ? Math.min(wages, EPF_WAGE_CEILING) : wages);
}
