// Advanced Math Utilities for Numerical Methods, Calculus, Engineering, and Data Science

// ==========================================
// 1. Numerical Root Finders
// ==========================================

export interface RootFinderIteration {
  iteration: number;
  x: number;
  fx: number;
  error: number;
}

export interface RootFinderResult {
  root: number | null;
  iterations: RootFinderIteration[];
  converged: boolean;
  message: string;
}

// Bisection Method
// Requires a sign change on [a, b]. Reports failure (root: null) when there is
// no sign change, when f is undefined at a bound, when the bracket collapses on
// a discontinuity (sign change without a zero, e.g. 1/x across 0), or when the
// iteration limit is reached.
export function solveBisection(
  f: (x: number) => number,
  a: number,
  b: number,
  tol: number = 0.0001,
  maxIter: number = 100
): RootFinderResult {
  const iterations: RootFinderIteration[] = [];
  const fa = f(a);
  const fb = f(b);

  if (!Number.isFinite(fa) || !Number.isFinite(fb)) {
    return {
      root: null,
      iterations: [],
      converged: false,
      message: `f is undefined or infinite at a bound (f(a) = ${fa}, f(b) = ${fb}). Choose a different interval.`
    };
  }
  if (fa === 0) {
    return { root: a, iterations: [], converged: true, message: `f(a) = 0, so x = ${a} is a root.` };
  }
  if (fb === 0) {
    return { root: b, iterations: [], converged: true, message: `f(b) = 0, so x = ${b} is a root.` };
  }
  if (fa * fb > 0) {
    return {
      root: null,
      iterations: [],
      converged: false,
      message: `No sign change: f(a) and f(b) must have opposite signs. f(a) = ${fa.toFixed(4)}, f(b) = ${fb.toFixed(4)}`
    };
  }

  let currentA = a;
  let currentB = b;
  let fCurrentA = fa;

  for (let i = 1; i <= maxIter; i++) {
    const root = (currentA + currentB) / 2;
    const fx = f(root);
    const error = Math.abs(currentB - currentA) / 2;

    if (!Number.isFinite(fx)) {
      return {
        root: null,
        iterations,
        converged: false,
        message: `f is undefined or infinite at x = ${root.toFixed(6)} inside the interval. The sign change is probably caused by a discontinuity, not a root.`
      };
    }

    iterations.push({ iteration: i, x: root, fx, error });

    if (fx === 0 || Math.abs(fx) < tol) {
      return { root, iterations, converged: true, message: `Root found at x = ${root.toFixed(6)}` };
    }

    if (error < tol) {
      // Bracket is tiny but |f| is not small: the sign change straddles a
      // discontinuity/pole rather than a zero crossing.
      const scale = Math.max(1, Math.abs(fa), Math.abs(fb));
      if (Math.abs(fx) > 1e3 * scale * Math.max(tol, 1e-12) && Math.abs(fx) > 1) {
        return {
          root: null,
          iterations,
          converged: false,
          message: `Bracket shrank to x ≈ ${root.toFixed(6)} but |f(x)| = ${Math.abs(fx).toExponential(3)} is not near zero. This looks like a discontinuity (pole/jump), not a root.`
        };
      }
      return { root, iterations, converged: true, message: `Root found at x = ${root.toFixed(6)} (interval width below tolerance)` };
    }

    if (fCurrentA * fx < 0) {
      currentB = root;
    } else {
      currentA = root;
      fCurrentA = fx;
    }
  }

  return {
    root: null,
    iterations,
    converged: false,
    message: `Did not converge within ${maxIter} iterations (last estimate x ≈ ${((currentA + currentB) / 2).toFixed(6)}). Increase the iteration limit or tolerance.`
  };
}

// Newton-Raphson Method (central-difference derivative)
export function solveNewtonRaphson(
  f: (x: number) => number,
  x0: number,
  tol: number = 0.0001,
  maxIter: number = 100
): RootFinderResult {
  const iterations: RootFinderIteration[] = [];
  let x = x0;

  // Numerical derivative helper (step scaled to |x| to limit round-off)
  const df = (val: number) => {
    const h = 1e-6 * Math.max(1, Math.abs(val));
    return (f(val + h) - f(val - h)) / (2 * h);
  };

  for (let i = 1; i <= maxIter; i++) {
    const fx = f(x);
    if (!Number.isFinite(fx)) {
      return {
        root: null,
        iterations,
        converged: false,
        message: `f is undefined or infinite at x = ${x.toFixed(6)}. Method failed; try another initial guess.`
      };
    }
    if (fx === 0) {
      iterations.push({ iteration: i, x, fx, error: 0 });
      return { root: x, iterations, converged: true, message: `Root found at x = ${x.toFixed(6)}` };
    }

    const dfx = df(x);

    if (!Number.isFinite(dfx) || Math.abs(dfx) < 1e-12) {
      return {
        root: null,
        iterations,
        converged: false,
        message: `Derivative is zero or undefined at x = ${x.toFixed(6)} (horizontal tangent). Newton-Raphson cannot continue; try another initial guess.`
      };
    }

    const nextX = x - fx / dfx;
    const error = Math.abs(nextX - x);

    iterations.push({ iteration: i, x, fx, error });

    if (!Number.isFinite(nextX)) {
      return { root: null, iterations, converged: false, message: `Iteration diverged (x → ∞). Try another initial guess.` };
    }

    // Accept only when the residual is small, or when the step is small AND the
    // residual at the new point is also small (guards against stalling).
    if (Math.abs(fx) < tol && error < Math.max(tol, 1e-12) * 1e3) {
      return { root: nextX, iterations, converged: true, message: `Root found at x = ${nextX.toFixed(6)}` };
    }
    if (error < tol) {
      const fNext = f(nextX);
      if (Number.isFinite(fNext) && Math.abs(fNext) < Math.max(tol, Math.abs(fx))) {
        return { root: nextX, iterations, converged: true, message: `Root found at x = ${nextX.toFixed(6)}` };
      }
    }

    x = nextX;
  }

  return {
    root: null,
    iterations,
    converged: false,
    message: `Did not converge within ${maxIter} iterations (last iterate x ≈ ${x.toFixed(6)}). The method may be oscillating or diverging; try another initial guess.`
  };
}

