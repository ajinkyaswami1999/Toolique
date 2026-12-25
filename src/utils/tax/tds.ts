/**
 * TDS rates & thresholds for common payments — FY 2025-26 (Finance Act 2025, effective 1 Apr 2025).
 *
 * From 1 Apr 2026 TDS is governed by section 393 of the Income-tax Act 2025 (old section numbers
 * are kept here because they are still what most people search for). Verify thresholds for
 * FY 2026-27 against the current TDS rate chart on incometaxindia.gov.in before relying on them.
 *
 * Threshold semantics: TDS applies when the payment (or aggregate) *exceeds* the threshold.
 */

export type TdsSection =
  | '194C'
  | '194J-Prof'
  | '194J-Tech'
  | '194I-Rent'
  | '194I-Mach'
  | '194H'
  | '194A-Bank'
  | '194A-BankSenior'
  | '194A-Other';

export type PayeeType = 'individual' | 'company';

export interface TdsRule {
  code: string;
  name: string;
  description: string;
  /** Rate in % for individual/HUF payees and for other payees (companies, firms…). */
  rates: Record<PayeeType, number>;
  /** Threshold per single payment (194C only). */
  singleThreshold?: number;
  /** Threshold for the aggregate amount paid/credited in the FY. */
  annualThreshold?: number;
  /** Threshold per month or part of a month (194-I rent). */
  monthlyThreshold?: number;
  thresholdLabel: string;
}

export const TDS_FY_LABEL = 'FY 2025-26';

export const TDS_RULES: Record<TdsSection, TdsRule> = {
  '194C': {
    code: '194C',
    name: 'Contractors / Sub-Contractors',
    description: 'Payments to contractors for work, advertising, broadcasting, carriage of goods, catering, etc.',
    rates: { individual: 1, company: 2 },
    singleThreshold: 30000,
    annualThreshold: 100000,
    thresholdLabel: '₹30,000 per payment or ₹1,00,000 aggregate in the FY',
  },
  '194J-Prof': {
    code: '194J',
    name: 'Professional Fees / Royalty',
    description: 'Fees for professional services, royalty, non-compete fees.',
    rates: { individual: 10, company: 10 },
    annualThreshold: 50000,
    thresholdLabel: '₹50,000 aggregate in the FY (raised from ₹30,000 by Finance Act 2025)',
  },
  '194J-Tech': {
    code: '194J',
    name: 'Technical Services / Call Centre',
    description: 'Fees for technical services, call centre operations, certain royalties.',
    rates: { individual: 2, company: 2 },
    annualThreshold: 50000,
    thresholdLabel: '₹50,000 aggregate in the FY (raised from ₹30,000 by Finance Act 2025)',
  },
  '194I-Rent': {
    code: '194I',
    name: 'Rent on Land, Building or Furniture',
    description: 'Rent for land, building (including factory) or furniture/fittings.',
    rates: { individual: 10, company: 10 },
    monthlyThreshold: 50000,
    thresholdLabel: '₹50,000 per month or part of a month (was ₹2,40,000 per year)',
  },
  '194I-Mach': {
    code: '194I',
    name: 'Rent on Plant & Machinery',
    description: 'Rent for plant, machinery or equipment.',
    rates: { individual: 2, company: 2 },
    monthlyThreshold: 50000,
    thresholdLabel: '₹50,000 per month or part of a month (was ₹2,40,000 per year)',
  },
  '194H': {
    code: '194H',
    name: 'Commission or Brokerage',
    description: 'Commission or brokerage (other than insurance commission).',
    rates: { individual: 2, company: 2 },
    annualThreshold: 20000,
    thresholdLabel: '₹20,000 aggregate in the FY (rate 2% from 1 Oct 2024)',
  },
  '194A-Bank': {
    code: '194A',
    name: 'Interest from Bank / Post Office / Co-op Bank',
    description: 'Interest on deposits paid to a resident who is not a senior citizen.',
    rates: { individual: 10, company: 10 },
    annualThreshold: 50000,
    thresholdLabel: '₹50,000 per payer in the FY (non-senior citizens)',
  },
  '194A-BankSenior': {
    code: '194A',
    name: 'Bank Interest — Senior Citizen',
    description: 'Interest on deposits paid to a resident senior citizen (60+).',
    rates: { individual: 10, company: 10 },
    annualThreshold: 100000,
    thresholdLabel: '₹1,00,000 per payer in the FY (senior citizens)',
  },
  '194A-Other': {
    code: '194A',
    name: 'Other Interest (non-bank)',
    description: 'Interest other than on securities paid by other payers (e.g. company deposits, loans).',
    rates: { individual: 10, company: 10 },
    annualThreshold: 10000,
    thresholdLabel: '₹10,000 aggregate in the FY',
  },
};

/** Higher rate u/s 206AA when the payee has not furnished PAN. */
export const NO_PAN_RATE = 20;

export interface TdsResult {
  grossAmount: number;
  section: TdsSection;
  tdsRate: number;
  tdsAmount: number;
  netPayable: number;
  isBelowThreshold: boolean;
  /** The threshold that was tested (single/annual/monthly). */
  threshold: number;
  thresholdLabel: string;
}

/**
 * @param grossAmount payment being made now (for 194-I: monthly rent)
 * @param aggregateBefore amount already paid/credited to the same payee earlier in the FY
 */
export function computeTds(
  grossAmount: number,
  section: TdsSection,
  payeeType: PayeeType = 'individual',
  panAvailable = true,
  aggregateBefore = 0
): TdsResult {
  const rule = TDS_RULES[section];
  const amount = Math.max(0, Number.isFinite(grossAmount) ? grossAmount : 0);
  const prior = Math.max(0, Number.isFinite(aggregateBefore) ? aggregateBefore : 0);

  let applies = false;
  const threshold = rule.monthlyThreshold ?? rule.singleThreshold ?? rule.annualThreshold ?? 0;
  if (rule.monthlyThreshold !== undefined) {
    applies = amount > rule.monthlyThreshold;
  } else {
    if (rule.singleThreshold !== undefined && amount > rule.singleThreshold) applies = true;
    if (rule.annualThreshold !== undefined && amount + prior > rule.annualThreshold) applies = true;
  }

  let rate = applies ? rule.rates[payeeType] : 0;
  if (applies && !panAvailable) rate = Math.max(NO_PAN_RATE, rate);

  const tdsAmount = Math.round((amount * rate) / 100);
  return {
    grossAmount: amount,
    section,
    tdsRate: rate,
    tdsAmount,
    netPayable: Math.round(amount - tdsAmount),
    isBelowThreshold: !applies,
    threshold,
    thresholdLabel: rule.thresholdLabel,
  };
}
