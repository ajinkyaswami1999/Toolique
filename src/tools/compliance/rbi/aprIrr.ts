/**
 * APR via the internal rate of return (IRR) of actual cash flows, as required for
 * the Key Facts Statement (RBI circular DOR.STR.REC.13/13.03.00/2024-25 dated
 * 15 Apr 2024, referenced by the RBI (Digital Lending) Directions, 2025).
 * The periodic IRR is annualised by multiplying by the number of periods per year
 * (as in the RBI KFS illustration - verify against the current circular); the
 * effective annual rate is also returned for reference.
 */

/** IRR per period for cash flows at t = 0, 1, 2, ... (bisection, robust). */
export function irr(cashFlows: number[]): number | null {
  if (cashFlows.length < 2) return null;
  const npv = (r: number) => cashFlows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + r, t), 0);
  let lo = -0.9999;
  let hi = 10;
  let fLo = npv(lo);
  const fHi = npv(hi);
  if (!Number.isFinite(fLo) || !Number.isFinite(fHi) || fLo * fHi > 0) return null;
  for (let i = 0; i < 300; i++) {
    const mid = (lo + hi) / 2;
    const fMid = npv(mid);
    if (Math.abs(fMid) < 1e-9) return mid;
    if (fLo * fMid < 0) hi = mid;
    else {
      lo = mid;
      fLo = fMid;
    }
  }
  return (lo + hi) / 2;
}

export interface LoanInputs {
  principal: number;
  tenorMonths: number;
  nominalAnnualRatePct: number;
  /** All upfront charges deducted or collected at disbursal (fees, third-party charges, taxes). */
  upfrontCharges: number;
}

export interface AprResult {
  monthlyEmi: number;
  netDisbursed: number;
  totalInterest: number;
  monthlyIrr: number | null;
  aprPct: number | null;
  effectiveAnnualPct: number | null;
}

export function computeApr({ principal, tenorMonths, nominalAnnualRatePct, upfrontCharges }: LoanInputs): AprResult {
  const n = Math.max(1, Math.round(tenorMonths));
  const r = nominalAnnualRatePct / 12 / 100;
  const emi = r > 0 ? (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : principal / n;
  const netDisbursed = principal - upfrontCharges;
  const flows = [-netDisbursed, ...Array.from({ length: n }, () => emi)];
  const m = netDisbursed > 0 ? irr(flows) : null;
  return {
    monthlyEmi: emi,
    netDisbursed,
    totalInterest: emi * n - principal,
    monthlyIrr: m,
    aprPct: m === null ? null : m * 12 * 100,
    effectiveAnnualPct: m === null ? null : (Math.pow(1 + m, 12) - 1) * 100,
  };
}
