// Slab, Circular Slab, Cantilever Slab, Walls, Water Tank, Compound Wall & Custom Member RCC Calculator

import type { MemberGeometryResult } from './foundationCalculator';
import {
  type UnitMode,
  primaryToMeters,
  roundTo,
  sanitizePositive,
  sectionToMeters,
  sqmToSqft,
  volumeToCum,
} from './unitConverter';

export type SlabAndWallMemberType =
  | 'slab'
  | 'circular_slab'
  | 'cantilever_slab'
  | 'retaining_wall'
  | 'rcc_wall'
  | 'water_tank'
  | 'compound_wall'
  | 'custom_member'
  | 'direct_volume';

export interface SlabAndWallGeometryInput {
  type: SlabAndWallMemberType;
  unitMode: UnitMode;
  quantity: number;
  length: number;    // m or ft (or diameter for circular slab)
  width: number;     // m or ft (or height for walls/tank)
  thickness: number; // mm or in
  // Water Tank extras
  tankHeight?: number;     // m or ft
  tankBaseThick?: number;  // mm or in
  includeTopSlab?: boolean;
  // Direct volume
  directVolume?: number;   // m³ or cu.ft
  customLabel?: string;
}

export function calculateSlabAndWallGeometry(input: SlabAndWallGeometryInput): MemberGeometryResult {
  const qty = sanitizePositive(Math.floor(input.quantity), 1);
  const L = primaryToMeters(input.length, input.unitMode);
  const W = primaryToMeters(input.width, input.unitMode);
  const T = sectionToMeters(input.thickness, input.unitMode);
  const uLen = input.unitMode === 'feet' ? "'" : 'm';
  const uSec = input.unitMode === 'feet' ? '"' : 'mm';

  if (input.type === 'circular_slab') {
    const r = L / 2;
    const area = Math.PI * r * r;
    const vol = area * T * qty;
    const shutterSqM = (area + Math.PI * L * T) * qty;
    return {
      rawWetVolumeM3: roundTo(vol, 4),
      shutteringAreaSqM: roundTo(shutterSqM, 3),
      shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
      specDescription: `Circular Slab Ø${input.length}${uLen} × ${input.thickness}${uSec} (${qty} Nos)`,
      formulaNote: `V = π × (${roundTo(r, 2)}m)² × ${roundTo(T, 3)}m × ${qty}`,
    };
  }

  if (input.type === 'cantilever_slab') {
    const vol = L * W * T * qty;
    // Free edges: front (L) + 2 sides (2*W) + soffit (L*W)
    const shutterSqM = (L * W + (L + 2 * W) * T) * qty;
    return {
      rawWetVolumeM3: roundTo(vol, 4),
      shutteringAreaSqM: roundTo(shutterSqM, 3),
      shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
      specDescription: `Cantilever Slab ${input.length}${uLen} × ${input.width}${uLen} × ${input.thickness}${uSec} (${qty} Nos)`,
      formulaNote: `V = ${roundTo(L, 2)}m × ${roundTo(W, 2)}m × ${roundTo(T, 3)}m × ${qty}`,
    };
  }

  if (input.type === 'retaining_wall' || input.type === 'rcc_wall') {
    const vol = L * W * T * qty; // W acts as wall height
    const shutterSqM = 2 * L * W * qty;
    const label = input.type === 'retaining_wall' ? 'Retaining Wall' : 'RCC Wall';
    return {
      rawWetVolumeM3: roundTo(vol, 4),
      shutteringAreaSqM: roundTo(shutterSqM, 3),
      shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
      specDescription: `${label} ${input.length}${uLen} × ${input.width}${uLen}H × ${input.thickness}${uSec} (${qty} Nos)`,
      formulaNote: `V = ${roundTo(L, 2)}m × ${roundTo(W, 2)}m × ${roundTo(T, 3)}m × ${qty}`,
    };
  }

  if (input.type === 'water_tank') {
    const H = primaryToMeters(input.tankHeight || 2.5, input.unitMode);
    const Tbase = sectionToMeters(input.tankBaseThick || input.thickness, input.unitMode);
    // Avoid double-counting wall corners: 2*L*H*T + 2*max(0, W - 2*T)*H*T
    const wallLong = 2 * L * H * T;
    const wallShort = 2 * Math.max(0, W - 2 * T) * H * T;
    const baseVol = L * W * Tbase;
    const topVol = input.includeTopSlab ? L * W * Tbase : 0;
    const singleVol = wallLong + wallShort + baseVol + topVol;
    // Inner & outer wall shuttering without double-counting corners + top slab soffit if covered
    const outerPerim = 2 * (L + W);
    const innerPerim = 2 * (Math.max(0, L - 2 * T) + Math.max(0, W - 2 * T));
    const wallShutter = (outerPerim + innerPerim) * H;
    const topShutter = input.includeTopSlab ? Math.max(0, L - 2 * T) * Math.max(0, W - 2 * T) : 0;
    const shutterSqM = (wallShutter + topShutter) * qty;

    return {
      rawWetVolumeM3: roundTo(singleVol * qty, 4),
      shutteringAreaSqM: roundTo(shutterSqM, 3),
      shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
      specDescription: `RCC Water Tank ${input.length}${uLen}×${input.width}${uLen}×${input.tankHeight || 2.5}${uLen} (${qty} Nos)`,
      formulaNote: `V = Walls (${roundTo(wallLong + wallShort, 3)}) + Base (${roundTo(baseVol, 3)})${topVol > 0 ? ` + Top (${roundTo(topVol, 3)})` : ''} m³`,
    };
  }

  if (input.type === 'compound_wall') {
    // W acts as height; includes RCC wall/panel or grade beam + vertical posts
    const vol = L * W * T * qty;
    const shutterSqM = 2 * L * W * qty;
    return {
      rawWetVolumeM3: roundTo(vol, 4),
      shutteringAreaSqM: roundTo(shutterSqM, 3),
      shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
      specDescription: `RCC Compound Wall ${input.length}${uLen} × ${input.width}${uLen}H × ${input.thickness}${uSec} (${qty} Nos)`,
      formulaNote: `V = ${roundTo(L, 2)}m × ${roundTo(W, 2)}m × ${roundTo(T, 3)}m × ${qty}`,
    };
  }

  if (input.type === 'direct_volume') {
    const vol = volumeToCum(input.directVolume || 0, input.unitMode);
    const shutterSqM = vol * 10.0;
    return {
      rawWetVolumeM3: roundTo(vol, 4),
      shutteringAreaSqM: roundTo(shutterSqM, 3),
      shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
      specDescription: `Direct RCC Volume: ${input.directVolume} ${input.unitMode === 'feet' ? 'cu.ft' : 'm³'}`,
      formulaNote: `Direct input = ${roundTo(vol, 3)} m³ (est. formwork 10 m²/m³)`,
    };
  }

  // slab & custom_member
  const vol = L * W * T * qty;
  const shutterSqM = (L * W + 2 * (L + W) * T) * qty;
  const label = input.type === 'custom_member' ? (input.customLabel?.trim() || 'Custom RCC Member') : 'Slab';
  return {
    rawWetVolumeM3: roundTo(vol, 4),
    shutteringAreaSqM: roundTo(shutterSqM, 3),
    shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
    specDescription: `${label} ${input.length}${uLen} × ${input.width}${uLen} × ${input.thickness}${uSec} (${qty} Nos)`,
    formulaNote: `V = ${roundTo(L, 2)}m × ${roundTo(W, 2)}m × ${roundTo(T, 3)}m × ${qty}`,
  };
}
