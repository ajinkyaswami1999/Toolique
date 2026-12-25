import { describe, it, expect } from 'vitest';
import { computeIncomeTax, slabTax, getSlabs, getStandardDeduction, describeSlabs, TAX_CONFIGS } from './incomeTax';

const tax = (fy: '2024-25' | '2025-26' | '2026-27', regime: 'new' | 'old', taxableIncome: number, age: 'below60' | 'senior' | 'superSenior' = 'below60') =>
  computeIncomeTax({ fy, regime, taxableIncome, age });

describe('income tax — FY 2025-26 new regime', () => {
  it('uses the 4/8/12/16/20/24 lakh slabs', () => {
    expect(slabTax(2400000, getSlabs('2025-26', 'new'))).toBe(300000);
    expect(slabTax(400000, getSlabs('2025-26', 'new'))).toBe(0);
  });

  it('gives full 87A rebate up to ₹12 lakh', () => {
    const r = tax('2025-26', 'new', 1200000);
    expect(r.slabTax).toBe(60000);
    expect(r.rebate).toBe(60000);
    expect(r.totalTax).toBe(0);
  });

  it('applies marginal relief just above ₹12 lakh', () => {
    const r = tax('2025-26', 'new', 1210000);
    expect(r.slabTax).toBe(61500);
    expect(r.taxAfterRebate).toBe(10000);
    expect(r.totalTax).toBe(10400);
  });

  it('stops marginal relief once slab tax is lower than the excess income', () => {
    expect(tax('2025-26', 'new', 1300000).totalTax).toBe(78000);
  });

  it('computes ₹14.25 lakh taxable (₹15 lakh salary) correctly', () => {
    expect(tax('2025-26', 'new', 1425000).totalTax).toBe(97500);
  });

  it('computes 30% top slab', () => {
    expect(tax('2025-26', 'new', 3000000).totalTax).toBe(499200);
  });

  it('applies surcharge marginal relief just above ₹50 lakh', () => {
    const r = tax('2025-26', 'new', 5010000);
    expect(r.surchargeRate).toBe(10);
    expect(r.surcharge).toBe(7000);
    expect(r.totalTax).toBe(1133600);
  });

  it('caps surcharge at 25% in the new regime but allows 37% in the old', () => {
    expect(tax('2025-26', 'new', 60000000).surchargeRate).toBe(25);
    const old = tax('2025-26', 'old', 55000000);
    expect(old.surchargeRate).toBe(37);
    expect(old.slabTax).toBe(16312500);
  });

  it('rounds taxable income to the nearest ₹10 (s.288A)', () => {
    expect(tax('2025-26', 'new', 1234567).taxableIncome).toBe(1234570);
  });

  it('handles zero / negative / NaN input', () => {
    expect(tax('2025-26', 'new', 0).totalTax).toBe(0);
    expect(tax('2025-26', 'new', -5).totalTax).toBe(0);
    expect(tax('2025-26', 'new', Number.NaN).totalTax).toBe(0);
  });
});

describe('income tax — FY 2024-25 new regime', () => {
  it('rebate up to ₹7 lakh, with marginal relief above', () => {
    expect(tax('2024-25', 'new', 700000).totalTax).toBe(0);
    expect(tax('2024-25', 'new', 710000).totalTax).toBe(10400);
  });
  it('uses 3/7/10/12/15 lakh slabs', () => {
    expect(tax('2024-25', 'new', 1000000).totalTax).toBe(52000);
  });
});

describe('income tax — FY 2026-27', () => {
  it('carries FY 2025-26 values forward (Budget 2026: no slab change)', () => {
    expect(TAX_CONFIGS['2026-27'].newRegime).toEqual(TAX_CONFIGS['2025-26'].newRegime);
    expect(tax('2026-27', 'new', 1425000).totalTax).toBe(97500);
  });
});

describe('income tax — old regime', () => {
  it('below 60: 2.5/5/10 lakh slabs', () => {
    expect(tax('2025-26', 'old', 1000000).totalTax).toBe(117000);
    expect(tax('2025-26', 'old', 1125000).totalTax).toBe(156000);
  });
  it('rebate ₹12,500 up to ₹5 lakh, no marginal relief above', () => {
    expect(tax('2025-26', 'old', 500000).totalTax).toBe(0);
    expect(tax('2025-26', 'old', 510000).totalTax).toBe(15080);
  });
  it('senior and super-senior exemption limits', () => {
    expect(tax('2025-26', 'old', 300000, 'senior').slabTax).toBe(0);
    expect(tax('2025-26', 'old', 500000, 'senior').totalTax).toBe(0);
    expect(tax('2025-26', 'old', 500000, 'superSenior').slabTax).toBe(0);
    expect(tax('2025-26', 'old', 600000, 'superSenior').totalTax).toBe(20800);
  });
});

describe('helpers', () => {
  it('standard deduction', () => {
    expect(getStandardDeduction('2024-25', 'new')).toBe(75000);
    expect(getStandardDeduction('2025-26', 'old')).toBe(50000);
  });
  it('describes slabs', () => {
    const rows = describeSlabs(getSlabs('2025-26', 'new'));
    expect(rows[0]).toEqual({ range: 'Up to ₹4L', rate: 'Nil' });
    expect(rows[rows.length - 1].rate).toBe('30%');
  });
});
