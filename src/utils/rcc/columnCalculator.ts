// Column RCC Volume & Shuttering Contact Area Calculator
// Supports Rectangular/Square Columns and Circular Columns.

import type { MemberGeometryResult } from './foundationCalculator';
import {
  type UnitMode,
  primaryToMeters,
  roundTo,
  sanitizePositive,
  sectionToMeters,
  sqmToSqft,
} from './unitConverter';

export interface ColumnGeometryInput {
  type: 'column_rect' | 'column_round';
  unitMode: UnitMode;
  quantity: number;
  width?: number;    // mm or in (rectangular)
  depth?: number;    // mm or in (rectangular)
  diameter?: number; // mm or in (circular)
  height: number;    // m or ft
}

export function calculateColumnGeometry(input: ColumnGeometryInput): MemberGeometryResult {
  const qty = sanitizePositive(Math.floor(input.quantity), 1);
  const H = primaryToMeters(input.height, input.unitMode);
  const uLen = input.unitMode === 'feet' ? "'" : 'm';
  const uSec = input.unitMode === 'feet' ? '"' : 'mm';

  if (input.type === 'column_round') {
    const diaM = sectionToMeters(input.diameter || 350, input.unitMode);
    const r = diaM / 2;
    const singleVol = Math.PI * r * r * H;
    const shutterSqM = Math.PI * diaM * H * qty;

    return {
      rawWetVolumeM3: roundTo(singleVol * qty, 4),
      shutteringAreaSqM: roundTo(shutterSqM, 3),
      shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
      specDescription: `Circular Column Ø${input.diameter}${uSec} × ${input.height}${uLen} (${qty} Nos)`,
      formulaNote: `V = π × (${roundTo(r, 3)}m)² × ${roundTo(H, 2)}m × ${qty}`,
    };
  }

  const B = sectionToMeters(input.width || 300, input.unitMode);
  const D = sectionToMeters(input.depth || 300, input.unitMode);
  const singleVol = B * D * H;
  const shutterSqM = 2 * (B + D) * H * qty;

  return {
    rawWetVolumeM3: roundTo(singleVol * qty, 4),
    shutteringAreaSqM: roundTo(shutterSqM, 3),
    shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
    specDescription: `Rect Column ${input.width}${uSec} × ${input.depth}${uSec} × ${input.height}${uLen} (${qty} Nos)`,
    formulaNote: `V = ${roundTo(B, 3)}m × ${roundTo(D, 3)}m × ${roundTo(H, 2)}m × ${qty}`,
  };
}
