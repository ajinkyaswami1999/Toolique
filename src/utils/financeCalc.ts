/**
 * Standardized Indian Financial Calculation Engine
 * GST (CGST/SGST/IGST splits), reducing-balance EMI, SIP, CAGR and TDS helpers.
 */
import { computeTds, type PayeeType, type TdsSection } from './tax/tds';

export interface GstCalculationResult {
  baseAmount: number;
  gstRate: number;
  totalGst: number;
  cgst: number;
  sgst: number;
  igst: number;
  grandTotal: number;
  isInterState: boolean;
  isInclusive: boolean;
}

/**
 * Calculates GST additions and reverse GST extractions with interstate splits.
 */
export function calculateGst(
  amount: number,
  rate: number,
  isInclusive: boolean = false,
  isInterState: boolean = false
): GstCalculationResult {
  const safeAmount = Math.max(0, amount);
  const safeRate = Math.max(0, rate);

  let baseAmount: number;
  let totalGst: number;
  let grandTotal: number;

  if (isInclusive) {
    // Reverse GST Formula: Base = Total * 100 / (100 + Rate)
    baseAmount = (safeAmount * 100) / (100 + safeRate);
    totalGst = safeAmount - baseAmount;
    grandTotal = safeAmount;
  } else {
    // Standard Forward GST: GST = Base * Rate / 100
    baseAmount = safeAmount;
    totalGst = (baseAmount * safeRate) / 100;
    grandTotal = baseAmount + totalGst;
  }

  const cgst = isInterState ? 0 : totalGst / 2;
  const sgst = isInterState ? 0 : totalGst / 2;
  const igst = isInterState ? totalGst : 0;

  return {
    baseAmount: Number(baseAmount.toFixed(2)),
    gstRate: safeRate,
    totalGst: Number(totalGst.toFixed(2)),
    cgst: Number(cgst.toFixed(2)),
    sgst: Number(sgst.toFixed(2)),
    igst: Number(igst.toFixed(2)),
    grandTotal: Number(grandTotal.toFixed(2)),
    isInterState,
    isInclusive,
  };
}

export interface EmiCalculationResult {
  monthlyEmi: number;
  principal: number;
  totalInterest: number;
  totalPayment: number;
  tenureMonths: number;
  annualRate: number;
}

/**
 * Calculates Reducing Balance Loan EMI as per standard banking amortization formula:
 * EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
 */
export function calculateEmi(
  principal: number,
  annualInterestRate: number,
  tenureMonths: number
): EmiCalculationResult {
  if (principal <= 0 || tenureMonths <= 0) {
    return {
      monthlyEmi: 0,
      principal: 0,
      totalInterest: 0,
      totalPayment: 0,
      tenureMonths: 0,
      annualRate: 0,
    };
  }

  const monthlyRate = annualInterestRate / (12 * 100);

  let monthlyEmi: number;
  if (monthlyRate === 0) {
    monthlyEmi = principal / tenureMonths;
  } else {
    const factor = Math.pow(1 + monthlyRate, tenureMonths);
    monthlyEmi = (principal * monthlyRate * factor) / (factor - 1);
  }

  const roundedEmi = Math.round(monthlyEmi);
  const totalPayment = roundedEmi * tenureMonths;
  const totalInterest = totalPayment - Math.round(principal);

  return {
    monthlyEmi: roundedEmi,
    principal: Math.round(principal),
    totalInterest: Math.round(totalInterest),
    totalPayment: Math.round(totalPayment),
    tenureMonths,
    annualRate: annualInterestRate,
  };
}

export interface SipCalculationResult {
  monthlyInvestment: number;
  totalInvested: number;
  estimatedReturns: number;
  maturityValue: number;
  tenureYears: number;
  annualExpectedReturn: number;
}

/**
 * Calculates Mutual Fund SIP Future Value:
 * FV = P * [((1 + i)^n - 1) / i] * (1 + i)
 */
