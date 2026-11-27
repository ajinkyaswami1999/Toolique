// Detailed Reinforcement Bar Bending Schedule (BBS) Calculator
// Compliant with IS 2502 (Bending and Fixing of Bars) & SP 34 Detailing Conventions.
// Weight formula: Weight (kg/m) = Diameter² / 162

import {
  RCC_CONSTANTS,
  assertNonNegativeValue,
  assertPositiveValue,
  roundTo,
} from './unitConverter';

export const BBS_DIAMETERS_MM = [6, 8, 10, 12, 16, 20, 25, 32] as const;
export type BBSDiameterMm = (typeof BBS_DIAMETERS_MM)[number];

export type BBSBarShape =
  | 'straight'
  | 'l_shape'
  | 'u_shape'
  | 'cranked'
  | 'rect_stirrup'
  | 'circular_stirrup'
  | 'custom';

export interface BBSShapeMeta {
  id: BBSBarShape;
  label: string;
  formulaDesc: string;
}

export const BBS_SHAPES: BBSShapeMeta[] = [
  { id: 'straight', label: 'Straight Bar', formulaDesc: 'L_cut = Span - 2×Cover + Lap (+ 2×Hook if enabled)' },
  { id: 'l_shape', label: 'L-Shaped Bar', formulaDesc: 'L_cut = Leg A + Leg B - BendAllowance(1×90°)' },
  { id: 'u_shape', label: 'U-Shaped Bar', formulaDesc: 'L_cut = Web A + 2×Leg B - BendAllowance(2×90°)' },
  { id: 'cranked', label: 'Cranked / Bent-Up Bar', formulaDesc: 'L_cut = Span - 2×Cover + 0.42×CrankDepth×Cranks + 2×Hook' },
  { id: 'rect_stirrup', label: 'Rectangular Stirrup / Tie', formulaDesc: 'L_cut = 2×(a + b) + 2×Hook - 3×(90° Bend) - 2×(135° Bend)' },
  { id: 'circular_stirrup', label: 'Circular Ring / Tie', formulaDesc: 'L_cut = π×(Dia - 2×Cover - d) + 2×Hook - BendAllowance' },
  { id: 'custom', label: 'Custom Bar Shape', formulaDesc: 'L_cut = Manual / Custom Cutting Length' },
];

export interface BBSRowInput {
  id: string;
  memberId?: string;
  memberName: string;
  barMark: string;
  diameterMm: BBSDiameterMm;
  shape: BBSBarShape;
  // Bar count mode: either direct barCount or computed from spacing
  countMode: 'direct' | 'spacing';
  barCount: number;
  distributionLengthM: number; // span along which bars are spaced (m)
  spacingMm: number;           // c/c spacing (mm)
  // Shape dimensions in meters (or mm for clearCoverMm / bend / hook)
  spanOrLegAM: number;   // Span or Leg A or Member Width (m)
  legBOrWidthM: number;  // Leg B or Member Depth (m)
  crankDepthM: number;   // Slab/Beam crank height h (m)
  crankCount: number;    // 1 or 2 cranks per bar
  clearCoverMm: number;
  hookLengthMm: number;  // Single hook length (e.g. 10*d for 135° hook or 9*d)
  includeEndHooks: boolean;
  bendAllowance90Mm: number;  // Default 2*d per 90° bend (IS 2502)
  bendAllowance135Mm: number; // Default 3*d per 135° bend (IS 2502)
  lapLengthMm: number;        // User-specified lap length (0 if no lap)
  developmentLengthMm: number;// Informational / optional anchorage Ld
  manualCuttingLengthM?: number | null; // Optional manual override
}

export interface BBSRowCalculated extends BBSRowInput {
  computedBarCount: number;
  calculatedCuttingLengthM: number;
  effectiveCuttingLengthM: number;
  isManualCuttingLength: boolean;
  totalLengthM: number;
  unitWeightKgPerM: number;
  totalWeightKg: number;
  formulaBreakdown: string;
}

