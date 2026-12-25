import { describe, it, expect } from 'vitest';
import { computeTds } from './tds';
import { fdMaturity, tenureToDays, estimateDepositTds, averageInterestPerYear, fdPayoutInterest } from './deposits';
import { computeGratuity } from './gratuity';
import { npsDeductions, minAnnuityPercent } from './nps';
import { numberToIndianWords, validateGstInvoiceNumber } from './amountInWords';
import { equityGainsTax } from './capitalGains';
import { insuranceIdv } from './idv';
import { annualProfessionalTax, monthlyEpf } from './professionalTax';
import { halfRateLabel, isLegacyGstRate, GST_MAIN_SLABS } from './gst';

describe('TDS (FY 2025-26)', () => {
  it('194J threshold ₹50,000 aggregate', () => {
    expect(computeTds(40000, '194J-Prof').tdsAmount).toBe(0);
    expect(computeTds(60000, '194J-Prof').tdsAmount).toBe(6000);
    expect(computeTds(30000, '194J-Tech', 'individual', true, 25000).tdsAmount).toBe(600);
  });
  it('194I rent: ₹50,000 per month', () => {
    expect(computeTds(50000, '194I-Rent').isBelowThreshold).toBe(true);
    expect(computeTds(60000, '194I-Rent').tdsAmount).toBe(6000);
    expect(computeTds(60000, '194I-Mach').tdsAmount).toBe(1200);
  });
  it('194H: 2% above ₹20,000', () => {
    expect(computeTds(20000, '194H').tdsAmount).toBe(0);
    expect(computeTds(25000, '194H').tdsAmount).toBe(500);
  });
  it('194C single and aggregate thresholds', () => {
    expect(computeTds(25000, '194C').tdsAmount).toBe(0);
    expect(computeTds(25000, '194C', 'individual', true, 80000).tdsAmount).toBe(250);
    expect(computeTds(50000, '194C', 'company').tdsAmount).toBe(1000);
  });
  it('194A bank interest thresholds', () => {
    expect(computeTds(50000, '194A-Bank').tdsAmount).toBe(0);
    expect(computeTds(60000, '194A-Bank').tdsAmount).toBe(6000);
    expect(computeTds(90000, '194A-BankSenior').tdsAmount).toBe(0);
  });
  it('206AA: 20% without PAN, only above threshold', () => {
    expect(computeTds(60000, '194H', 'individual', false).tdsRate).toBe(20);
    expect(computeTds(10000, '194H', 'individual', false).tdsRate).toBe(0);
  });
});

describe('FD / deposits', () => {
  it('quarterly compounding for 1 year', () => {
    expect(fdMaturity(100000, 7, 365).maturityValue).toBeCloseTo(107185.9, 0);
    expect(fdMaturity(100000, 7, 365).method).toBe('quarterly');
  });
  it('simple interest under 6 months', () => {
    const r = fdMaturity(100000, 7, 90);
    expect(r.method).toBe('simple');
    expect(r.interest).toBeCloseTo(1726.03, 1);
  });
  it('payout interest is simple', () => {
    expect(fdPayoutInterest(100000, 7, 730)).toBeCloseTo(14000, 0);
  });
  it('tenure to days uses the calendar', () => {
    const start = new Date(2026, 0, 1);
    expect(tenureToDays(1, 'years', start)).toBe(365);
    expect(tenureToDays(6, 'months', start)).toBe(181);
    expect(tenureToDays(45, 'days', start)).toBe(45);
  });
  it('TDS thresholds ₹50,000 / ₹1,00,000', () => {
    expect(estimateDepositTds(50000, false)).toBe(0);
    expect(estimateDepositTds(60000, false)).toBe(6000);
    expect(estimateDepositTds(90000, true)).toBe(0);
    expect(estimateDepositTds(110000, true)).toBe(11000);
  });
  it('does not annualise short tenures upward', () => {
    expect(averageInterestPerYear(10000, 0.5)).toBe(10000);
    expect(averageInterestPerYear(20000, 2)).toBe(10000);
  });
});

describe('gratuity', () => {
  it('15/26 formula for covered employees', () => {
    expect(computeGratuity({ monthlyWages: 50000, years: 7, covered: true }).statutoryAmount).toBe(201923);
  });
  it('rounds a part-year over 6 months up (covered)', () => {
    expect(computeGratuity({ monthlyWages: 50000, years: 7, months: 7, covered: true }).countedYears).toBe(8);
    expect(computeGratuity({ monthlyWages: 50000, years: 7, months: 6, covered: true }).countedYears).toBe(7);
  });
  it('15/30 and completed years for non-covered', () => {
    const r = computeGratuity({ monthlyWages: 50000, years: 7, months: 11, covered: false });
    expect(r.countedYears).toBe(7);
    expect(r.statutoryAmount).toBe(175000);
  });
  it('caps at ₹20 lakh', () => {
    const r = computeGratuity({ monthlyWages: 300000, years: 20, covered: true });
    expect(r.statutoryAmount).toBe(2000000);
    expect(r.cappedByCeiling).toBe(true);
    expect(r.taxExempt).toBe(2000000);
  });
  it('flags the 5-year rule', () => {
    expect(computeGratuity({ monthlyWages: 50000, years: 4, months: 11, covered: true }).meetsFiveYearRule).toBe(false);
  });
});

