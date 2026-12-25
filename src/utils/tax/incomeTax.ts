/**
 * Indian personal income-tax engine (resident individuals, normal-rate income).
 *
 * Sources:
 * - FY 2024-25: Finance (No. 2) Act 2024 — new regime u/s 115BAC (0-3L nil, 3-7L 5%, 7-10L 10%,
 *   10-12L 15%, 12-15L 20%, >15L 30%), standard deduction ₹75,000, rebate u/s 87A ₹25,000 up to ₹7L.
 * - FY 2025-26: Finance Act 2025 — new regime 0-4L nil, 4-8L 5%, 8-12L 10%, 12-16L 15%, 16-20L 20%,
 *   20-24L 25%, >24L 30%; rebate up to ₹60,000 for total income ≤ ₹12L (with marginal relief).
 * - FY 2026-27: Income-tax Act 2025 takes effect 1 Apr 2026. Budget 2026 announced no change to slabs,
 *   standard deduction or rebate, so the FY 2025-26 values are carried forward.
 * - Old regime (all years above): 2.5L / 5L / 10L at 5% / 20% / 30%; senior (60-79) exemption ₹3L,
 *   super-senior (80+) ₹5L; standard deduction ₹50,000; rebate ₹12,500 up to ₹5L taxable income.
 * - Surcharge 10% (>50L), 15% (>1Cr), 25% (>2Cr), 37% (>5Cr, old regime only; capped at 25% in the
 *   new regime) with marginal relief. Health & Education Cess 4% on tax + surcharge.
 *
 * Not modelled: special-rate income (capital gains u/s 111A/112/112A, lottery etc.), whose surcharge
 * is capped at 15% and on which the rebate is restricted; AMT; non-residents.
 */

export type FinancialYear = '2024-25' | '2025-26' | '2026-27';
export type TaxRegime = 'new' | 'old';
export type AgeGroup = 'below60' | 'senior' | 'superSenior';

export interface TaxSlab {
  /** Upper bound of this slab (inclusive); Infinity for the top slab. */
  upTo: number;
  /** Rate as a fraction, e.g. 0.05 for 5%. */
  rate: number;
}

export interface RegimeConfig {
  standardDeduction: number;
  /** Rebate u/s 87A (or the corresponding provision of the Income-tax Act 2025). */
  rebate: { maxRebate: number; incomeLimit: number; marginalRelief: boolean };
  /** Highest surcharge rate available in this regime. */
  surchargeCap: number;
}

export interface FyConfig {
  label: string;
  assessmentYear: string;
  /** Short note on the status/source of the rules for this year. */
  note: string;
  newRegime: RegimeConfig & { slabs: TaxSlab[] };
  oldRegime: RegimeConfig & { slabsByAge: Record<AgeGroup, TaxSlab[]> };
}

const OLD_REGIME_SLABS: Record<AgeGroup, TaxSlab[]> = {
  below60: [
    { upTo: 250000, rate: 0 },
    { upTo: 500000, rate: 0.05 },
    { upTo: 1000000, rate: 0.2 },
    { upTo: Infinity, rate: 0.3 },
  ],
  senior: [
    { upTo: 300000, rate: 0 },
    { upTo: 500000, rate: 0.05 },
    { upTo: 1000000, rate: 0.2 },
    { upTo: Infinity, rate: 0.3 },
  ],
  superSenior: [
    { upTo: 500000, rate: 0 },
    { upTo: 1000000, rate: 0.2 },
    { upTo: Infinity, rate: 0.3 },
  ],
};

const OLD_REGIME: FyConfig['oldRegime'] = {
  standardDeduction: 50000,
  rebate: { maxRebate: 12500, incomeLimit: 500000, marginalRelief: false },
  surchargeCap: 0.37,
  slabsByAge: OLD_REGIME_SLABS,
};