export function calculateSip(
  monthlyInvestment: number,
  annualExpectedReturn: number,
  tenureYears: number
): SipCalculationResult {
  if (monthlyInvestment <= 0 || tenureYears <= 0) {
    return {
      monthlyInvestment: 0,
      totalInvested: 0,
      estimatedReturns: 0,
      maturityValue: 0,
      tenureYears: 0,
      annualExpectedReturn: 0,
    };
  }

  const months = tenureYears * 12;
  const monthlyRate = annualExpectedReturn / (12 * 100);
  const totalInvested = monthlyInvestment * months;

  let maturityValue: number;
  if (monthlyRate === 0) {
    maturityValue = totalInvested;
  } else {
    maturityValue =
      monthlyInvestment *
      ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) *
      (1 + monthlyRate);
  }

  const estimatedReturns = maturityValue - totalInvested;

  return {
    monthlyInvestment: Math.round(monthlyInvestment),
    totalInvested: Math.round(totalInvested),
    estimatedReturns: Math.round(estimatedReturns),
    maturityValue: Math.round(maturityValue),
    tenureYears,
    annualExpectedReturn,
  };
}

export interface CagrCalculationResult {
  initialValue: number;
  finalValue: number;
  periodYears: number;
  cagrPercentage: number;
  absoluteReturnPercentage: number;
}

/**
 * Calculates Compound Annual Growth Rate (CAGR):
 * CAGR = (Final Value / Initial Value) ^ (1 / Years) - 1
 */
export function calculateCagr(
  initialValue: number,
  finalValue: number,
  periodYears: number
): CagrCalculationResult {
  if (initialValue <= 0 || periodYears <= 0 || finalValue < 0) {
    return {
      initialValue,
      finalValue,
      periodYears,
      cagrPercentage: 0,
      absoluteReturnPercentage: 0,
    };
  }

  const cagr = Math.pow(finalValue / initialValue, 1 / periodYears) - 1;
  const absoluteReturn = ((finalValue - initialValue) / initialValue) * 100;

  return {
    initialValue,
    finalValue,
    periodYears,
    cagrPercentage: Number((cagr * 100).toFixed(2)),
    absoluteReturnPercentage: Number(absoluteReturn.toFixed(2)),
  };
}

export interface TdsCalculationResult {
  grossAmount: number;
  section: string;
  tdsRate: number;
  tdsAmount: number;
  netPayable: number;
  isBelowThreshold: boolean;
  threshold: number;
}

/**
 * Indian Income Tax TDS Calculation Engine (FY 2025-26 rates/thresholds — see utils/tax/tds.ts).
 */
export function calculateTds(
  grossAmount: number,
  section: TdsSection,
  payeeType: PayeeType = 'individual',
  panAvailable: boolean = true,
  aggregateBefore: number = 0
): TdsCalculationResult {
  const res = computeTds(grossAmount, section, payeeType, panAvailable, aggregateBefore);
  return {
    grossAmount: res.grossAmount,
    section: res.section,
    tdsRate: res.tdsRate,
    tdsAmount: res.tdsAmount,
    netPayable: res.netPayable,
    isBelowThreshold: res.isBelowThreshold,
    threshold: res.threshold,
  };
}

export interface RoiResult {
  gain: number;
  /** Simple (absolute) ROI in %, or null when the investment is not positive. */
  roiPercent: number | null;
  /**
   * Annualised ROI (CAGR) in %: (final / initial)^(1 / years) − 1. Null when it is undefined
   * (no positive investment, zero/negative period or negative final value).
   */
  annualisedPercent: number | null;
  /** True for holding periods under a year, where annualising exaggerates short-term moves. */
  shortPeriod: boolean;
}

export function calculateRoi(initial: number, finalValue: number, years: number): RoiResult {
  const gain = finalValue - initial;
  if (!(initial > 0)) return { gain, roiPercent: null, annualisedPercent: null, shortPeriod: false };
  const roiPercent = Number(((gain / initial) * 100).toFixed(2));
  let annualisedPercent: number | null = null;
  if (years > 0 && finalValue >= 0) {
    annualisedPercent = finalValue === 0 ? -100 : Number(((Math.pow(finalValue / initial, 1 / years) - 1) * 100).toFixed(2));
  }
  return { gain: Number(gain.toFixed(2)), roiPercent, annualisedPercent, shortPeriod: years > 0 && years < 1 };
}