describe('NPS', () => {
  it('old regime: 80CCD(1B) + room in 80C + 10% employer cap', () => {
    const d = npsDeductions({ regime: 'old', subscriber: 'corporate', employeeContribution: 200000, employerContribution: 100000, basicPlusDa: 600000, other80C: 100000 });
    expect(d.deduction80ccd1b).toBe(50000);
    expect(d.deduction80ccd1).toBe(50000);
    expect(d.deduction80ccd2).toBe(60000);
  });
  it('new regime: only employer contribution, 14% cap', () => {
    const d = npsDeductions({ regime: 'new', subscriber: 'corporate', employeeContribution: 200000, employerContribution: 100000, basicPlusDa: 600000 });
    expect(d.deduction80ccd1 + d.deduction80ccd1b).toBe(0);
    expect(d.deduction80ccd2).toBe(84000);
  });
  it('minimum annuity', () => {
    expect(minAnnuityPercent('corporate', 'normal')).toBe(20);
    expect(minAnnuityPercent('government', 'normal')).toBe(40);
    expect(minAnnuityPercent('citizen', 'premature')).toBe(80);
    expect(minAnnuityPercent('government', 'death')).toBe(0);
  });
});

describe('amount in words', () => {
  it('uses lakh / crore and paise', () => {
    expect(numberToIndianWords(12345678.5)).toBe(
      'INR One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight Rupees and Fifty Paise Only'
    );
  });
  it('handles rounding to paise and edge cases', () => {
    expect(numberToIndianWords(1.999)).toBe('INR Two Rupees Only');
    expect(numberToIndianWords(0.5)).toBe('INR Fifty Paise Only');
    expect(numberToIndianWords(1)).toBe('INR One Rupee Only');
    expect(numberToIndianWords(0)).toBe('INR Zero Rupees Only');
    expect(numberToIndianWords(1000000000)).toBe('INR One Hundred Crore Rupees Only');
    expect(numberToIndianWords(100000)).toBe('INR One Lakh Rupees Only');
  });
  it('validates GST invoice numbers', () => {
    expect(validateGstInvoiceNumber('INV-2026-001')).toBeNull();
    expect(validateGstInvoiceNumber('INV/26-27/0001')).toBeNull();
    expect(validateGstInvoiceNumber('INV-2026-12-000001')).toMatch(/16/);
    expect(validateGstInvoiceNumber('INV_1')).not.toBeNull();
    expect(validateGstInvoiceNumber(' ')).not.toBeNull();
  });
});

describe('capital gains (equity)', () => {
  it('LTCG 12.5% above ₹1.25 lakh plus cess', () => {
    expect(equityGainsTax(200000, 2).tax).toBeCloseTo(9750, 2);
  });
  it('STCG 20% plus cess when held ≤ 1 year', () => {
    const r = equityGainsTax(200000, 0.5);
    expect(r.term).toBe('short');
    expect(r.tax).toBeCloseTo(41600, 2);
  });
});

describe('IDV', () => {
  it('follows the IRDAI schedule', () => {
    expect(insuranceIdv(1000000, 3).idv).toBe(950000);
    expect(insuranceIdv(1000000, 30).idv).toBe(700000);
    expect(insuranceIdv(1000000, 60).depreciationPct).toBe(50);
    expect(insuranceIdv(1000000, 70).idv).toBeNull();
  });
});

describe('professional tax & EPF', () => {
  it('state PT, capped at ₹2,500', () => {
    expect(annualProfessionalTax('maharashtra', 50000)).toBe(2500);
    expect(annualProfessionalTax('karnataka', 20000)).toBe(0);
    expect(annualProfessionalTax('telangana', 25000)).toBe(2400);
    expect(annualProfessionalTax('custom', 0, 3000)).toBe(2500);
    expect(annualProfessionalTax('unknown-state', 50000)).toBe(0);
  });
  it('EPF 12% with optional ₹15,000 ceiling', () => {
    expect(monthlyEpf(30000, true)).toBe(1800);
    expect(monthlyEpf(30000, false)).toBe(3600);
  });
});

describe('GST slabs', () => {
  it('current and legacy slabs', () => {
    expect([...GST_MAIN_SLABS]).toEqual([0, 5, 18, 40]);
    expect(isLegacyGstRate(28)).toBe(true);
    expect(isLegacyGstRate(18)).toBe(false);
    expect(halfRateLabel(18)).toBe('9');
    expect(halfRateLabel(5)).toBe('2.5');
    expect(halfRateLabel(0.25)).toBe('0.125');
  });
});