// Secant Method
export function solveSecant(
  f: (x: number) => number,
  x0: number,
  x1: number,
  tol: number = 0.0001,
  maxIter: number = 100
): RootFinderResult {
  const iterations: RootFinderIteration[] = [];
  let prevX0 = x0;
  let prevX1 = x1;

  for (let i = 1; i <= maxIter; i++) {
    const f0 = f(prevX0);
    const f1 = f(prevX1);

    if (!Number.isFinite(f0) || !Number.isFinite(f1)) {
      return {
        root: null,
        iterations,
        converged: false,
        message: `f is undefined or infinite near x = ${prevX1.toFixed(6)}. Method failed; try other initial guesses.`
      };
    }
    if (f1 === 0) {
      iterations.push({ iteration: i, x: prevX1, fx: 0, error: 0 });
      return { root: prevX1, iterations, converged: true, message: `Root found at x = ${prevX1.toFixed(6)}` };
    }

    if (Math.abs(f1 - f0) < 1e-12) {
      return {
        root: null,
        iterations,
        converged: false,
        message: `Division by zero (f(x1) − f(x0) ≈ 0, flat secant). Method failed; try other initial guesses.`
      };
    }

    const nextX = prevX1 - (f1 * (prevX1 - prevX0)) / (f1 - f0);
    const error = Math.abs(nextX - prevX1);

    iterations.push({ iteration: i, x: prevX1, fx: f1, error });

    if (!Number.isFinite(nextX)) {
      return { root: null, iterations, converged: false, message: `Iteration diverged (x → ∞). Try other initial guesses.` };
    }

    if (Math.abs(f1) < tol && error < Math.max(tol, 1e-12) * 1e3) {
      return { root: nextX, iterations, converged: true, message: `Root found at x = ${nextX.toFixed(6)}` };
    }
    if (error < tol) {
      const fNext = f(nextX);
      if (Number.isFinite(fNext) && Math.abs(fNext) < Math.max(tol, Math.abs(f1))) {
        return { root: nextX, iterations, converged: true, message: `Root found at x = ${nextX.toFixed(6)}` };
      }
    }

    prevX0 = prevX1;
    prevX1 = nextX;
  }

  return {
    root: null,
    iterations,
    converged: false,
    message: `Did not converge within ${maxIter} iterations (last iterate x ≈ ${prevX1.toFixed(6)}). Try other initial guesses.`
  };
}


// ==========================================
// 2. Numerical Integration
// ==========================================

export interface IntegrationIteration {
  interval: number;
  x: number;
  fx: number;
  weight: number;
  term: number;
}

export interface IntegrationResult {
  value: number;
  iterations: IntegrationIteration[];
  message: string;
}

// Trapezoidal Rule
export function integrateTrapezoidal(
  f: (x: number) => number,
  a: number,
  b: number,
  n: number
): IntegrationResult {
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  
  const iterations: IntegrationIteration[] = [
    { interval: 0, x: a, fx: f(a), weight: 1, term: f(a) }
  ];

  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    const fx = f(x);
    sum += 2 * fx;
    iterations.push({ interval: i, x, fx, weight: 2, term: 2 * fx });
  }
  
  iterations.push({ interval: n, x: b, fx: f(b), weight: 1, term: f(b) });
  
  const value = (h / 2) * sum;
  return {
    value,
    iterations,
    message: `Integrated using Trapezoidal Rule with h = ${h.toFixed(4)}`
  };
}

// Simpson's 1/3 Rule (n must be even)
export function integrateSimpson13(
  f: (x: number) => number,
  a: number,
  b: number,
  n: number
): IntegrationResult {
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  
  const iterations: IntegrationIteration[] = [
    { interval: 0, x: a, fx: f(a), weight: 1, term: f(a) }
  ];

  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    const fx = f(x);
    const weight = i % 2 === 0 ? 2 : 4;
    sum += weight * fx;
    iterations.push({ interval: i, x, fx, weight, term: weight * fx });
  }

  iterations.push({ interval: n, x: b, fx: f(b), weight: 1, term: f(b) });

  const value = (h / 3) * sum;
  return {
    value,
    iterations,
    message: `Integrated using Simpson's 1/3 Rule with h = ${h.toFixed(4)}`
  };
}

// Simpson's 3/8 Rule (n must be a multiple of 3)
export function integrateSimpson38(
  f: (x: number) => number,
  a: number,
  b: number,
  n: number
): IntegrationResult {
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  
  const iterations: IntegrationIteration[] = [
    { interval: 0, x: a, fx: f(a), weight: 1, term: f(a) }
  ];

  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    const fx = f(x);
    const weight = i % 3 === 0 ? 2 : 3;
    sum += weight * fx;
    iterations.push({ interval: i, x, fx, weight, term: weight * fx });
  }

  iterations.push({ interval: n, x: b, fx: f(b), weight: 1, term: f(b) });

  const value = (3 * h / 8) * sum;
  return {
    value,
    iterations,
    message: `Integrated using Simpson's 3/8 Rule with h = ${h.toFixed(4)}`
  };
}


// ==========================================
// 2b. Robust definite / improper integration
// ==========================================
// Numerical integration that refuses to return a finite number for a divergent
// integral. Strategy:
//   * infinite bounds are mapped onto a finite interval (x = a + t/(1-t)),
//     turning them into endpoint singularities;
//   * interior points where f is undefined/infinite, or where adaptive Simpson
//     cannot converge (a pole between grid points), are treated as singular
//     points and the integral is split there;
//   * each singular endpoint is approached through geometric slabs
//     (width 10^-k); the slab contributions must shrink geometrically for the
//     improper integral to be declared convergent, otherwise it is reported as
//     divergent (or undetermined when the contributions oscillate).

export type DefiniteIntegralStatus = 'converged' | 'divergent' | 'undetermined' | 'undefined';

export interface DefiniteIntegralResult {
  status: DefiniteIntegralStatus;
  value: number | null;
  improper: boolean;
  message: string;
}

interface QuadResult {
  value: number;
  ok: boolean;
  failAt: number | null;
}

const MAX_QUAD_EVALS = 100000;

