// Foundation RCC Volume & Shuttering Contact Area Calculator
// Covers Isolated, Combined, Strip, Raft, Pile Cap, and Stepped Footings.

import {
  type UnitMode,
  primaryToMeters,
  roundTo,
  sanitizeNonNegative,
  sanitizePositive,
  sectionToMeters,
  sqmToSqft,
} from './unitConverter';

export type FoundationMemberType =
  | 'footing'
  | 'combined_footing'
  | 'strip_footing'
  | 'raft_foundation'
  | 'pile_cap'
  | 'stepped_footing';

export interface FoundationGeometryInput {
  type: FoundationMemberType;
  unitMode: UnitMode;
  quantity: number;
  length: number;       // m or ft
  width: number;        // m or ft
  depth: number;        // mm or in (base pad thickness)
  // Optional trapezoidal isolated footing top slope
  topLength?: number;   // m or ft
  topWidth?: number;    // m or ft
  slopeHeight?: number; // mm or in
  // Optional stepped footing upper step
  step2Length?: number; // m or ft
  step2Width?: number;  // m or ft
  step2Depth?: number;  // mm or in
  // Optional raft thickened beam ribs
  ribCount?: number;
  ribWidth?: number;    // mm or in
  ribExtraDepth?: number; // mm or in
}

export interface MemberGeometryResult {
  rawWetVolumeM3: number;
  shutteringAreaSqM: number;
  shutteringAreaSqFt: number;
  specDescription: string;
  formulaNote: string;
}

export function calculateFoundationGeometry(input: FoundationGeometryInput): MemberGeometryResult {
  const qty = sanitizePositive(Math.floor(input.quantity), 1);
  const L = primaryToMeters(input.length, input.unitMode);
  const W = primaryToMeters(input.width, input.unitMode);
  const D = sectionToMeters(input.depth, input.unitMode);
  const uLen = input.unitMode === 'feet' ? "'" : 'm';
  const uSec = input.unitMode === 'feet' ? '"' : 'mm';

  if (input.type === 'footing') {
    const H_slope = sectionToMeters(input.slopeHeight || 0, input.unitMode);
    let singleVol = L * W * D;
    let formulaNote = `V = ${roundTo(L, 2)}m × ${roundTo(W, 2)}m × ${roundTo(D, 3)}m × ${qty}`;

    if (H_slope > 0 && (input.topLength || 0) > 0 && (input.topWidth || 0) > 0) {
      const Lt = primaryToMeters(input.topLength || 0, input.unitMode);
      const Wt = primaryToMeters(input.topWidth || 0, input.unitMode);
      const A1 = L * W;
      const A2 = Lt * Wt;
      const frustumVol = (H_slope / 3) * (A1 + A2 + Math.sqrt(A1 * A2));
      singleVol += frustumVol;
      formulaNote = `V = Rect Pad (${roundTo(L * W * D, 3)}) + Trapezoidal Frustum (${roundTo(frustumVol, 3)}) × ${qty}`;
    }

    const shutterSqM = 2 * (L + W) * D * qty;
    return {
      rawWetVolumeM3: roundTo(singleVol * qty, 4),
      shutteringAreaSqM: roundTo(shutterSqM, 3),
      shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
      specDescription: `Isolated Footing ${input.length}${uLen} × ${input.width}${uLen} × ${input.depth}${uSec} (${qty} Nos)`,
      formulaNote,
    };
  }

  if (input.type === 'stepped_footing') {
    const L2 = primaryToMeters(input.step2Length || input.length * 0.65, input.unitMode);
    const W2 = primaryToMeters(input.step2Width || input.width * 0.65, input.unitMode);
    const D2 = sectionToMeters(input.step2Depth || input.depth * 0.7, input.unitMode);
    const v1 = L * W * D;
    const v2 = L2 * W2 * D2;
    const shutterSqM = (2 * (L + W) * D + 2 * (L2 + W2) * D2) * qty;
    return {
      rawWetVolumeM3: roundTo((v1 + v2) * qty, 4),
      shutteringAreaSqM: roundTo(shutterSqM, 3),
      shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
      specDescription: `Stepped Footing ${input.length}${uLen}×${input.width}${uLen} + Step2 (${qty} Nos)`,
      formulaNote: `V = Step1 (${roundTo(v1, 3)} m³) + Step2 (${roundTo(v2, 3)} m³) × ${qty}`,
    };
  }

  if (input.type === 'raft_foundation') {
    const ribCount = sanitizeNonNegative(Math.floor(input.ribCount || 0), 0);
    const ribW = sectionToMeters(input.ribWidth || 0, input.unitMode);
    const ribD = sectionToMeters(input.ribExtraDepth || 0, input.unitMode);
    const slabVol = L * W * D;
    const ribsVol = ribCount > 0 && ribW > 0 && ribD > 0 ? ribCount * L * ribW * ribD : 0;
    const edgeShutter = 2 * (L + W) * D;
    const ribShutter = ribCount > 0 && ribD > 0 ? ribCount * 2 * L * ribD : 0;
    const shutterSqM = (edgeShutter + ribShutter) * qty;
    return {
      rawWetVolumeM3: roundTo((slabVol + ribsVol) * qty, 4),
      shutteringAreaSqM: roundTo(shutterSqM, 3),
      shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
      specDescription: `Raft Foundation ${input.length}${uLen} × ${input.width}${uLen} × ${input.depth}${uSec} (${qty} Nos)`,
      formulaNote: `V = Mat (${roundTo(slabVol, 3)} m³)${ribsVol > 0 ? ` + Ribs (${roundTo(ribsVol, 3)} m³)` : ''} × ${qty}`,
    };
  }

  // combined_footing, strip_footing, pile_cap
  const vol = L * W * D * qty;
  const shutterSqM = 2 * (L + W) * D * qty;
  const labelMap: Record<'combined_footing' | 'strip_footing' | 'pile_cap', string> = {
    combined_footing: 'Combined Footing',
    strip_footing: 'Strip Footing',
    pile_cap: 'Pile Cap',
  };

  return {
    rawWetVolumeM3: roundTo(vol, 4),
    shutteringAreaSqM: roundTo(shutterSqM, 3),
    shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
    specDescription: `${labelMap[input.type]} ${input.length}${uLen} × ${input.width}${uLen} × ${input.depth}${uSec} (${qty} Nos)`,
    formulaNote: `V = ${roundTo(L, 2)}m × ${roundTo(W, 2)}m × ${roundTo(D, 3)}m × ${qty}`,
  };
}