const NEW_REGIME_FY2025_26: FyConfig['newRegime'] = {
  standardDeduction: 75000,
  rebate: { maxRebate: 60000, incomeLimit: 1200000, marginalRelief: true },
  surchargeCap: 0.25,
  slabs: [
    { upTo: 400000, rate: 0 },
    { upTo: 800000, rate: 0.05 },
    { upTo: 1200000, rate: 0.1 },
    { upTo: 1600000, rate: 0.15 },
    { upTo: 2000000, rate: 0.2 },
    { upTo: 2400000, rate: 0.25 },
    { upTo: Infinity, rate: 0.3 },
  ],
};

export const TAX_CONFIGS: Record<FinancialYear, FyConfig> = {
  '2024-25': {
    label: 'FY 2024-25',
    assessmentYear: 'AY 2025-26',
    note: 'Finance (No. 2) Act 2024.',
    newRegime: {
      standardDeduction: 75000,
      rebate: { maxRebate: 25000, incomeLimit: 700000, marginalRelief: true },
      surchargeCap: 0.25,
      slabs: [
        { upTo: 300000, rate: 0 },
        { upTo: 700000, rate: 0.05 },
        { upTo: 1000000, rate: 0.1 },
        { upTo: 1200000, rate: 0.15 },
        { upTo: 1500000, rate: 0.2 },
        { upTo: Infinity, rate: 0.3 },
      ],
    },
    oldRegime: OLD_REGIME,
  },
  '2025-26': {
    label: 'FY 2025-26',
    assessmentYear: 'AY 2026-27',
    note: 'Finance Act 2025.',
    newRegime: NEW_REGIME_FY2025_26,
    oldRegime: OLD_REGIME,
  },
  '2026-27': {
    label: 'FY 2026-27',
    assessmentYear: 'Tax year 2026-27',
    note: 'Income-tax Act 2025 applies from 1 Apr 2026; Budget 2026 kept FY 2025-26 slabs, standard deduction and rebate unchanged.',
    newRegime: NEW_REGIME_FY2025_26,
    oldRegime: OLD_REGIME,
  },
};

export const FINANCIAL_YEARS = Object.keys(TAX_CONFIGS) as FinancialYear[];
export const DEFAULT_FY: FinancialYear = '2026-27';

/** Surcharge thresholds (total income) and rates. */
const SURCHARGE_BANDS: { above: number; rate: number }[] = [
  { above: 50000000, rate: 0.37 },
  { above: 20000000, rate: 0.25 },
  { above: 10000000, rate: 0.15 },
  { above: 5000000, rate: 0.1 },
];

export const CESS_RATE = 0.04;

export function getSlabs(fy: FinancialYear, regime: TaxRegime, age: AgeGroup = 'below60'): TaxSlab[] {
  const cfg = TAX_CONFIGS[fy];
  return regime === 'new' ? cfg.newRegime.slabs : cfg.oldRegime.slabsByAge[age];
}

export function getStandardDeduction(fy: FinancialYear, regime: TaxRegime): number {
  const cfg = TAX_CONFIGS[fy];
  return regime === 'new' ? cfg.newRegime.standardDeduction : cfg.oldRegime.standardDeduction;
}

/** Plain progressive slab tax, before rebate, surcharge and cess. */
export function slabTax(income: number, slabs: TaxSlab[]): number {
  if (!(income > 0)) return 0;
  let tax = 0;
  let prev = 0;
  for (const slab of slabs) {
    if (income <= prev) break;
    const portion = Math.min(income, slab.upTo) - prev;
    tax += portion * slab.rate;
    prev = slab.upTo;
  }
  return tax;
}

function surchargeRate(income: number, cap: number): { rate: number; threshold: number } {
  for (const band of SURCHARGE_BANDS) {
    if (income > band.above) return { rate: Math.min(band.rate, cap), threshold: band.above };
  }
  return { rate: 0, threshold: 0 };
}

export interface IncomeTaxInput {
  fy: FinancialYear;
  regime: TaxRegime;
  /** Total taxable income after all deductions (incl. standard deduction). */
  taxableIncome: number;
  age?: AgeGroup;
}

