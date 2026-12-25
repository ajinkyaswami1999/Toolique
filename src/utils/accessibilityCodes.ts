/**
 * Accessibility code helpers shared by the ramp and parking tools.
 *
 *  - ADA 2010 Standards §208.2 (accessible parking spaces) and §208.2.4 (van spaces)
 *  - ADA 2010 §405.2 (max ramp slope 1:12) and §405.6 (max rise per run 30 in / 760 mm)
 *  - UK Approved Document M Vol 1 (2015 ed.), Table 1.1 / Diagram 1.1: ramp gradient
 *    linked to flight going — 1:20 for goings up to 10 m (max rise 500 mm),
 *    1:15 up to 5 m (333 mm), 1:12 up to 2 m (166 mm). The ADM permits interpolation
 *    between these points; this helper uses the conservative stepped values.
 *
 * Outputs are indicative design aids — the authority having jurisdiction governs.
 */

/** ADA 2010 Table 208.2 — minimum number of accessible parking spaces. */
export function adaRequiredAccessibleSpaces(totalSpaces: number): number {
  if (!Number.isFinite(totalSpaces) || totalSpaces <= 0) return 0;
  const t = Math.ceil(totalSpaces);
  if (t <= 25) return 1;
  if (t <= 50) return 2;
  if (t <= 75) return 3;
  if (t <= 100) return 4;
  if (t <= 150) return 5;
  if (t <= 200) return 6;
  if (t <= 300) return 7;
  if (t <= 400) return 8;
  if (t <= 500) return 9;
  if (t <= 1000) return Math.ceil(t * 0.02); // 2 % of total
  return 20 + Math.ceil((t - 1000) / 100); // 20 plus 1 for each 100, or fraction, over 1000
}

/** ADA 2010 §208.2.4 — at least 1 of every 6 accessible spaces (or fraction) must be van-accessible. */
export function adaVanAccessibleSpaces(accessibleSpaces: number): number {
  if (!Number.isFinite(accessibleSpaces) || accessibleSpaces <= 0) return 0;
  return Math.ceil(accessibleSpaces / 6);
}

export interface RampFlightLimitInput {
  /** Standard key */
  standard: 'generic' | 'ukPartM';
  /** Slope as 1:N (N = horizontal per unit rise) */
  slopeRatio: number;
  /** Max rise per flight from the standard (mm) */
  maxRiseMm: number;
  /** Max horizontal going per flight from the standard (mm) */
  maxGoingMm: number;
}

export interface RampFlightLimits {
  /** Governing max rise per flight at this slope (mm); 0 when the slope is not permitted */
  maxRisePerFlightMm: number;
  /** Governing max going per flight at this slope (mm) */
  maxGoingPerFlightMm: number;
  /** False when the slope is steeper than any permitted gradient */
  slopePermitted: boolean;
  basis: string;
}

/**
 * Governing per-flight limits for a ramp at slope 1:N.
 * Generic standards: rise ≤ maxRise AND going ≤ maxGoing (so rise ≤ maxGoing / N).
 * UK ADM: going (and hence rise) limited by gradient as per Table 1.1.
 */
export function rampFlightLimits(input: RampFlightLimitInput): RampFlightLimits {
  const n = Number.isFinite(input.slopeRatio) && input.slopeRatio > 0 ? input.slopeRatio : 0;
  if (input.standard === 'ukPartM') {
    let going = 0;
    if (n >= 20) going = 10000;
    else if (n >= 15) going = 5000;
    else if (n >= 12) going = 2000;
    return {
      maxGoingPerFlightMm: going,
      maxRisePerFlightMm: going > 0 ? going / n : 0,
      slopePermitted: going > 0,
      basis: going > 0
        ? `Approved Document M Table 1.1: at 1:${n} max going ${going / 1000} m per flight (max rise ${Math.round(going / n)} mm)`
        : 'Approved Document M Table 1.1: gradients steeper than 1:12 are not permitted',
    };
  }
  const goingCap = input.maxGoingMm > 0 && n > 0 ? input.maxGoingMm / n : Infinity;
  const rise = Math.min(input.maxRiseMm, goingCap);
  return {
    maxRisePerFlightMm: n > 0 ? rise : 0,
    maxGoingPerFlightMm: n > 0 ? rise * n : 0,
    slopePermitted: n > 0,
    basis: `Max rise ${Math.round(input.maxRiseMm)} mm and max going ${(input.maxGoingMm / 1000).toFixed(2)} m per flight`,
  };
}
