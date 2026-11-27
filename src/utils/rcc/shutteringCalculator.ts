// Advanced Shuttering & Formwork Contact Area + Reuse-Cycle Cost Calculator
// Prevents double-counting common contact surfaces (e.g. beam-slab soffit junction).

import {
  RCC_CONSTANTS,
  assertNonNegativeValue,
  assertPositiveValue,
  roundTo,
  sqmToSqft,
} from './unitConverter';

export type ShutteringMaterialType =
  | 'plywood_12mm'
  | 'ms_steel_plate'
  | 'aluminium_mivan'
  | 'timber_planks';

export interface FormworkMaterialSpec {
  id: ShutteringMaterialType;
  label: string;
  typicalReuseCycles: number;
  defaultPurchaseRateSqM: number;
  notes: string;
}

export const FORMWORK_MATERIALS: Record<ShutteringMaterialType, FormworkMaterialSpec> = {
  plywood_12mm: {
    id: 'plywood_12mm',
    label: '12mm Shuttering Plywood + Props',
    typicalReuseCycles: 8,
    defaultPurchaseRateSqM: 950,
    notes: 'Standard 8×4 ft (32 sq.ft) phenol-bonded film-face shuttering ply with 6–10 reuses.',
  },
  ms_steel_plate: {
    id: 'ms_steel_plate',
    label: 'MS Steel Shuttering Plates',
    typicalReuseCycles: 25,
    defaultPurchaseRateSqM: 1850,
    notes: 'Heavy-duty mild steel plates with angle frames; high dimensional accuracy & 20–30 reuses.',
  },
  aluminium_mivan: {
    id: 'aluminium_mivan',
    label: 'Aluminium System Formwork',
    typicalReuseCycles: 60,
    defaultPurchaseRateSqM: 4200,
    notes: 'Monolithic repetitive floor formwork; economical for multi-storey repeatable layouts.',
  },
  timber_planks: {
    id: 'timber_planks',
    label: 'Timber Ballies & Planks',
    typicalReuseCycles: 4,
    defaultPurchaseRateSqM: 680,
    notes: 'Traditional low-rise timber centering; higher wastage and fewer reuse cycles.',
  },
};

export type ShutteringRateUnit = 'sqft' | 'sqm';

export interface ShutteringCalculationInput {
  netContactAreaSqM: number;
  materialType: ShutteringMaterialType;
  rateUnit: ShutteringRateUnit;
  materialRatePerUnit: number; // ₹ per sq.ft or ₹ per m² (base shuttering material or hire rate)
  labourRatePerUnit: number;   // ₹ per sq.ft or ₹ per m² (carpentry fixing & de-shuttering)
  reuseCycles: number;         // >= 1 (1 = single-use / hire rate already amortized)
  wastagePercent: number;      // e.g. 5% cutting/damage wastage on shuttering material
}

export interface ShutteringCalculationResult {
  netContactAreaSqM: number;
  netContactAreaSqFt: number;
  procurementAreaSqM: number;
  procurementAreaSqFt: number;
  plywoodSheets32SqFt: number;
  propsCount: number;
  formworkOilLiters: number;
  effectiveMaterialCost: number;
  labourCost: number;
  totalShutteringCost: number;
  effectiveRatePerSqFt: number;
  effectiveRatePerSqM: number;
}

export function calculateShutteringStatement(
  input: ShutteringCalculationInput
): ShutteringCalculationResult {
  assertNonNegativeValue(input.netContactAreaSqM, 'Shuttering contact area');
  assertPositiveValue(input.reuseCycles, 'Reuse cycles');
  assertNonNegativeValue(input.wastagePercent, 'Shuttering wastage');
  assertNonNegativeValue(input.materialRatePerUnit, 'Shuttering material rate');
  assertNonNegativeValue(input.labourRatePerUnit, 'Shuttering labour rate');

  const netSqM = input.netContactAreaSqM;
  const netSqFt = sqmToSqft(netSqM);
  const procFactor = 1 + input.wastagePercent / 100;
  const procSqM = netSqM * procFactor;
  const procSqFt = netSqFt * procFactor;

  const areaInRateUnitProc = input.rateUnit === 'sqm' ? procSqM : procSqFt;
  const areaInRateUnitNet = input.rateUnit === 'sqm' ? netSqM : netSqFt;

  // Material cost amortized by reuse cycles; labour applies to every pour cycle (net contact area)
  const effectiveMaterialCost = Math.round(
    (areaInRateUnitProc * input.materialRatePerUnit) / input.reuseCycles
  );
  const labourCost = Math.round(areaInRateUnitNet * input.labourRatePerUnit);
  const totalShutteringCost = effectiveMaterialCost + labourCost;

  const effectiveRatePerSqFt = netSqFt > 0 ? roundTo(totalShutteringCost / netSqFt, 2) : 0;
  const effectiveRatePerSqM = netSqM > 0 ? roundTo(totalShutteringCost / netSqM, 2) : 0;

  return {
    netContactAreaSqM: roundTo(netSqM, 2),
    netContactAreaSqFt: Math.round(netSqFt),
    procurementAreaSqM: roundTo(procSqM, 2),
    procurementAreaSqFt: Math.round(procSqFt),
    plywoodSheets32SqFt: Math.ceil(procSqFt / RCC_CONSTANTS.PLYWOOD_SHEET_AREA_SQFT),
    propsCount: Math.ceil(netSqFt / 12), // ~1 telescopic prop per 12 sq.ft
    formworkOilLiters: roundTo(netSqM / 35, 1), // ~1L mould release oil per 35 m²
    effectiveMaterialCost,
    labourCost,
    totalShutteringCost,
    effectiveRatePerSqFt,
    effectiveRatePerSqM,
  };
}

/**
 * Helper to compute net shuttering area for an isolated slab+beam assembly
 * without double-counting the slab soffit over beam top width or beam sides inside slab depth.
 */
export function calculateNonOverlappingSlabBeamShutteringSqM(params: {
  slabGrossAreaSqM: number;
  slabPerimeterM: number;
  slabThicknessM: number;
  beamLengthM: number;
  beamWidthM: number;
  beamTotalDepthM: number;
  deductBeamSoffitFromSlab?: boolean;
}): {
  slabBottomSqM: number;
  slabEdgesSqM: number;
  beamBottomSqM: number;
  beamSidesSqM: number;
  totalUniqueContactSqM: number;
} {
  const beamSoffitOverlap = params.deductBeamSoffitFromSlab ? params.beamLengthM * params.beamWidthM : 0;
  const slabBottomSqM = Math.max(0, params.slabGrossAreaSqM - beamSoffitOverlap);
  const slabEdgesSqM = params.slabPerimeterM * params.slabThicknessM;
  const beamBottomSqM = params.beamLengthM * params.beamWidthM;
  const netBeamSideDepth = Math.max(0, params.beamTotalDepthM - params.slabThicknessM);
  const beamSidesSqM = 2 * params.beamLengthM * netBeamSideDepth;
  const totalUniqueContactSqM = roundTo(
    slabBottomSqM + slabEdgesSqM + beamBottomSqM + beamSidesSqM,
    3
  );

  return {
    slabBottomSqM: roundTo(slabBottomSqM, 3),
    slabEdgesSqM: roundTo(slabEdgesSqM, 3),
    beamBottomSqM: roundTo(beamBottomSqM, 3),
    beamSidesSqM: roundTo(beamSidesSqM, 3),
    totalUniqueContactSqM,
  };
}
