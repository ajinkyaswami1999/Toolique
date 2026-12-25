/**
 * Listed equity / equity mutual fund capital gains (STT paid) — rates for transfers on or after
 * 23 Jul 2024 (Finance (No. 2) Act 2024), unchanged for FY 2025-26 and FY 2026-27:
 * - Short-term (held ≤ 12 months), s.111A: 20%.
 * - Long-term (held > 12 months), s.112A: 12.5% on gains above ₹1,25,000 per financial year.
 * Plus 4% Health & Education Cess (surcharge ignored). Debt funds bought after 1 Apr 2023 and FD
 * interest are taxed at slab rates.
 */

export const EQUITY_STCG_RATE = 0.2;
export const EQUITY_LTCG_RATE = 0.125;
export const EQUITY_LTCG_EXEMPTION = 125000;
export const LONG_TERM_HOLDING_YEARS = 1;
export const CESS = 0.04;

export interface EquityGainsTax {
  term: 'short' | 'long';
  taxableGain: number;
  rate: number;
  tax: number;
}

/**
 * @param gain total gain
 * @param holdingYears holding period in years (> 1 year = long-term)
 * @param exemptionAvailable unused part of the ₹1.25 lakh LTCG exemption for the FY
 */
export function equityGainsTax(gain: number, holdingYears: number, exemptionAvailable = EQUITY_LTCG_EXEMPTION): EquityGainsTax {
  const g = Math.max(0, gain || 0);
  if (holdingYears <= LONG_TERM_HOLDING_YEARS) {
    return { term: 'short', taxableGain: g, rate: EQUITY_STCG_RATE, tax: g * EQUITY_STCG_RATE * (1 + CESS) };
  }
  const taxableGain = Math.max(0, g - Math.max(0, exemptionAvailable));
  return { term: 'long', taxableGain, rate: EQUITY_LTCG_RATE, tax: taxableGain * EQUITY_LTCG_RATE * (1 + CESS) };
}