export interface IncomeTaxResult {
  taxableIncome: number;
  /** Tax as per slabs before rebate. */
  slabTax: number;
  /** Rebate u/s 87A including marginal relief. */
  rebate: number;
  taxAfterRebate: number;
  surchargeRate: number;
  /** Surcharge after marginal relief. */
  surcharge: number;
  cess: number;
  /** Total tax payable, rounded to the nearest ₹10 (s.288B). */
  totalTax: number;
  /** Total tax / taxable income, in %. */
  effectiveRate: number;
  /** Marginal slab rate (before surcharge/cess), in %. */
  marginalSlabRate: number;
}

export function roundToTen(value: number): number {
  return Math.round(value / 10) * 10;
}

export function computeIncomeTax({ fy, regime, taxableIncome, age = 'below60' }: IncomeTaxInput): IncomeTaxResult {
  const cfg = TAX_CONFIGS[fy];
  const regimeCfg = regime === 'new' ? cfg.newRegime : cfg.oldRegime;
  const slabs = getSlabs(fy, regime, age);
  // s.288A: total income rounded to the nearest ₹10.
  const income = Math.max(0, roundToTen(Number.isFinite(taxableIncome) ? taxableIncome : 0));

  const taxFor = (inc: number): number => {
    const base = slabTax(inc, slabs);
    const { maxRebate, incomeLimit, marginalRelief } = regimeCfg.rebate;
    if (inc <= incomeLimit) return Math.max(0, base - Math.min(base, maxRebate));
    // Marginal relief: tax may not exceed the income above the rebate limit.
    if (marginalRelief) return Math.min(base, inc - incomeLimit);
    return base;
  };

  const baseTax = slabTax(income, slabs);
  const taxAfterRebate = taxFor(income);
  const rebate = baseTax - taxAfterRebate;

  const { rate, threshold } = surchargeRate(income, regimeCfg.surchargeCap);
  let surcharge = taxAfterRebate * rate;
  if (rate > 0) {
    // Marginal relief: tax + surcharge may not exceed tax + surcharge at the threshold
    // plus the income earned above the threshold.
    const atThreshold = taxFor(threshold);
    const rateAtThreshold = surchargeRate(threshold, regimeCfg.surchargeCap).rate;
    const cap = atThreshold * (1 + rateAtThreshold) + (income - threshold);
    surcharge = Math.max(0, Math.min(surcharge, cap - taxAfterRebate));
  }

  const cess = (taxAfterRebate + surcharge) * CESS_RATE;
  const totalTax = roundToTen(taxAfterRebate + surcharge + cess);

  let marginalSlabRate = 0;
  let prev = 0;
  for (const slab of slabs) {
    if (income > prev) marginalSlabRate = slab.rate;
    prev = slab.upTo;
  }

  return {
    taxableIncome: income,
    slabTax: Math.round(baseTax),
    rebate: Math.round(rebate),
    taxAfterRebate: Math.round(taxAfterRebate),
    surchargeRate: rate * 100,
    surcharge: Math.round(surcharge),
    cess: Math.round(cess),
    totalTax,
    effectiveRate: income > 0 ? Number(((totalTax / income) * 100).toFixed(2)) : 0,
    marginalSlabRate: marginalSlabRate * 100,
  };
}

/** Human-readable slab table, e.g. for display. */
export function describeSlabs(slabs: TaxSlab[]): { range: string; rate: string }[] {
  const fmt = (n: number) => `₹${(n / 100000).toLocaleString('en-IN', { maximumFractionDigits: 2 })}L`;
  let prev = 0;
  return slabs.map((s) => {
    const range = s.upTo === Infinity ? `Above ${fmt(prev)}` : prev === 0 ? `Up to ${fmt(s.upTo)}` : `${fmt(prev)} – ${fmt(s.upTo)}`;
    prev = s.upTo;
    return { range, rate: s.rate === 0 ? 'Nil' : `${Math.round(s.rate * 100)}%` };
  });
}
