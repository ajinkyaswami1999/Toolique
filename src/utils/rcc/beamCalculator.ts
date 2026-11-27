// Beam, Cantilever Beam, Combined Beam & Lintel/Chajja RCC Geometry Calculator

import type { MemberGeometryResult } from './foundationCalculator';
import {
  type UnitMode,
  primaryToMeters,
  roundTo,
  sanitizeNonNegative,
  sanitizePositive,
  sectionToMeters,
  sqmToSqft,
} from './unitConverter';

export type BeamMemberType = 'beam' | 'cantilever_beam' | 'combined_beam' | 'lintel_chajja';

export interface BeamGeometryInput {
  type: BeamMemberType;
  unitMode: UnitMode;
  quantity: number;
  length: number;        // m or ft
  width: number;         // mm or in
  depth: number;         // mm or in (root depth for cantilever)
  tipDepth?: number;     // mm or in (optional tapered tip for cantilever beam)
  slabThicknessDeduct?: number; // mm or in (slab depth intersecting beam top, avoids double-counting side shuttering)
  // Lintel & Chajja fields
  chajjaProj?: number;   // mm or in
  chajjaThick?: number;  // mm or in
}

export function calculateBeamGeometry(input: BeamGeometryInput): MemberGeometryResult {
  const qty = sanitizePositive(Math.floor(input.quantity), 1);
  const L = primaryToMeters(input.length, input.unitMode);
  const B = sectionToMeters(input.width, input.unitMode);
  const D = sectionToMeters(input.depth, input.unitMode);
  const uLen = input.unitMode === 'feet' ? "'" : 'm';
  const uSec = input.unitMode === 'feet' ? '"' : 'mm';

  if (input.type === 'lintel_chajja') {
    const cProj = sectionToMeters(input.chajjaProj || 600, input.unitMode);
    const cThick = sectionToMeters(input.chajjaThick || 75, input.unitMode);
    const lintelVol = L * B * D;
    const chajjaVol = L * cProj * cThick;
    // Lintel bottom & sides + chajja soffit & front edge
    const lintelShutter = (2 * D + B) * L;
    const chajjaShutter = (cProj + cThick) * L;
    const shutterSqM = (lintelShutter + chajjaShutter) * qty;

    return {
      rawWetVolumeM3: roundTo((lintelVol + chajjaVol) * qty, 4),
      shutteringAreaSqM: roundTo(shutterSqM, 3),
      shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
      specDescription: `Lintel & Chajja ${input.length}${uLen} × ${input.chajjaProj || 600}${uSec} Proj (${qty} Nos)`,
      formulaNote: `V = Lintel (${roundTo(lintelVol, 3)}) + Chajja (${roundTo(chajjaVol, 3)}) × ${qty}`,
    };
  }

  if (input.type === 'cantilever_beam') {
    const Dtip = input.tipDepth && input.tipDepth > 0 ? sectionToMeters(input.tipDepth, input.unitMode) : D;
    const avgD = (D + Dtip) / 2;
    const singleVol = L * B * avgD;
    const sideD = Math.max(0, avgD - sectionToMeters(input.slabThicknessDeduct || 0, input.unitMode));
    const shutterSqM = (B + 2 * sideD) * L * qty + B * avgD * qty; // includes free tip end face

    return {
      rawWetVolumeM3: roundTo(singleVol * qty, 4),
      shutteringAreaSqM: roundTo(shutterSqM, 3),
      shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
      specDescription: `Cantilever Beam ${input.length}${uLen} × ${input.width}${uSec} × ${input.depth}/${input.tipDepth || input.depth}${uSec} (${qty} Nos)`,
      formulaNote: `V = ${roundTo(L, 2)}m × ${roundTo(B, 3)}m × avgD(${roundTo(avgD, 3)}m) × ${qty}`,
    };
  }

  // beam & combined_beam
  const slabDeductM = sanitizeNonNegative(sectionToMeters(input.slabThicknessDeduct || 0, input.unitMode), 0);
  const netSideDepth = Math.max(0, D - slabDeductM);
  const singleVol = L * B * D;
  const shutterSqM = (2 * netSideDepth + B) * L * qty;
  const label = input.type === 'combined_beam' ? 'Combined / Tie Beam' : 'RCC Beam';

  return {
    rawWetVolumeM3: roundTo(singleVol * qty, 4),
    shutteringAreaSqM: roundTo(shutterSqM, 3),
    shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
    specDescription: `${label} ${input.length}${uLen} × ${input.width}${uSec} × ${input.depth}${uSec} (${qty} Nos)`,
    formulaNote: `V = ${roundTo(L, 2)}m × ${roundTo(B, 3)}m × ${roundTo(D, 3)}m × ${qty}${slabDeductM > 0 ? ` (side shutter deduct ${roundTo(slabDeductM * 1000, 0)}mm slab)` : ''}`,
  };
}
