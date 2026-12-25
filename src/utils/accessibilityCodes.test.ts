import { describe, it, expect } from 'vitest';
import { adaRequiredAccessibleSpaces, adaVanAccessibleSpaces, rampFlightLimits } from './accessibilityCodes';

describe('ADA 2010 Table 208.2', () => {
  it.each([
    [0, 0], [1, 1], [25, 1], [26, 2], [100, 4], [101, 5], [150, 5], [151, 6], [200, 6],
    [201, 7], [300, 7], [400, 8], [500, 9], [501, 11], [1000, 20], [1001, 21], [1100, 21], [1101, 22],
  ])('%i total spaces → %i accessible', (total, expected) => {
    expect(adaRequiredAccessibleSpaces(total)).toBe(expected);
  });

  it('1 van space per 6 accessible (or fraction)', () => {
    expect(adaVanAccessibleSpaces(1)).toBe(1);
    expect(adaVanAccessibleSpaces(6)).toBe(1);
    expect(adaVanAccessibleSpaces(7)).toBe(2);
    expect(adaVanAccessibleSpaces(0)).toBe(0);
  });
});

describe('ramp flight limits', () => {
  it('UK ADM Table 1.1 ties going and rise to gradient', () => {
    expect(rampFlightLimits({ standard: 'ukPartM', slopeRatio: 20, maxRiseMm: 500, maxGoingMm: 10000 }).maxRisePerFlightMm).toBe(500);
    expect(rampFlightLimits({ standard: 'ukPartM', slopeRatio: 15, maxRiseMm: 500, maxGoingMm: 10000 }).maxRisePerFlightMm).toBeCloseTo(333.3, 1);
    expect(rampFlightLimits({ standard: 'ukPartM', slopeRatio: 12, maxRiseMm: 500, maxGoingMm: 10000 }).maxRisePerFlightMm).toBeCloseTo(166.7, 1);
    expect(rampFlightLimits({ standard: 'ukPartM', slopeRatio: 10, maxRiseMm: 500, maxGoingMm: 10000 }).slopePermitted).toBe(false);
  });

  it('generic standards cap rise by both rise and going limits', () => {
    // 750 mm rise, 9 m going at 1:15 → going cap 600 mm governs
    expect(rampFlightLimits({ standard: 'generic', slopeRatio: 15, maxRiseMm: 750, maxGoingMm: 9000 }).maxRisePerFlightMm).toBe(600);
    // ADA: no going cap (0) → 762 mm rise governs
    expect(rampFlightLimits({ standard: 'generic', slopeRatio: 16, maxRiseMm: 762, maxGoingMm: 0 }).maxRisePerFlightMm).toBe(762);
  });
});
