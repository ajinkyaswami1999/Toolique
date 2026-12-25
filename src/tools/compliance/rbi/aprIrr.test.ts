import { describe, it, expect } from 'vitest';
import { computeApr, irr } from './aprIrr';

describe('irr', () => {
  it('solves a simple case', () => {
    expect(irr([-100, 110])!).toBeCloseTo(0.1, 6);
  });
  it('returns null without sign change', () => {
    expect(irr([100, 10])).toBeNull();
  });
});

describe('computeApr', () => {
  it('APR equals nominal rate when there are no charges', () => {
    const r = computeApr({ principal: 100000, tenorMonths: 12, nominalAnnualRatePct: 12, upfrontCharges: 0 });
    expect(r.aprPct!).toBeCloseTo(12, 4);
    expect(r.monthlyEmi).toBeCloseTo(8884.88, 1);
  });
  it('upfront charges raise APR above nominal', () => {
    const r = computeApr({ principal: 50000, tenorMonths: 12, nominalAnnualRatePct: 16, upfrontCharges: 2360 });
    expect(r.aprPct!).toBeGreaterThan(16);
    expect(r.aprPct!).toBeLessThan(30);
    expect(r.effectiveAnnualPct!).toBeGreaterThan(r.aprPct!);
  });
  it('handles zero interest', () => {
    const r = computeApr({ principal: 12000, tenorMonths: 12, nominalAnnualRatePct: 0, upfrontCharges: 0 });
    expect(r.aprPct!).toBeCloseTo(0, 6);
  });
});