function adaptiveSimpson(f: (x: number) => number, a: number, b: number, tol: number, maxEvals = MAX_QUAD_EVALS): QuadResult {
  const budget = { evals: 0 };
  const evalF = (x: number) => {
    budget.evals++;
    return f(x);
  };
  const fa = evalF(a);
  const fb = evalF(b);
  const m = (a + b) / 2;
  const fm = evalF(m);
  if (![fa, fb, fm].every(Number.isFinite)) {
    const bad = !Number.isFinite(fm) ? m : !Number.isFinite(fa) ? a : b;
    return { value: NaN, ok: false, failAt: bad };
  }
  const whole = ((b - a) / 6) * (fa + 4 * fm + fb);
  let failAt: number | null = null;

  const rec = (l: number, r: number, fl: number, fmid: number, fr: number, s: number, eps: number, depth: number): number => {
    const mid = (l + r) / 2;
    const lm = (l + mid) / 2;
    const rm = (mid + r) / 2;
    const flm = evalF(lm);
    const frm = evalF(rm);
    if (!Number.isFinite(flm) || !Number.isFinite(frm)) {
      if (failAt === null) failAt = !Number.isFinite(flm) ? lm : rm;
      return NaN;
    }
    const left = ((mid - l) / 6) * (fl + 4 * flm + fmid);
    const right = ((r - mid) / 6) * (fmid + 4 * frm + fr);
    const delta = left + right - s;
    if (Math.abs(delta) <= 15 * eps) {
      return left + right + delta / 15;
    }
    if (depth <= 0 || budget.evals > maxEvals) {
      // Out of depth: accept only if the remaining discrepancy is negligible
      // (e.g. a finite jump); a pole leaves a large discrepancy.
      if (Math.abs(delta) > 1e-6 * Math.max(1, Math.abs(left + right))) {
        if (failAt === null) failAt = mid;
      }
      return left + right + delta / 15;
    }
    return (
      rec(l, mid, fl, flm, fmid, left, eps / 2, depth - 1) +
      rec(mid, r, fmid, frm, fr, right, eps / 2, depth - 1)
    );
  };

  // tol is relative to the magnitude of the integral (with a tiny absolute floor)
  const value = rec(a, b, fa, fm, fb, whole, Math.max(tol * Math.abs(whole), 1e-15), 48);
  return { value, ok: failAt === null && Number.isFinite(value), failAt };
}

/**
 * Integral over a slab-sequence approaching a singular endpoint.
 * side 'left'  → singularity at l, integrate (l, r]
 * side 'right' → singularity at r, integrate [l, r)
 */
function integrateTowardSingularity(
  f: (x: number) => number,
  l: number,
  r: number,
  side: 'left' | 'right'
): { status: DefiniteIntegralStatus; value: number | null } {
  const w = r - l;
  const point = (k: number) => (side === 'left' ? l + w * Math.pow(10, -k) : r - w * Math.pow(10, -k));
  // Core region: [l + w/10, r] or [l, r - w/10]
  const core = side === 'left' ? adaptiveSimpson(f, point(1), r, 1e-10) : adaptiveSimpson(f, l, point(1), 1e-10);
  if (!core.ok) return { status: 'undetermined', value: null };
  let total = core.value;
  const contributions: number[] = [];
  const maxK = 14;
  for (let k = 1; k < maxK; k++) {
    const p1 = point(k);
    const p2 = point(k + 1);
    // Stop before the slab width approaches floating-point resolution of the
    // endpoint (sampling noise would otherwise dominate).
    const endpoint = side === 'left' ? l : r;
    if (p1 === p2 || w * Math.pow(10, -(k + 1)) < 1e-9 * Math.abs(endpoint)) break;
    const slab = side === 'left' ? adaptiveSimpson(f, p2, p1, 1e-12) : adaptiveSimpson(f, p1, p2, 1e-12);
    if (!slab.ok) return { status: 'undetermined', value: null };
    contributions.push(slab.value);
    total += slab.value;
    if (!Number.isFinite(total)) return { status: 'divergent', value: null };
  }
  const n = contributions.length;
  if (n < 4) return { status: 'undetermined', value: null };
  const scale = Math.max(1, Math.abs(total));
  const last = contributions.slice(-4);
  const mags = last.map(Math.abs);

  // Contributions already negligible → converged.
  if (mags.slice(-3).every(m => m <= 1e-13 * scale)) return { status: 'converged', value: total };

  const ratios: number[] = [];
  for (let i = 1; i < last.length; i++) ratios.push(mags[i - 1] === 0 ? 0 : mags[i] / mags[i - 1]);
  const sameSign = last.every(c => Math.sign(c) === Math.sign(last[0]));

  // Non-shrinking same-sign contributions → the partial integrals grow without bound.
  if (sameSign && ratios.every(q => q >= 0.95)) return { status: 'divergent', value: null };

  if (ratios.every(q => q < 0.95)) {
    const rho = Math.max(...ratios);
    const tail = (mags[mags.length - 1] * rho) / (1 - rho);
    let value = total;
    if (sameSign) {
      // geometric tail extrapolation (Aitken-style)
      value = total + Math.sign(last[0]) * tail;
    }
    // Require the unresolved tail to be small relative to the result. When the
    // contributions shrink by a steady ratio (power-law singularity) the
    // geometric extrapolation is reliable, so a larger tail is acceptable.
    const steady = sameSign && Math.max(...ratios) - Math.min(...ratios) < 0.02 && rho < 0.9;
    if (tail <= 1e-4 * scale || (steady && tail <= 0.05 * scale)) return { status: 'converged', value };
    return { status: 'undetermined', value: null };
  }
  return { status: 'undetermined', value: null };
}

// Golden-section search for the maximum of |f| on [lo, hi] (|f| is unimodal
// around an isolated pole). Returns the first non-finite point it hits.
function locatePeak(f: (x: number) => number, lo: number, hi: number): number {
  const g = (x: number) => {
    const y = Math.abs(f(x));
    return Number.isNaN(y) ? Infinity : y;
  };
  const phi = (Math.sqrt(5) - 1) / 2;
  let x1 = hi - phi * (hi - lo);
  let x2 = lo + phi * (hi - lo);
  let g1 = g(x1);
  let g2 = g(x2);
  for (let i = 0; i < 200 && hi - lo > 1e-15 * Math.max(1, Math.abs(lo)); i++) {
    if (g1 === Infinity) return x1;
    if (g2 === Infinity) return x2;
    if (g1 > g2) {
      hi = x2;
      x2 = x1;
      g2 = g1;
      x1 = hi - phi * (hi - lo);
      g1 = g(x1);
    } else {
      lo = x1;
      x1 = x2;
      g1 = g2;
      x2 = lo + phi * (hi - lo);
      g2 = g(x2);
    }
  }
  return (lo + hi) / 2;
}

