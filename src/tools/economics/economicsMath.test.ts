import { describe, it, expect } from 'vitest';
import { arcElasticity, keynesianMultiplier, marginalArc, linearMarket, producerSurplusLinear } from './economicsMath';

describe('economicsMath', () => {
  it('midpoint elasticity is symmetric; point elasticity is not', () => {
    const up = arcElasticity(100, 80, 10, 12)!;
    const down = arcElasticity(80, 100, 12, 10)!;
    expect(up).toBeCloseTo(down, 12);
    expect(up).toBeCloseTo((-20 / 90) / (2 / 11), 12);
    expect(arcElasticity(100, 80, 10, 12, 'point')).toBeCloseTo(-0.2 / 0.2, 12);
  });

  it('returns null when price does not change or base is zero', () => {
    expect(arcElasticity(100, 80, 10, 10)).toBeNull();
    expect(arcElasticity(0, 10, 0, 5, 'point')).toBeNull();
  });

  it('validates MPC for the multiplier', () => {
    expect(keynesianMultiplier(0.8)).toBeCloseTo(5, 12);
    expect(keynesianMultiplier(1)).toBeNull();
    expect(keynesianMultiplier(-0.1)).toBeNull();
    expect(keynesianMultiplier(0)).toBe(1);
  });

  it('marginal arc is undefined for zero ΔQ', () => {
    expect(marginalArc(100, 150, 10, 20)).toBe(5);
    expect(marginalArc(100, 150, 10, 10)).toBeNull();
  });

  it('producer surplus is a trapezoid when supply has a positive intercept', () => {
    // Qd = 1000 − 5P, Qs = 200 + 3P → P* = 100, Q* = 500
    const m = linearMarket(1000, 5, 200, 3);
    expect(m.pEq).toBeCloseTo(100, 12);
    expect(m.qEq).toBeCloseTo(500, 12);
    expect(m.cs).toBeCloseTo(0.5 * (200 - 100) * 500, 9);
    expect(m.ps).toBeCloseTo(0.5 * 100 * (200 + 500), 9); // not 0.5 × 100 × 500
  });

  it('producer surplus is a triangle when supply starts above zero price', () => {
    // Qs = −100 + 10P → P_min = 10; at P = 30, Qs = 200
    expect(producerSurplusLinear(-100, 10, 30)).toBeCloseTo(0.5 * 20 * 200, 9);
    expect(producerSurplusLinear(-100, 10, 5)).toBe(0);
  });

  it('flags markets with no positive equilibrium', () => {
    expect(linearMarket(100, 1, 200, 1).valid).toBe(false);
  });
});
