import { describe, it, expect } from 'vitest';
import {
  solveBisection,
  solveNewtonRaphson,
  solveSecant,
  solveSimplexLP,
  integrateDefinite,
  computeLimit,
} from './mathAdvanced';

describe('root finders', () => {
  it('bisection finds a real root', () => {
    const r = solveBisection(x => x ** 3 - x - 2, 1, 2, 1e-8);
    expect(r.converged).toBe(true);
    expect(r.root).toBeCloseTo(1.5213797, 6);
  });

  it('bisection reports missing sign change instead of a value', () => {
    const r = solveBisection(x => x * x + 1, -1, 1);
    expect(r.converged).toBe(false);
    expect(r.root).toBeNull();
  });

  it('bisection does not report a pole as a root', () => {
    const r = solveBisection(x => 1 / (x - 0.3), 0, 1);
    expect(r.converged).toBe(false);
    expect(r.root).toBeNull();
  });

  it('bisection returns an exact bound root', () => {
    const r = solveBisection(x => x - 1, 1, 3);
    expect(r.root).toBe(1);
  });

  it('newton guards a zero derivative', () => {
    const r = solveNewtonRaphson(x => x * x - 4, 0);
    expect(r.converged).toBe(false);
    expect(r.root).toBeNull();
  });

  it('newton returns null when it does not converge', () => {
    // x^2 + 1 has no real root; Newton wanders
    const r = solveNewtonRaphson(x => x * x + 1, 0.5, 1e-8, 30);
    expect(r.converged).toBe(false);
    expect(r.root).toBeNull();
  });

  it('newton converges on a simple root', () => {
    const r = solveNewtonRaphson(x => x * x - 2, 1, 1e-10);
    expect(r.converged).toBe(true);
    expect(r.root).toBeCloseTo(Math.SQRT2, 8);
  });

  it('secant converges and reports failure for no root', () => {
    expect(solveSecant(x => x * x - 2, 1, 2, 1e-10).root).toBeCloseTo(Math.SQRT2, 8);
    const bad = solveSecant(x => x * x + 1, -1, 1);
    expect(bad.converged).toBe(false);
    expect(bad.root).toBeNull();
  });
});

describe('two-phase simplex', () => {
  it('solves the classic Wyndor problem', () => {
    const r = solveSimplexLP([3, 5], [[1, 0], [0, 2], [3, 2]], [4, 12, 18]);
    expect(r.status).toBe('optimal');
    expect(r.optimalValue).toBeCloseTo(36, 9);
    expect(r.variables.x1).toBeCloseTo(2, 9);
    expect(r.variables.x2).toBeCloseTo(6, 9);
    expect(r.slack[0]).toBeCloseTo(2, 9);
  });

  it('detects an unbounded problem', () => {
    const r = solveSimplexLP([1, 1], [[1, -1]], [1]);
    expect(r.status).toBe('unbounded');
  });

  it('detects an infeasible problem', () => {
    // x1 + x2 <= 1 and -x1 - x2 <= -3 (i.e. x1 + x2 >= 3)
    const r = solveSimplexLP([1, 1], [[1, 1], [-1, -1]], [1, -3]);
    expect(r.status).toBe('infeasible');
  });

  it('handles >= constraints via negative RHS when minimising', () => {
    // minimise 2x1 + 3x2  s.t. x1 + x2 >= 4, x1 <= 3
    const r = solveSimplexLP([2, 3], [[-1, -1], [1, 0]], [-4, 3], true);
    expect(r.status).toBe('optimal');
    expect(r.optimalValue).toBeCloseTo(9, 9);
    expect(r.variables.x1).toBeCloseTo(3, 9);
    expect(r.variables.x2).toBeCloseTo(1, 9);
  });

  it('terminates on a degenerate problem (Beale cycling example)', () => {
    const r = solveSimplexLP(
      [0.75, -150, 0.02, -6],
      [
        [0.25, -60, -0.04, 9],
        [0.5, -90, -0.02, 3],
        [0, 0, 1, 0],
      ],
      [0, 0, 1]
    );
    expect(r.status).toBe('optimal');
    expect(r.optimalValue).toBeCloseTo(0.05, 9);
  });
});

