// RCC Staircase Volume & Shuttering Contact Area Calculator
// Note: Fixes legacy imperial double-conversion bug by converting all inputs to meters first.

import type { MemberGeometryResult } from './foundationCalculator';
import {
  type UnitMode,
  primaryToMeters,
  roundTo,
  sanitizePositive,
  sectionToMeters,
  sqmToSqft,
} from './unitConverter';

export interface StaircaseGeometryInput {
  unitMode: UnitMode;
  quantity: number;
  flightWidth: number; // m or ft
  stepsCount: number;  // number of risers
  tread: number;       // mm or in
  riser: number;       // mm or in
  waistThickness: number; // mm or in
  landingLength?: number; // m or ft (optional mid/top landing)
}

export function calculateStaircaseGeometry(input: StaircaseGeometryInput): MemberGeometryResult {
  const qty = sanitizePositive(Math.floor(input.quantity), 1);
  const flightW = primaryToMeters(input.flightWidth, input.unitMode);
  const steps = sanitizePositive(Math.floor(input.stepsCount), 1);
  const treadM = sectionToMeters(input.tread, input.unitMode);
  const riserM = sectionToMeters(input.riser, input.unitMode);
  const waistM = sectionToMeters(input.waistThickness, input.unitMode);
  const landingL = primaryToMeters(input.landingLength || 0, input.unitMode);

  const stepsVol = steps * (0.5 * treadM * riserM) * flightW;
  const horizontalLen = steps * treadM;
  const verticalLen = steps * riserM;
  const inclineLen = Math.sqrt(horizontalLen * horizontalLen + verticalLen * verticalLen);
  const waistVol = inclineLen * flightW * waistM;
  const landingVol = landingL * flightW * waistM;
  const singleVol = stepsVol + waistVol + landingVol;

  // Shuttering: inclined waist soffit + 2 waist edges + vertical step risers + landing soffit
  const soffitSqM = inclineLen * flightW + landingL * flightW;
  const riserShutterSqM = steps * riserM * flightW;
  const sideWaistSqM = 2 * inclineLen * waistM;
  const shutterSqM = (soffitSqM + riserShutterSqM + sideWaistSqM) * qty;

  const uLen = input.unitMode === 'feet' ? "'" : 'm';

  return {
    rawWetVolumeM3: roundTo(singleVol * qty, 4),
    shutteringAreaSqM: roundTo(shutterSqM, 3),
    shutteringAreaSqFt: roundTo(sqmToSqft(shutterSqM), 2),
    specDescription: `Stairs ${steps} Steps (${input.flightWidth}${uLen} flight) (${qty} Nos)`,
    formulaNote: `V = Steps (${roundTo(stepsVol, 3)} m³) + Waist (${roundTo(waistVol, 3)} m³)${landingVol > 0 ? ` + Landing (${roundTo(landingVol, 3)} m³)` : ''} × ${qty}`,
  };
}
