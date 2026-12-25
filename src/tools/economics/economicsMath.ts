// Shared, tested economics formulas.

/**
 * Elasticity between two points. 'midpoint' = arc elasticity (changes relative
 * to the averages, same result in both directions); 'point' = changes relative
 * to the initial values. Returns null when undefined (no change in the
 * denominator variable, or a zero base).
 */
export function arcElasticity(q1: number, q2: number, x1: number, x2: number, method: 'midpoint' | 'point' = 'midpoint'): number | null {
  const baseQ = method === 'midpoint' ? (q1 + q2) / 2 : q1;
  const baseX = method === 'midpoint' ? (x1 + x2) / 2 : x1;
  if (baseQ === 0 || baseX === 0) return null;
  const pctX = (x2 - x1) / baseX;
  if (pctX === 0) return null;
  const v = ((q2 - q1) / baseQ) / pctX;
  return Number.isFinite(v) ? v : null;
}

/** Simple Keynesian spending multiplier 1 / (1 − MPC); valid only for 0 ≤ MPC < 1. */
export function keynesianMultiplier(mpc: number): number | null {
  if (!Number.isFinite(mpc) || mpc < 0 || mpc >= 1) return null;
  return 1 / (1 - mpc);
}

/** Arc marginal value ΔY / ΔQ; null when ΔQ = 0. */
export function marginalArc(y1: number, y2: number, q1: number, q2: number): number | null {
  const dq = q2 - q1;
  return dq === 0 ? null : (y2 - y1) / dq;
}

export interface LinearMarket {
  valid: boolean;
  pEq: number;
  qEq: number;
  cs: number;
  ps: number;
}

/**
 * Linear market Qd = a − bP, Qs = c + dP (b, d > 0).
 * CS = ∫ (WTP − P*) dQ (triangle). PS = ∫ from max(0, P_min) to P* of Qs dp —
 * a trapezoid when the supply intercept c > 0 (units offered even at P = 0),
 * a triangle when c ≤ 0.
 */
export function linearMarket(a: number, b: number, c: number, d: number): LinearMarket {
  if (!(b > 0) || !(d > 0)) return { valid: false, pEq: NaN, qEq: NaN, cs: 0, ps: 0 };
  const pEq = (a - c) / (b + d);
  const qEq = a - b * pEq;
  if (!(pEq >= 0) || !(qEq > 0)) return { valid: false, pEq, qEq, cs: 0, ps: 0 };
  const cs = 0.5 * (a / b - pEq) * qEq;
  const ps = producerSurplusLinear(c, d, pEq);
  return { valid: true, pEq, qEq, cs, ps };
}

/** Producer surplus at price P for linear supply Qs = c + dP, with prices floored at 0. */
export function producerSurplusLinear(c: number, d: number, p: number): number {
  const pLow = Math.max(0, -c / d);
  if (p <= pLow) return 0;
  const qLow = Math.max(0, c + d * pLow);
  const qP = c + d * p;
  return 0.5 * (p - pLow) * (qLow + qP);
}