export interface BBSSummaryResult {
  rows: BBSRowCalculated[];
  byDiameter: Array<{
    diameterMm: BBSDiameterMm;
    barCount: number;
    totalLengthM: number;
    unitWeightKgPerM: number;
    netWeightKg: number;
    procurementWeightKg: number;
    tonnes: number;
  }>;
  byMember: Array<{
    memberName: string;
    barCount: number;
    totalLengthM: number;
    netWeightKg: number;
    procurementWeightKg: number;
  }>;
  totalBars: number;
  totalLengthM: number;
  netSteelKg: number;
  netSteelTonnes: number;
  wastagePercent: number;
  procurementSteelKg: number;
  procurementSteelTonnes: number;
  bindingWireKgPerMT: number;
  bindingWireKg: number;
}

/**
 * Theoretical rebar unit weight per meter using D² / 162 (kg/m).
 */
export function getRebarUnitWeight162(diameterMm: number): number {
  assertPositiveValue(diameterMm, 'Bar diameter');
  return roundTo((diameterMm * diameterMm) / RCC_CONSTANTS.STEEL_REBAR_DIVISOR, 3);
}

/**
 * Calculates number of bars along a distribution span given c/c spacing in mm.
 * Formula: floor((Span_mm - 2 * Cover_mm) / Spacing_mm) + 1
 */
export function calculateBarCountFromSpacing(
  distributionLengthM: number,
  spacingMm: number,
  clearCoverMm = 0
): number {
  assertPositiveValue(distributionLengthM, 'Distribution length');
  assertPositiveValue(spacingMm, 'Bar spacing');
  assertNonNegativeValue(clearCoverMm, 'Clear cover');
  const effectiveMm = Math.max(0, distributionLengthM * 1000 - 2 * clearCoverMm);
  return Math.floor(effectiveMm / spacingMm) + 1;
}

/**
 * Calculates verified shape-specific cutting length (in meters) and bar weight.
 */