describe('integrateDefinite', () => {
  it('integrates a proper integral', () => {
    const r = integrateDefinite(x => x * x - 2 * x + 1, 0, 3);
    expect(r.status).toBe('converged');
    expect(r.value).toBeCloseTo(3, 8);
  });

  it('reports divergence across an interior pole (1/x^2 on [-1, 1])', () => {
    const r = integrateDefinite(x => 1 / (x * x), -1, 1);
    expect(r.status).toBe('divergent');
    expect(r.value).toBeNull();
  });

  it('reports divergence for a pole between grid points', () => {
    const r = integrateDefinite(x => 1 / (x - 0.3333), 0, 1);
    expect(r.value).toBeNull();
    expect(r.status).not.toBe('converged');
  });

  it('converges for an integrable endpoint singularity (1/sqrt(x))', () => {
    const r = integrateDefinite(x => 1 / Math.sqrt(x), 0, 1);
    expect(r.status).toBe('converged');
    expect(r.improper).toBe(true);
    expect(r.value as number).toBeCloseTo(2, 4);
  });

  it('diverges for 1/x on [0, 1]', () => {
    expect(integrateDefinite(x => 1 / x, 0, 1).status).toBe('divergent');
  });

  it('handles infinite bounds', () => {
    const conv = integrateDefinite(x => 1 / (x * x), 1, Infinity);
    expect(conv.status).toBe('converged');
    expect(conv.value as number).toBeCloseTo(1, 5);
    expect(integrateDefinite(x => 1 / x, 1, Infinity).status).toBe('divergent');
    const gauss = integrateDefinite(x => Math.exp(-x * x), -Infinity, Infinity);
    expect(gauss.value as number).toBeCloseTo(Math.sqrt(Math.PI), 5);
  });

  it('flips sign for reversed bounds and reports undefined domains', () => {
    expect(integrateDefinite(x => x, 2, 0).value as number).toBeCloseTo(-2, 8);
    expect(integrateDefinite(x => Math.sqrt(x), -1, 1).status).toBe('undefined');
  });
});

describe('computeLimit', () => {
  it('finds sin(x)/x -> 1', () => {
    const r = computeLimit(x => Math.sin(x) / x, 0);
    expect(r.kind).toBe('exists');
    expect(r.value as number).toBeCloseTo(1, 6);
  });

  it('reports one-sided mismatch as DNE (|x|/x)', () => {
    const r = computeLimit(x => Math.abs(x) / x, 0);
    expect(r.kind).toBe('dne');
    expect(r.value).toBeNull();
  });

  it('reports 1/x^2 at 0 as +infinity, not a finite number', () => {
    const r = computeLimit(x => 1 / (x * x), 0);
    expect(r.kind).toBe('+inf');
    expect(r.value).toBeNull();
  });

  it('reports 1/x at 0 as DNE (opposite infinities)', () => {
    expect(computeLimit(x => 1 / x, 0).kind).toBe('dne');
  });

  it('reports sin(1/x) as DNE', () => {
    expect(computeLimit(x => Math.sin(1 / x), 0).kind).toBe('dne');
  });

  it('limits at infinity', () => {
    const e = computeLimit(x => Math.pow(1 + 1 / x, x), Infinity);
    expect(e.kind).toBe('exists');
    expect(e.value as number).toBeCloseTo(Math.E, 4);
    expect(computeLimit(x => x * x, Infinity).kind).toBe('+inf');
    expect(computeLimit(x => Math.log(x), Infinity).kind).toBe('+inf');
    expect(computeLimit(x => Math.sin(x), Infinity).kind).toBe('dne');
  });
});