function integrateFinite(
  f: (x: number) => number,
  a: number,
  b: number,
  depth = 0
): { status: DefiniteIntegralStatus; value: number | null; improper: boolean } {
  const N = 400;
  const h = (b - a) / N;
  const badPoints: number[] = [];
  let nanCount = 0;
  for (let i = 0; i <= N; i++) {
    const x = i === N ? b : a + i * h;
    const y = f(x);
    if (!Number.isFinite(y)) {
      badPoints.push(x);
      if (Number.isNaN(y)) nanCount++;
    }
  }
  // f undefined (e.g. not real-valued) on a whole stretch of the interval.
  if (nanCount > 3 || badPoints.length > 6) return { status: 'undefined', value: null, improper: false };

  const interior = badPoints.filter(x => x > a && x < b);
  const leftBad = badPoints.includes(a);
  const rightBad = badPoints.includes(b);

  if (interior.length === 0 && !leftBad && !rightBad) {
    const q = adaptiveSimpson(f, a, b, 1e-10, 30000);
    if (q.ok) return { status: 'converged', value: q.value, improper: false };
    if (q.failAt === null || depth > 3) return { status: 'undetermined', value: null, improper: false };
    // A pole / blow-up between sample points: locate the peak of |f| near the
    // failure point precisely, split there and treat it as a singular point.
    const c = locatePeak(f, Math.max(a, q.failAt - h), Math.min(b, q.failAt + h));
    if (c <= a || c >= b) {
      const res = integrateTowardSingularity(f, a, b, c <= a ? 'left' : 'right');
      return { ...res, improper: true };
    }
    const L = integrateTowardSingularity(f, a, c, 'right');
    const R = integrateTowardSingularity(f, c, b, 'left');
    return { ...combine([L, R]), improper: true };
  }

  // Split at interior singular points.
  const cuts = [a, ...interior, b];
  const parts: { status: DefiniteIntegralStatus; value: number | null }[] = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const l = cuts[i];
    const r = cuts[i + 1];
    const lSing = i === 0 ? leftBad : true;
    const rSing = i === cuts.length - 2 ? rightBad : true;
    if (lSing && rSing) {
      const m = (l + r) / 2;
      parts.push(integrateTowardSingularity(f, l, m, 'left'));
      parts.push(integrateTowardSingularity(f, m, r, 'right'));
    } else if (lSing) {
      parts.push(integrateTowardSingularity(f, l, r, 'left'));
    } else if (rSing) {
      parts.push(integrateTowardSingularity(f, l, r, 'right'));
    } else {
      const sub = integrateFinite(f, l, r, depth + 1);
      parts.push(sub);
    }
  }
  return { ...combine(parts), improper: true };
}

function combine(parts: { status: DefiniteIntegralStatus; value: number | null }[]): { status: DefiniteIntegralStatus; value: number | null } {
  if (parts.some(p => p.status === 'undefined')) return { status: 'undefined', value: null };
  if (parts.some(p => p.status === 'divergent')) return { status: 'divergent', value: null };
  if (parts.some(p => p.status === 'undetermined')) return { status: 'undetermined', value: null };
  return { status: 'converged', value: parts.reduce((s, p) => s + (p.value as number), 0) };
}

/**
 * Definite (possibly improper) integral of f over [a, b]. a and b may be ±Infinity.
 * Never returns a finite value for an integral it cannot show converges.
 */
export function integrateDefinite(f: (x: number) => number, a: number, b: number): DefiniteIntegralResult {
  if (Number.isNaN(a) || Number.isNaN(b)) {
    return { status: 'undefined', value: null, improper: false, message: 'Invalid integration bounds.' };
  }
  if (a === b) return { status: 'converged', value: 0, improper: false, message: 'Equal bounds: the integral is 0.' };
  if (a > b) {
    const r = integrateDefinite(f, b, a);
    return { ...r, value: r.value === null ? null : -r.value };
  }

  const safe = (x: number) => {
    const y = f(x);
    return typeof y === 'number' ? y : NaN;
  };
  let res: { status: DefiniteIntegralStatus; value: number | null; improper: boolean };

  if (a === -Infinity && b === Infinity) {
    const left = integrateDefinite(f, -Infinity, 0);
    const right = integrateDefinite(f, 0, Infinity);
    const c = combine([left, right]);
    res = { ...c, improper: true };
  } else if (b === Infinity) {
    // x = a + t/(1-t), dx = dt/(1-t)^2, t in [0, 1)
    const g = (t: number) => (t >= 1 ? NaN : safe(a + t / (1 - t)) / ((1 - t) * (1 - t)));
    const r = integrateTowardSingularity(g, 0, 1, 'right');
    res = { ...r, improper: true };
  } else if (a === -Infinity) {
    // x = b - t/(1-t)
    const g = (t: number) => (t >= 1 ? NaN : safe(b - t / (1 - t)) / ((1 - t) * (1 - t)));
    const r = integrateTowardSingularity(g, 0, 1, 'right');
    res = { ...r, improper: true };
  } else {
    res = integrateFinite(safe, a, b);
  }

  const kind = res.improper ? 'Improper integral' : 'Integral';
  const message =
    res.status === 'converged'
      ? `${kind} converges.`
      : res.status === 'divergent'
        ? `${kind} diverges (the area is unbounded).`
        : res.status === 'undefined'
          ? 'The integrand is undefined (not real-valued) on part of the interval.'
          : `${kind} could not be shown to converge numerically (oscillating or too slowly converging). No value is reported.`;
  return { status: res.status, value: res.status === 'converged' ? res.value : null, improper: res.improper, message };
}

// ==========================================
// 2c. Numerical limit analysis
// ==========================================

export type LimitSideStatus = 'converges' | 'diverges_pos' | 'diverges_neg' | 'oscillates' | 'undefined';