export function calculateBBSRow(row: BBSRowInput): BBSRowCalculated {
  assertPositiveValue(row.diameterMm, 'Bar diameter');
  assertNonNegativeValue(row.clearCoverMm, 'Clear cover');
  assertNonNegativeValue(row.hookLengthMm, 'Hook length');
  assertNonNegativeValue(row.bendAllowance90Mm, '90° bend allowance');
  assertNonNegativeValue(row.bendAllowance135Mm, '135° bend allowance');
  assertNonNegativeValue(row.lapLengthMm, 'Lap length');

  let computedBarCount = Math.max(0, Math.floor(row.barCount));
  if (row.countMode === 'spacing') {
    computedBarCount = calculateBarCountFromSpacing(
      row.distributionLengthM,
      row.spacingMm,
      row.clearCoverMm
    );
  }

  const coverM = row.clearCoverMm / 1000;
  const hookM = row.hookLengthMm / 1000;
  const bend90M = row.bendAllowance90Mm / 1000;
  const bend135M = row.bendAllowance135Mm / 1000;
  const lapM = row.lapLengthMm / 1000;
  const diaM = row.diameterMm / 1000;

  let calcLenM: number;
  let formulaBreakdown: string;

  switch (row.shape) {
    case 'straight': {
      const netSpan = Math.max(0, row.spanOrLegAM - 2 * coverM);
      const hooks = row.includeEndHooks ? 2 * hookM : 0;
      calcLenM = netSpan + lapM + hooks;
      formulaBreakdown = `(${roundTo(row.spanOrLegAM, 3)} - 2×${roundTo(coverM, 3)}) + ${roundTo(lapM, 3)} lap${hooks > 0 ? ` + 2×${roundTo(hookM, 3)} hook` : ''} = ${roundTo(calcLenM, 3)} m`;
      break;
    }
    case 'l_shape': {
      const legA = Math.max(0, row.spanOrLegAM - coverM);
      const legB = Math.max(0, row.legBOrWidthM - coverM);
      calcLenM = Math.max(0, legA + legB - bend90M + lapM);
      formulaBreakdown = `${roundTo(legA, 3)} + ${roundTo(legB, 3)} - ${roundTo(bend90M, 3)} (1×90°)${lapM > 0 ? ` + ${roundTo(lapM, 3)} lap` : ''} = ${roundTo(calcLenM, 3)} m`;
      break;
    }
    case 'u_shape': {
      const webA = Math.max(0, row.spanOrLegAM - 2 * coverM);
      const legB = Math.max(0, row.legBOrWidthM - coverM);
      calcLenM = Math.max(0, webA + 2 * legB - 2 * bend90M + lapM);
      formulaBreakdown = `${roundTo(webA, 3)} + 2×${roundTo(legB, 3)} - 2×${roundTo(bend90M, 3)} (90°)${lapM > 0 ? ` + ${roundTo(lapM, 3)} lap` : ''} = ${roundTo(calcLenM, 3)} m`;
      break;
    }
    case 'cranked': {
      const netSpan = Math.max(0, row.spanOrLegAM - 2 * coverM);
      const crankAdd = 0.42 * Math.max(0, row.crankDepthM) * Math.max(0, row.crankCount);
      const hooks = row.includeEndHooks ? 2 * hookM : 0;
      calcLenM = netSpan + crankAdd + hooks + lapM;
      formulaBreakdown = `(${roundTo(row.spanOrLegAM, 3)} - 2×${roundTo(coverM, 3)}) + 0.42×${roundTo(row.crankDepthM, 3)}×${row.crankCount} + ${roundTo(hooks + lapM, 3)} = ${roundTo(calcLenM, 3)} m`;
      break;
    }
    case 'rect_stirrup': {
      // Inner core perimeter: a = Width - 2*Cover - d, b = Depth - 2*Cover - d
      const a = Math.max(0, row.spanOrLegAM - 2 * coverM - diaM);
      const b = Math.max(0, row.legBOrWidthM - 2 * coverM - diaM);
      const perimeter = 2 * (a + b);
      // 3 corners at 90° and 2 end hooks at 135° (user-configurable bend allowances)
      const deductions = 3 * bend90M + 2 * bend135M;
      calcLenM = Math.max(0, perimeter + 2 * hookM - deductions);
      formulaBreakdown = `2×(${roundTo(a, 3)} + ${roundTo(b, 3)}) + 2×${roundTo(hookM, 3)} - (3×${roundTo(bend90M, 3)} + 2×${roundTo(bend135M, 3)}) = ${roundTo(calcLenM, 3)} m`;
      break;
    }
    case 'circular_stirrup': {
      const coreDia = Math.max(0, row.spanOrLegAM - 2 * coverM - diaM);
      calcLenM = Math.max(0, Math.PI * coreDia + 2 * hookM - 2 * bend135M);
      formulaBreakdown = `π×${roundTo(coreDia, 3)} + 2×${roundTo(hookM, 3)} - 2×${roundTo(bend135M, 3)} = ${roundTo(calcLenM, 3)} m`;
      break;
    }
    case 'custom':
    default: {
      calcLenM = Math.max(0, row.spanOrLegAM + lapM);
      formulaBreakdown = `Custom cutting length = ${roundTo(calcLenM, 3)} m`;
      break;
    }
  }

  const calculatedCuttingLengthM = roundTo(calcLenM, 3);
  const isManualCuttingLength =
    row.manualCuttingLengthM !== undefined &&
    row.manualCuttingLengthM !== null &&
    Number.isFinite(row.manualCuttingLengthM) &&
    row.manualCuttingLengthM >= 0;

  const effectiveCuttingLengthM = isManualCuttingLength
    ? roundTo(row.manualCuttingLengthM as number, 3)
    : calculatedCuttingLengthM;

  const totalLengthM = roundTo(computedBarCount * effectiveCuttingLengthM, 3);
  const unitWeightKgPerM = getRebarUnitWeight162(row.diameterMm);
  const totalWeightKg = roundTo(totalLengthM * unitWeightKgPerM, 2);

  return {
    ...row,
    computedBarCount,
    calculatedCuttingLengthM,
    effectiveCuttingLengthM,
    isManualCuttingLength,
    totalLengthM,
    unitWeightKgPerM,
    totalWeightKg,
    formulaBreakdown,
  };
}

