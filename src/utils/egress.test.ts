import { describe, it, expect } from 'vitest';
import {
  IBC_2021_LOAD_FACTORS,
  NBC_2016_LOAD_FACTORS,
  calculateOccupantLoad,
  ibcMinimumExits,
  ibcEgressWidths,
  widthPerExit,
  nbcEgressWidthsMm,
  ibcMinimumCorridorWidthIn,
} from './egress';
import { SQFT_PER_SQM } from './civilMath';

const ibc = (id: string) => IBC_2021_LOAD_FACTORS.find((f) => f.id === id)!;
const nbc = (id: string) => NBC_2016_LOAD_FACTORS.find((f) => f.id === id)!;

describe('egress tables & helpers', () => {
  it('rounds occupant load UP (IBC business 150 sf gross)', () => {
    // 3000 sq ft / 150 = 20 exactly
    expect(calculateOccupantLoad(3000 / SQFT_PER_SQM, ibc('ibc_business'))).toBe(20);
    // 3001 sq ft → 20.007 → 21
    expect(calculateOccupantLoad(3001 / SQFT_PER_SQM, ibc('ibc_business'))).toBe(21);
  });

  it('uses NBC Table 3 m² factors directly', () => {
    expect(calculateOccupantLoad(100, nbc('nbc_business'))).toBe(10);
    expect(calculateOccupantLoad(101, nbc('nbc_residential'))).toBe(9); // 8.08 → 9
  });

  it('returns 0 for zero / negative / NaN area', () => {
    expect(calculateOccupantLoad(0, ibc('ibc_business'))).toBe(0);
    expect(calculateOccupantLoad(-5, ibc('ibc_business'))).toBe(0);
    expect(calculateOccupantLoad(NaN, ibc('ibc_business'))).toBe(0);
  });

  it('IBC §1006.3.2 exit counts', () => {
    expect(ibcMinimumExits(49).exits).toBe(1);
    expect(ibcMinimumExits(50).exits).toBe(2);
    expect(ibcMinimumExits(500).exits).toBe(2);
    expect(ibcMinimumExits(501).exits).toBe(3);
    expect(ibcMinimumExits(1001).exits).toBe(4);
  });

  it('IBC §1005.3 factors and minimum widths', () => {
    const base = ibcEgressWidths(300, false);
    expect(base.stairFactorIn).toBe(0.3);
    expect(base.otherFactorIn).toBe(0.2);
    expect(base.stairWidthIn).toBeCloseTo(90);
    expect(base.minCorridorIn).toBe(44);
    const small = ibcEgressWidths(30, true);
    expect(small.stairFactorIn).toBe(0.2);
    expect(small.otherFactorIn).toBe(0.15);
    expect(small.minStairIn).toBe(36);
    expect(small.minCorridorIn).toBe(36);
  });

  it('width per exit honours equal share and IBC §1005.5 50% rule', () => {
    expect(widthPerExit(60, 2, 32)).toBe(32); // share 30 → min 32 governs
    expect(widthPerExit(120, 2, 32)).toBe(60);
    expect(widthPerExit(120, 3, 32)).toBe(40); // share 40, loss-of-one 30
  });

  it('NBC Table 4 widths round up to half units of 500 mm', () => {
    // Residential stairs: 25 occupants per unit → 60 occ = 2.4 units → 2.5 units = 1250 mm
    expect(nbcEgressWidthsMm(60, 'residential').stairsMm).toBe(1250);
    expect(nbcEgressWidthsMm(50, 'residential').stairsMm).toBe(1000);
  });

  it('IBC Table 1020.3 corridor minimums', () => {
    expect(ibcMinimumCorridorWidthIn('general', 120).widthIn).toBe(44);
    expect(ibcMinimumCorridorWidthIn('general', 20).widthIn).toBe(36);
    expect(ibcMinimumCorridorWidthIn('educational', 150).widthIn).toBe(72);
    expect(ibcMinimumCorridorWidthIn('i2_bed_movement', 10).widthIn).toBe(96);
  });
});