export interface LimitSequenceAnalysis {
  status: LimitSideStatus;
  value: number | null;
}

/**
 * Classify a sequence of f-values sampled ever closer to the limit point.
 * Converges only when successive values settle; growth without bound is
 * reported as ±∞, anything else as oscillating / non-existent.
 */
export function analyzeLimitSequence(values: number[]): LimitSequenceAnalysis {
  const vals = values.slice(-4);
  if (vals.length < 3) return { status: 'undefined', value: null };
  if (vals.some(v => Number.isNaN(v))) return { status: 'undefined', value: null };
  const lastV = vals[vals.length - 1];
  if (lastV === Infinity) return { status: 'diverges_pos', value: null };
  if (lastV === -Infinity) return { status: 'diverges_neg', value: null };
  if (vals.some(v => !Number.isFinite(v))) return { status: 'oscillates', value: null };

  const diffs: number[] = [];
  for (let i = 1; i < vals.length; i++) diffs.push(vals[i] - vals[i - 1]);
  const dLast = Math.abs(diffs[diffs.length - 1]);
  const dPrev = Math.abs(diffs[diffs.length - 2]);
  const tol = 1e-3 * (1 + Math.abs(lastV));

  if (dLast <= tol && dPrev <= 10 * tol) {
    // Aitken Δ² extrapolation when the differences shrink by a steady ratio
    // (e.g. errors proportional to h or 1/x); otherwise use the sample whose
    // change from its predecessor is smallest (least affected by round-off).
    const d1 = diffs[diffs.length - 2];
    const d2 = diffs[diffs.length - 1];
    let value = lastV;
    if (d1 !== 0 && d2 !== 0) {
      const r1 = d2 / d1;
      const r0 = diffs.length >= 3 && diffs[diffs.length - 3] !== 0 ? d1 / diffs[diffs.length - 3] : r1;
      if (r1 > 0 && r1 < 0.95 && Math.abs(r1 - r0) < 0.05 + 0.1 * Math.abs(r1)) {
        value = lastV - (d2 * d2) / (d2 - d1);
      } else {
        let best = diffs.length - 1;
        for (let i = 0; i < diffs.length; i++) if (Math.abs(diffs[i]) < Math.abs(diffs[best])) best = i;
        value = vals[best + 1];
      }
    }
    if (Math.abs(value) < 1e-9) value = 0;
    return { status: 'converges', value };
  }

  const sameSign = diffs.every(d => d !== 0 && Math.sign(d) === Math.sign(diffs[0]));
  const growing = Math.abs(vals[vals.length - 1]) > Math.abs(vals[0]);
  const notShrinking = diffs.slice(1).every((d, i) => Math.abs(d) >= 0.5 * Math.abs(diffs[i]));
  if (sameSign && growing && notShrinking) {
    return { status: diffs[0] > 0 ? 'diverges_pos' : 'diverges_neg', value: null };
  }
  return { status: 'oscillates', value: null };
}

export interface LimitResult {
  /** 'exists' with a finite value, '+inf' / '-inf' (limit is infinite), or 'dne' */
  kind: 'exists' | '+inf' | '-inf' | 'dne';
  value: number | null;
  left: LimitSequenceAnalysis | null;
  right: LimitSequenceAnalysis | null;
  message: string;
  samples: { h: number; xLeft: number; yLeft: number; xRight: number; yRight: number }[];
}

const describeSide = (s: LimitSequenceAnalysis): string => {
  switch (s.status) {
    case 'converges': return `→ ${(s.value as number).toPrecision(8)}`;
    case 'diverges_pos': return '→ +∞';
    case 'diverges_neg': return '→ −∞';
    case 'oscillates': return 'oscillates / does not settle';
    default: return 'undefined';
  }
};

/** Numerically analyse lim_{x→c} f(x). c may be ±Infinity. */
export function computeLimit(f: (x: number) => number, c: number): LimitResult {
  const safe = (x: number) => {
    try {
      const y = f(x);
      return typeof y === 'number' ? y : NaN;
    } catch {
      return NaN;
    }
  };

  if (!Number.isFinite(c)) {
    const sgn = c > 0 ? 1 : -1;
    const xs = [1, 2, 3, 4, 5, 6, 7].map(k => sgn * Math.pow(10, k));
    const ys = xs.map(safe);
    const seq = analyzeLimitSequence(ys);
    const samples = xs.map((x, i) => ({ h: x, xLeft: x, yLeft: ys[i], xRight: NaN, yRight: NaN }));
    const where = sgn > 0 ? '+∞' : '−∞';
    if (seq.status === 'converges') {
      return { kind: 'exists', value: seq.value, left: seq, right: null, samples, message: `Limit exists: f(x) → ${(seq.value as number).toPrecision(8)} as x → ${where} (numerical estimate).` };
    }
    if (seq.status === 'diverges_pos' || seq.status === 'diverges_neg') {
      const k = seq.status === 'diverges_pos' ? '+inf' : '-inf';
      return { kind: k, value: null, left: seq, right: null, samples, message: `No finite limit: f(x) grows without bound (${k === '+inf' ? '+∞' : '−∞'}) as x → ${where}.` };
    }
    return { kind: 'dne', value: null, left: seq, right: null, samples, message: seq.status === 'undefined' ? `f(x) is undefined for large |x|; limit does not exist.` : `Limit does not exist: f(x) oscillates / does not settle as x → ${where}.` };
  }

  const hs = [1e-1, 1e-2, 1e-3, 1e-4, 1e-5, 1e-6];
  const samples = hs.map(h => {
    const step = h * Math.max(1, Math.abs(c));
    return { h: step, xLeft: c - step, yLeft: safe(c - step), xRight: c + step, yRight: safe(c + step) };
  });
  const left = analyzeLimitSequence(samples.map(s => s.yLeft));
  const right = analyzeLimitSequence(samples.map(s => s.yRight));
  const sides = `Left-hand ${describeSide(left)}; right-hand ${describeSide(right)}.`;

  if (left.status === 'converges' && right.status === 'converges') {
    const L = left.value as number;
    const R = right.value as number;
    if (Math.abs(L - R) <= 1e-3 * (1 + Math.max(Math.abs(L), Math.abs(R)))) {
      const v = (L + R) / 2;
      return { kind: 'exists', value: v, left, right, samples, message: `Limit exists: both sides approach ≈ ${v.toPrecision(8)} (numerical estimate).` };
    }
    return { kind: 'dne', value: null, left, right, samples, message: `Limit does not exist: one-sided limits differ. ${sides}` };
  }
  if (left.status === right.status && (left.status === 'diverges_pos' || left.status === 'diverges_neg')) {
    const k = left.status === 'diverges_pos' ? '+inf' : '-inf';
    return { kind: k, value: null, left, right, samples, message: `No finite limit: f(x) → ${k === '+inf' ? '+∞' : '−∞'} from both sides (vertical asymptote).` };
  }
  return { kind: 'dne', value: null, left, right, samples, message: `Limit does not exist. ${sides}` };
}