export function summarizeBBS(
  rows: BBSRowInput[],
  wastagePercent = 3,
  bindingWireKgPerMT = 9
): BBSSummaryResult {
  assertNonNegativeValue(wastagePercent, 'BBS steel wastage');
  assertNonNegativeValue(bindingWireKgPerMT, 'Binding wire rate');

  const calculatedRows = rows.map(calculateBBSRow);

  const byDiaMap = new Map<
    BBSDiameterMm,
    { barCount: number; totalLengthM: number; netWeightKg: number }
  >();
  for (const d of BBS_DIAMETERS_MM) {
    byDiaMap.set(d, { barCount: 0, totalLengthM: 0, netWeightKg: 0 });
  }

  const byMemberMap = new Map<
    string,
    { barCount: number; totalLengthM: number; netWeightKg: number }
  >();

  let totalBars = 0;
  let totalLengthM = 0;
  let netSteelKg = 0;

  for (const r of calculatedRows) {
    totalBars += r.computedBarCount;
    totalLengthM += r.totalLengthM;
    netSteelKg += r.totalWeightKg;

    const dEntry = byDiaMap.get(r.diameterMm)!;
    dEntry.barCount += r.computedBarCount;
    dEntry.totalLengthM += r.totalLengthM;
    dEntry.netWeightKg += r.totalWeightKg;

    const mKey = r.memberName || 'Unassigned Member';
    const mEntry = byMemberMap.get(mKey) || { barCount: 0, totalLengthM: 0, netWeightKg: 0 };
    mEntry.barCount += r.computedBarCount;
    mEntry.totalLengthM += r.totalLengthM;
    mEntry.netWeightKg += r.totalWeightKg;
    byMemberMap.set(mKey, mEntry);
  }

  const wasteMultiplier = 1 + wastagePercent / 100;

  const byDiameter = BBS_DIAMETERS_MM.map((d) => {
    const entry = byDiaMap.get(d)!;
    const netKg = roundTo(entry.netWeightKg, 2);
    const procKg = roundTo(netKg * wasteMultiplier, 2);
    return {
      diameterMm: d,
      barCount: entry.barCount,
      totalLengthM: roundTo(entry.totalLengthM, 2),
      unitWeightKgPerM: getRebarUnitWeight162(d),
      netWeightKg: netKg,
      procurementWeightKg: procKg,
      tonnes: roundTo(procKg / 1000, 3),
    };
  }).filter((d) => d.barCount > 0 || d.netWeightKg > 0);

  const byMember = Array.from(byMemberMap.entries()).map(([memberName, entry]) => {
    const netKg = roundTo(entry.netWeightKg, 2);
    const procKg = roundTo(netKg * wasteMultiplier, 2);
    return {
      memberName,
      barCount: entry.barCount,
      totalLengthM: roundTo(entry.totalLengthM, 2),
      netWeightKg: netKg,
      procurementWeightKg: procKg,
    };
  });

  const procurementSteelKg = roundTo(netSteelKg * wasteMultiplier, 2);
  const netSteelTonnes = roundTo(netSteelKg / 1000, 3);
  const procurementSteelTonnes = roundTo(procurementSteelKg / 1000, 3);
  const bindingWireKg = roundTo(procurementSteelTonnes * bindingWireKgPerMT, 2);

  return {
    rows: calculatedRows,
    byDiameter,
    byMember,
    totalBars,
    totalLengthM: roundTo(totalLengthM, 2),
    netSteelKg: roundTo(netSteelKg, 2),
    netSteelTonnes,
    wastagePercent,
    procurementSteelKg,
    procurementSteelTonnes,
    bindingWireKgPerMT,
    bindingWireKg,
  };
}