// ==========================================
// 3. First-Order ODE Solvers (dy/dx = f(x, y))
// ==========================================

export interface ODEStep {
  step: number;
  x: number;
  y: number;
}

// Euler Method
export function solveEuler(
  f: (x: number, y: number) => number,
  x0: number,
  y0: number,
  xEnd: number,
  h: number
): ODEStep[] {
  const steps: ODEStep[] = [{ step: 0, x: x0, y: y0 }];
  let currentX = x0;
  let currentY = y0;
  let i = 1;

  while (currentX < xEnd - 1e-10) {
    const dydx = f(currentX, currentY);
    currentY = currentY + h * dydx;
    currentX = currentX + h;
    steps.push({ step: i, x: currentX, y: currentY });
    i++;
  }

  return steps;
}

// Improved Euler Method (Heun's)
export function solveImprovedEuler(
  f: (x: number, y: number) => number,
  x0: number,
  y0: number,
  xEnd: number,
  h: number
): ODEStep[] {
  const steps: ODEStep[] = [{ step: 0, x: x0, y: y0 }];
  let currentX = x0;
  let currentY = y0;
  let i = 1;

  while (currentX < xEnd - 1e-10) {
    const k1 = f(currentX, currentY);
    const yPredict = currentY + h * k1;
    const k2 = f(currentX + h, yPredict);
    
    currentY = currentY + (h / 2) * (k1 + k2);
    currentX = currentX + h;
    steps.push({ step: i, x: currentX, y: currentY });
    i++;
  }

  return steps;
}

// Runge-Kutta 4th Order (RK4)
export function solveRK4(
  f: (x: number, y: number) => number,
  x0: number,
  y0: number,
  xEnd: number,
  h: number
): ODEStep[] {
  const steps: ODEStep[] = [{ step: 0, x: x0, y: y0 }];
  let currentX = x0;
  let currentY = y0;
  let i = 1;

  while (currentX < xEnd - 1e-10) {
    const k1 = f(currentX, currentY);
    const k2 = f(currentX + h / 2, currentY + (h * k1) / 2);
    const k3 = f(currentX + h / 2, currentY + (h * k2) / 2);
    const k4 = f(currentX + h, currentY + h * k3);

    currentY = currentY + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    currentX = currentX + h;
    steps.push({ step: i, x: currentX, y: currentY });
    i++;
  }

  return steps;
}


// ==========================================
// 4. Cooley-Tukey Fast Fourier Transform (FFT)
// ==========================================

export interface FFTResult {
  frequencies: number[];
  real: number[];
  imag: number[];
  magnitudes: number[];
  powerSpectrum: number[];
  dominantFrequency: number;
}

// Complex helper class inside the namespace
class Complex {
  re: number;
  im: number;
  constructor(re: number, im: number) {
    this.re = re;
    this.im = im;
  }

  add(other: Complex): Complex {
    return new Complex(this.re + other.re, this.im + other.im);
  }

  sub(other: Complex): Complex {
    return new Complex(this.re - other.re, this.im - other.im);
  }

  mul(other: Complex): Complex {
    return new Complex(
      this.re * other.re - this.im * other.im,
      this.re * other.im + this.im * other.re
    );
  }

  magnitude(): number {
    return Math.sqrt(this.re * this.re + this.im * this.im);
  }
}

// Cooley-Tukey 1D FFT
function fftCooleyTukey(buffer: Complex[]): Complex[] {
  const n = buffer.length;
  if (n <= 1) return buffer;

  const even: Complex[] = [];
  const odd: Complex[] = [];
  for (let i = 0; i < n; i++) {
    if (i % 2 === 0) even.push(buffer[i]);
    else odd.push(buffer[i]);
  }

  const q = fftCooleyTukey(even);
  const r = fftCooleyTukey(odd);

  const out = Array(n).fill(null);
  for (let k = 0; k < n / 2; k++) {
    const th = (-2 * Math.PI * k) / n;
    const wk = new Complex(Math.cos(th), Math.sin(th));
    const term = wk.mul(r[k]);
    out[k] = q[k].add(term);
    out[k + n / 2] = q[k].sub(term);
  }

  return out;
}

export function computeFFT(signal: number[], samplingFreq: number): FFTResult {
  const n = signal.length;
  
  // Zero pad to next power of 2
  let power2Size = 1;
  while (power2Size < n) power2Size *= 2;

  const complexBuffer = Array(power2Size).fill(0).map((_, idx) => {
    const val = idx < n ? signal[idx] : 0; // Pad zero if out of bounds
    return new Complex(val, 0);
  });

  const fftOutput = fftCooleyTukey(complexBuffer);
  const halfSize = power2Size / 2;

  const frequencies: number[] = [];
  const real: number[] = [];
  const imag: number[] = [];
  const magnitudes: number[] = [];
  const powerSpectrum: number[] = [];

  let maxMag = -1;
  let dominantIdx = 0;

  for (let i = 0; i <= halfSize; i++) {
    const freq = (i * samplingFreq) / power2Size;
    const c = fftOutput[i];
    const mag = c.magnitude() / (n / 2); // Normalize amplitude

    frequencies.push(freq);
    real.push(c.re);
    imag.push(c.im);
    magnitudes.push(mag);
    powerSpectrum.push(mag * mag);

    // Skip DC component for dominant frequency detection
    if (i > 0 && mag > maxMag) {
      maxMag = mag;
      dominantIdx = i;
    }
  }

  const dominantFrequency = frequencies[dominantIdx] || 0;

  return {
    frequencies,
    real,
    imag,
    magnitudes,
    powerSpectrum,
    dominantFrequency
  };
}


// ==========================================
// 5. Simplex Linear Programming Solver
// ==========================================

export interface LPResult {
  optimalValue: number | null;
  variables: Record<string, number>;
  slack: number[];
  status: 'optimal' | 'unbounded' | 'infeasible' | 'max_iterations_reached';
}

// Two-phase Simplex Solver for constraints of the form A * x <= b, x >= 0.
// Maximize (or minimize) Z = c * x.
// Negative right-hand sides are allowed (equivalent to >= constraints); phase 1
// finds a feasible basis with artificial variables and reports 'infeasible'
// when none exists. Bland's rule is used to prevent cycling on degenerate
// problems, and a tolerance guards against floating-point noise.
export function solveSimplexLP(
  objective: number[], // c coefficients
  constraints: number[][], // A coefficients
  rhs: number[], // b bounds
  minimize: boolean = false
): LPResult {
  const EPS = 1e-9;
  const numVars = objective.length;
  const m = constraints.length;
  const fail = (status: LPResult['status']): LPResult => ({ optimalValue: null, variables: {}, slack: [], status });

  // Rows with negative RHS are multiplied by -1 → slack coefficient -1 (surplus)
  // and they need an artificial variable to start phase 1.
  const flipped = rhs.map(v => v < 0);
  const artRows = flipped.map((f, i) => (f ? i : -1)).filter(i => i >= 0);
  const numArt = artRows.length;
  const slackStart = numVars;
  const artStart = numVars + m;
  const numCols = numVars + m + numArt + 1; // + RHS
  const rhsCol = numCols - 1;

  const T: number[][] = [];
  const basis: number[] = [];
  for (let i = 0; i < m; i++) {
    const row = Array(numCols).fill(0);
    const sgn = flipped[i] ? -1 : 1;
    for (let j = 0; j < numVars; j++) row[j] = sgn * (constraints[i][j] || 0);
    row[slackStart + i] = sgn;
    row[rhsCol] = sgn * rhs[i];
    const artIdx = artRows.indexOf(i);
    if (artIdx >= 0) {
      row[artStart + artIdx] = 1;
      basis.push(artStart + artIdx);
    } else {
      basis.push(slackStart + i);
    }
    T.push(row);
  }

  const pivot = (pr: number, pc: number) => {
    const p = T[pr][pc];
    for (let j = 0; j < numCols; j++) T[pr][j] /= p;
    for (let i = 0; i < T.length; i++) {
      if (i === pr) continue;
      const factor = T[i][pc];
      if (Math.abs(factor) < 1e-15) continue;
      for (let j = 0; j < numCols; j++) T[i][j] -= factor * T[pr][j];
    }
    basis[pr] = pc;
  };

  // Runs simplex on objective row `objRow` (stored as the last row of T, in
  // "reduced cost" form: entering column has a negative entry). allowed(j)
  // restricts which columns may enter.
  const runSimplex = (allowed: (j: number) => boolean): 'optimal' | 'unbounded' | 'max_iterations_reached' => {
    const obj = T.length - 1;
    for (let iter = 0; iter < 5000; iter++) {
      // Bland's rule: smallest-index column with negative reduced cost.
      let pc = -1;
      for (let j = 0; j < rhsCol; j++) {
        if (allowed(j) && T[obj][j] < -EPS) {
          pc = j;
          break;
        }
      }
      if (pc === -1) return 'optimal';
      let pr = -1;
      let best = Infinity;
      for (let i = 0; i < m; i++) {
        const a = T[i][pc];
        if (a > EPS) {
          const ratio = T[i][rhsCol] / a;
          if (ratio < best - EPS || (Math.abs(ratio - best) <= EPS && pr !== -1 && basis[i] < basis[pr])) {
            best = ratio;
            pr = i;
          }
        }
      }
      if (pr === -1) return 'unbounded';
      pivot(pr, pc);
    }
    return 'max_iterations_reached';
  };

  // ---- Phase 1: minimise sum of artificials (maximise -sum) ----
  if (numArt > 0) {
    const w = Array(numCols).fill(0);
    for (let k = 0; k < numArt; k++) w[artStart + k] = 1;
    // make reduced costs consistent with the artificial basis
    for (const i of artRows) {
      for (let j = 0; j < numCols; j++) w[j] -= T[i][j];
    }
    T.push(w);
    const st = runSimplex(() => true);
    if (st === 'max_iterations_reached') return fail(st);
    const phase1Obj = -T[T.length - 1][rhsCol];
    if (phase1Obj > 1e-7 * Math.max(1, ...rhs.map(Math.abs))) return fail('infeasible');
    T.pop();
    // Drive any artificial still in the basis (at zero level) out of it.
    for (let i = 0; i < m; i++) {
      if (basis[i] >= artStart) {
        let pc = -1;
        for (let j = 0; j < artStart; j++) {
          if (Math.abs(T[i][j]) > EPS) {
            pc = j;
            break;
          }
        }
        if (pc >= 0) pivot(i, pc);
        // else: redundant constraint row; the artificial stays at 0 and is never allowed to re-enter
      }
    }
  }

  // ---- Phase 2: original objective ----
  const objCoeffs = objective.map(c => (minimize ? -c : c));
  const z = Array(numCols).fill(0);
  for (let j = 0; j < numVars; j++) z[j] = -objCoeffs[j];
  for (let i = 0; i < m; i++) {
    const bj = basis[i];
    const coef = z[bj];
    if (coef !== 0) {
      for (let j = 0; j < numCols; j++) z[j] -= coef * T[i][j];
    }
  }
  T.push(z);
  const st2 = runSimplex(j => j < artStart);
  if (st2 !== 'optimal') return fail(st2);

  const clean = (v: number) => (Math.abs(v) < 1e-10 ? 0 : v);
  const variables: Record<string, number> = {};
  for (let j = 0; j < numVars; j++) {
    const rowIdx = basis.indexOf(j);
    variables[`x${j + 1}`] = rowIdx !== -1 ? clean(T[rowIdx][rhsCol]) : 0;
  }

  // Slack_i = b_i - (A x)_i  (>= 0 for every satisfied constraint)
  const slack: number[] = constraints.map((row, i) => {
    let lhs = 0;
    for (let j = 0; j < numVars; j++) lhs += (row[j] || 0) * variables[`x${j + 1}`];
    return clean(rhs[i] - lhs);
  });

  let optimalValue = 0;
  for (let j = 0; j < numVars; j++) optimalValue += objective[j] * variables[`x${j + 1}`];
  optimalValue = clean(optimalValue);

  return { optimalValue, variables, slack, status: 'optimal' };
}


// ==========================================
// 6. Polynomial & Exponential Regressions
// ==========================================

export interface RegressionModelResult {
  equation: string;
  r2: number;
  points: { x: number; y: number; predicted: number; residual: number }[];
}

// Solve linear systems via Gaussian Elimination (used for polynomial fits)
function solveLinearSystem(A: number[][], B: number[]): number[] {
  const n = B.length;
  for (let i = 0; i < n; i++) {
    // Find pivot row
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) maxRow = k;
    }
    // Swap rows
    const tempA = A[i]; A[i] = A[maxRow]; A[maxRow] = tempA;
    const tempB = B[i]; B[i] = B[maxRow]; B[maxRow] = tempB;

    // Eliminate columns below
    for (let k = i + 1; k < n; k++) {
      const factor = A[k][i] / A[i][i];
      for (let j = i; j < n; j++) {
        A[k][j] -= factor * A[i][j];
      }
      B[k] -= factor * B[i];
    }
  }

  // Back substitution
  const X = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = 0;
    for (let j = i + 1; j < n; j++) {
      sum += A[i][j] * X[j];
    }
    X[i] = (B[i] - sum) / A[i][i];
  }
  return X;
}

// Polynomial Regression (Degree d)
export function fitPolynomial(x: number[], y: number[], degree: number): RegressionModelResult {
  const n = x.length;
  const m = degree + 1;

  // Build X^T * X matrix and X^T * Y vector
  const XT_X = Array(m).fill(0).map(() => Array(m).fill(0));
  const XT_Y = Array(m).fill(0);

  for (let i = 0; i < m; i++) {
    for (let j = 0; j < m; j++) {
      let sumPowers = 0;
      for (let k = 0; k < n; k++) {
        sumPowers += Math.pow(x[k], i + j);
      }
      XT_X[i][j] = sumPowers;
    }

    let sumYPower = 0;
    for (let k = 0; k < n; k++) {
      sumYPower += y[k] * Math.pow(x[k], i);
    }
    XT_Y[i] = sumYPower;
  }

  // Coefficients: beta = [c, b, a] for y = ax^2 + bx + c
  const beta = solveLinearSystem(XT_X, XT_Y);

  const predict = (xVal: number) => {
    return beta.reduce((sum, coeff, power) => sum + coeff * Math.pow(xVal, power), 0);
  };

  // Compute R2
  const meanY = y.reduce((s, curr) => s + curr, 0) / n;
  let ssTot = 0;
  let ssRes = 0;

  const points = x.map((xVal, idx) => {
    const predicted = predict(xVal);
    const residual = y[idx] - predicted;
    ssTot += Math.pow(y[idx] - meanY, 2);
    ssRes += Math.pow(y[idx] - predicted, 2);
    return { x: xVal, y: y[idx], predicted, residual };
  });

  const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;

  // Build Equation Text
  // e.g. y = 2.30x^2 + 1.20x + 0.50
  const eqTerms = beta.map((coeff, power) => {
    if (power === 0) return `${coeff.toFixed(3)}`;
    if (power === 1) return `${coeff.toFixed(3)}x`;
    return `${coeff.toFixed(3)}x^${power}`;
  }).reverse();

  return {
    equation: `y = ` + eqTerms.join(' + ').replace(/\+ -/g, '- '),
    r2,
    points
  };
}

// Exponential Regression: y = a * e^(b * x)
export function fitExponential(x: number[], y: number[]): RegressionModelResult {
  const n = x.length;
  // Linearize: ln(y) = ln(a) + b * x
  const lny = y.map(val => Math.log(val));

  // Perform Linear regression on (x, lny)
  let sumX = 0, sumY = 0, sumXX = 0, sumXY = 0;
  for (let i = 0; i < n; i++) {
    sumX += x[i];
    sumY += lny[i];
    sumXX += x[i] * x[i];
    sumXY += x[i] * lny[i];
  }

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  const a = Math.exp(intercept);
  const b = slope;

  const predict = (xVal: number) => a * Math.exp(b * xVal);

  const meanY = y.reduce((s, curr) => s + curr, 0) / n;
  let ssTot = 0;
  let ssRes = 0;

  const points = x.map((xVal, idx) => {
    const predicted = predict(xVal);
    const residual = y[idx] - predicted;
    ssTot += Math.pow(y[idx] - meanY, 2);
    ssRes += Math.pow(y[idx] - predicted, 2);
    return { x: xVal, y: y[idx], predicted, residual };
  });

  const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;

  return {
    equation: `y = ${a.toFixed(4)} * e^(${b.toFixed(4)}x)`,
    r2,
    points
  };
}


// ==========================================
// 7. Extended Probability Distributions
// ==========================================

// Poisson Distribution
export function poissonPMF(k: number, lambda: number): number {
  if (k < 0 || lambda <= 0) return 0;
  // PMF = (lambda^k * e^-lambda) / k!
  // To prevent numerical overflow, use logs: e^(k*ln(lambda) - lambda - ln(k!))
  let logFactorial = 0;
  for (let i = 2; i <= k; i++) logFactorial += Math.log(i);

  return Math.exp(k * Math.log(lambda) - lambda - logFactorial);
}

export function poissonCDF(k: number, lambda: number): number {
  let sum = 0;
  for (let i = 0; i <= k; i++) {
    sum += poissonPMF(i, lambda);
  }
  return sum;
}

// Exponential Distribution
export function exponentialPDF(x: number, lambda: number): number {
  if (x < 0 || lambda <= 0) return 0;
  return lambda * Math.exp(-lambda * x);
}

export function exponentialCDF(x: number, lambda: number): number {
  if (x < 0 || lambda <= 0) return 0;
  return 1 - Math.exp(-lambda * x);
}
