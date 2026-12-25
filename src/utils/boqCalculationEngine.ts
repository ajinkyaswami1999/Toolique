// Toolique BOQ Calculation Engine & Scope-Aware Material Takeoff
// Pure client-side mathematical engine compliant with IS 456:2000, IS 1786:2008, IS 2212, and IS 1200.

import {
  BOQ_CATEGORIES,
  BOQ_CATALOG,
  type BOQCatalogTemplate,
  type CostDashboardGroup,
  type FormulaMode,
  type MaterialTakeoffBinding,
  type MeasurementUnit,
} from '../data/boqCatalog';
import {
  SPEC_MULTIPLIERS,
  type StructureParameters,
} from '../data/boqPresets';
import type { GlobalRateConfig } from '../data/boqRegionalRates';
import type { CivilRateKey } from '../data/civilRatesData';
import {
  estimateBrickworkMaterials,
  estimateConcreteMaterials,
  estimateFlooringMaterials,
  estimatePaintingMaterials,
  estimatePlasterMaterials,
} from './boqMaterialEstimation';
import {
  CFT_PER_CUM,
  SQFT_PER_SQM,
  STEEL_REBAR_FACTOR,
  calculateRebarWeight,
} from './civilMath';

// -------------------------------------------------------------
// 1. Unit Dimensions & Compatibility Guard
// -------------------------------------------------------------
export type UnitDimension =
  | 'volume'
  | 'area'
  | 'length'
  | 'mass'
  | 'count'
  | 'set'
  | 'litre'
  | 'bag'
  | 'piece';

const UNIT_DIMENSION_MAP: Record<MeasurementUnit, UnitDimension> = {
  Cum: 'volume',
  Cft: 'volume',
  Sqm: 'area',
  Sqft: 'area',
  Rmt: 'length',
  Kg: 'mass',
  MT: 'mass',
  'Nos.': 'count',
  Set: 'set',
  Litre: 'litre',
  Bag: 'bag',
  Piece: 'piece',
};

export function getUnitDimension(unit: MeasurementUnit): UnitDimension {
  return UNIT_DIMENSION_MAP[unit];
}

export function areUnitsCompatible(u1: MeasurementUnit, u2: MeasurementUnit): boolean {
  return getUnitDimension(u1) === getUnitDimension(u2);
}

/**
 * Converts a quantity between compatible units (e.g. Cum <-> Cft, Sqm <-> Sqft, Kg <-> MT).
 * Throws an error if units are incompatible to prevent silent physical mismatches.
 */
export function convertUnitValue(
  value: number,
  fromUnit: MeasurementUnit,
  toUnit: MeasurementUnit
): number {
  if (fromUnit === toUnit) return value;
  if (!areUnitsCompatible(fromUnit, toUnit)) {
    throw new Error(`Incompatible units: cannot convert ${fromUnit} to ${toUnit}`);
  }
  if (fromUnit === 'Cum' && toUnit === 'Cft') return value * CFT_PER_CUM;
  if (fromUnit === 'Cft' && toUnit === 'Cum') return value / CFT_PER_CUM;
  if (fromUnit === 'Sqm' && toUnit === 'Sqft') return value * SQFT_PER_SQM;
  if (fromUnit === 'Sqft' && toUnit === 'Sqm') return value / SQFT_PER_SQM;
  if (fromUnit === 'Kg' && toUnit === 'MT') return value / 1000;
  if (fromUnit === 'MT' && toUnit === 'Kg') return value * 1000;
  return value;
}

/**
 * Safely adds two quantities in compatible units, returning the sum in targetUnit.
 */
export function addCompatibleQuantities(
  qtyA: number,
  unitA: MeasurementUnit,
  qtyB: number,
  unitB: MeasurementUnit,
  targetUnit: MeasurementUnit = unitA
): number {
  const a = convertUnitValue(qtyA, unitA, targetUnit);
  const b = convertUnitValue(qtyB, unitB, targetUnit);
  return Number((a + b).toFixed(4));
}

// -------------------------------------------------------------
// 2. BOQ Line Item Model & Quantity Measurement Sheet
// -------------------------------------------------------------
export interface BOQLineItem {
  id: string;
  code: string;
  categoryId: string;
  name: string;
  description: string;
  specification: string;
  unit: MeasurementUnit;
  formulaMode: FormulaMode;
  length: number;
  width: number;
  height: number;
  count: number;
  deduction: number;
  barDiameterMm: number;
  included: boolean;
  isCustom?: boolean;
  // Editable rates (₹ per unit)
  materialRate: number;
  labourRate: number;
  equipmentRate: number;
  transportRate: number;
  wastagePercent: number;
  // Metadata
  is1200Ref: string;
  requiresEngineeringVerification: boolean;
  materialBinding: MaterialTakeoffBinding;
  mortarRatio?: '1_3' | '1_4' | '1_5' | '1_6';
  plasterThicknessMm?: 6 | 12 | 15 | 20;
  // Computed fields
  grossQuantity: number;
  calculatedQuantity: number;
  procurementQuantity: number;
  formulaExpression: string;
  effectiveMaterialRate: number;
  effectiveLabourRate: number;
  effectiveEquipmentRate: number;
  effectiveTransportRate: number;
  totalRate: number;
  materialAmount: number;
  labourAmount: number;
  equipmentAmount: number;
  transportAmount: number;
  totalAmount: number;
}

export function computeLineItemMetrics(
  item: Omit<
    BOQLineItem,
    | 'grossQuantity'
    | 'calculatedQuantity'
    | 'procurementQuantity'
    | 'formulaExpression'
    | 'effectiveMaterialRate'
    | 'effectiveLabourRate'
    | 'effectiveEquipmentRate'
    | 'effectiveTransportRate'
    | 'totalRate'
    | 'materialAmount'
    | 'labourAmount'
    | 'equipmentAmount'
    | 'transportAmount'
    | 'totalAmount'
  >,
  rateConfig: GlobalRateConfig
): BOQLineItem {
  const l = Math.max(0, Number(item.length) || 0);
  const w = Math.max(0, Number(item.width) || 0);
  const h = Math.max(0, Number(item.height) || 0);
  const n = Math.max(0, Number(item.count) || 0);
  const ded = Math.max(0, Number(item.deduction) || 0);
  const dia = Math.max(0, Number(item.barDiameterMm) || 12);

  let gross: number;
  let net: number;
  let formulaExpression: string;

  switch (item.formulaMode) {
    case 'volume': {
      gross = l * w * h * n;
      net = Math.max(0, gross - ded);
      if (item.unit === 'Cft') {
        formulaExpression = `${l.toFixed(2)} × ${w.toFixed(2)} × ${h.toFixed(2)} × ${n} = ${gross.toFixed(2)} ${item.unit}`;
      } else {
        formulaExpression = `${l.toFixed(2)} × ${w.toFixed(2)} × ${h.toFixed(2)} × ${n}${ded > 0 ? ` − ${ded.toFixed(2)}` : ''} = ${net.toFixed(3)} ${item.unit}`;
      }
      break;
    }
    case 'area': {
      gross = l * w * n;
      net = Math.max(0, gross - ded);
      formulaExpression = `${l.toFixed(2)} × ${w.toFixed(2)} × ${n}${ded > 0 ? ` − ${ded.toFixed(2)}` : ''} = ${net.toFixed(2)} ${item.unit}`;
      break;
    }
    case 'area_deduction': {
      const span = w > 0 ? w : h;
      gross = l * span * n;
      net = Math.max(0, gross - ded);
      formulaExpression = `(${l.toFixed(2)} × ${span.toFixed(2)} × ${n}) − ${ded.toFixed(2)} openings = ${net.toFixed(2)} ${item.unit}`;
      break;
    }
    case 'brickwork': {
      gross = l * w * h * n;
      net = Math.max(0, gross - ded);
      formulaExpression = `(${l.toFixed(2)} × ${h.toFixed(2)} × ${w.toFixed(3)} × ${n}) − ${ded.toFixed(2)} openings = ${net.toFixed(3)} ${item.unit}`;
      break;
    }
    case 'steel_bar': {
      const rebar = calculateRebarWeight(dia, l, n, STEEL_REBAR_FACTOR);
      gross = item.unit === 'MT' ? rebar.weightTonnes : rebar.weightKg;
      net = Math.max(0, gross - ded);
      formulaExpression = `(${dia}² / 162.28) × ${l.toFixed(2)}m × ${n} = ${net.toFixed(2)} ${item.unit}`;
      break;
    }
    case 'length': {
      gross = l * n;
      net = Math.max(0, gross - ded);
      formulaExpression = `${l.toFixed(2)} × ${n}${ded > 0 ? ` − ${ded.toFixed(2)}` : ''} = ${net.toFixed(2)} ${item.unit}`;
      break;
    }
    case 'count':
    default: {
      gross = n;
      net = Math.max(0, gross - ded);
      formulaExpression = `${n} ${item.unit}`;
      break;
    }
  }

  const calculatedQuantity = Number(net.toFixed(3));
  const wastagePct = Math.max(0, Number(item.wastagePercent) || 0);
  // Procurement quantity includes material wastage ONCE (never applied twice)
  const procurementQuantity = Number((calculatedQuantity * (1 + wastagePct / 100)).toFixed(3));

  const effectiveMaterialRate = Number((item.materialRate * rateConfig.materialMultiplier).toFixed(2));
  const effectiveLabourRate = Number((item.labourRate * rateConfig.labourMultiplier).toFixed(2));
  const effectiveEquipmentRate = Number((item.equipmentRate * rateConfig.equipmentMultiplier).toFixed(2));
  const baseTransport = item.transportRate * rateConfig.materialMultiplier;
  const transportSurcharge = effectiveMaterialRate * (Math.max(0, rateConfig.transportPerUnitPct) / 100);
  const effectiveTransportRate = Number((baseTransport > 0 ? baseTransport : transportSurcharge).toFixed(2));

  // Wastage applies to material cost component only
  const materialAmount = Number((procurementQuantity * effectiveMaterialRate).toFixed(2));
  const labourAmount = Number((calculatedQuantity * effectiveLabourRate).toFixed(2));
  const equipmentAmount = Number((calculatedQuantity * effectiveEquipmentRate).toFixed(2));
  const transportAmount = Number((calculatedQuantity * effectiveTransportRate).toFixed(2));
  const totalAmount = Number((materialAmount + labourAmount + equipmentAmount + transportAmount).toFixed(2));

  const totalRate = calculatedQuantity > 0
    ? Number((totalAmount / calculatedQuantity).toFixed(2))
    : Number((effectiveMaterialRate * (1 + wastagePct / 100) + effectiveLabourRate + effectiveEquipmentRate + effectiveTransportRate).toFixed(2));

  return {
    ...item,
    grossQuantity: Number(gross.toFixed(3)),
    calculatedQuantity,
    procurementQuantity,
    formulaExpression,
    effectiveMaterialRate,
    effectiveLabourRate,
    effectiveEquipmentRate,
    effectiveTransportRate,
    totalRate,
    materialAmount,
    labourAmount,
    equipmentAmount,
    transportAmount,
    totalAmount,
  };
}

export function generateInitialBOQItems(
  params: StructureParameters,
  rateConfig: GlobalRateConfig,
  enabledCategories: string[],
  customRates?: Partial<Record<CivilRateKey, number>>
): BOQLineItem[] {
  const cementFactor = customRates?.cement ? customRates.cement / 420 : 1;
  const steelFactor = customRates?.steel ? customRates.steel / 68 : 1;
  const brickFactor = customRates?.bricks ? customRates.bricks / 9 : 1;

  return BOQ_CATALOG.map((tpl: BOQCatalogTemplate) => {
    const dims = tpl.estimateDimensions(params);
    const isCatEnabled = enabledCategories.includes(tpl.categoryId);
    let matRate = tpl.materialRate;

    if (tpl.materialBinding === 'steel_rebar') {
      matRate = Math.round(tpl.materialRate * steelFactor * 100) / 100;
    } else if (tpl.materialBinding === 'brickwork_clay') {
      matRate = Math.round(tpl.materialRate * brickFactor);
    } else if (tpl.materialBinding.startsWith('concrete_') || tpl.materialBinding === 'plaster_cement') {
      matRate = Math.round(tpl.materialRate * cementFactor);
    }

    return computeLineItemMetrics(
      {
        id: tpl.id,
        code: tpl.code,
        categoryId: tpl.categoryId,
        name: tpl.name,
        description: tpl.description,
        specification: tpl.specification,
        unit: tpl.unit,
        formulaMode: tpl.formulaMode,
        length: dims.length,
        width: dims.width,
        height: dims.height,
        count: dims.count,
        deduction: dims.deductionAreaOrVol || 0,
        barDiameterMm: dims.barDiameterMm || tpl.defaultBarDiaMm || 12,
        included: isCatEnabled && (dims.includedByDefault ?? true),
        materialRate: matRate,
        labourRate: tpl.labourRate,
        equipmentRate: tpl.equipmentRate,
        transportRate: tpl.transportRate,
        wastagePercent: tpl.defaultWastagePct,
        is1200Ref: tpl.is1200Ref,
        requiresEngineeringVerification: Boolean(tpl.requiresEngineeringVerification),
        materialBinding: tpl.materialBinding,
        mortarRatio: tpl.mortarRatio,
        plasterThicknessMm: tpl.plasterThicknessMm,
      },
      rateConfig
    );
  });
}

// -------------------------------------------------------------
// 3. Baseline Structural Material Takeoff (Preserves Original Calculator)
// -------------------------------------------------------------
export interface BaselineStructuralSummary {
  cementBags: number;
  cementTons: number;
  cementCost: number;
  cementPct: number;
  sandCuft: number;
  sandBrass: number;
  sandCost: number;
  sandPct: number;
  aggregateCuft: number;
  aggregateBrass: number;
  aggregateCost: number;
  aggregatePct: number;
  steelKg: number;
  steelTons: number;
  steelCost: number;
  steelPct: number;
  bricksCount: number;
  bricksCost: number;
  bricksPct: number;
  totalEstimatedCost: number;
  costPerSqFt: number;
}

export function computeBaselineStructuralTakeoff(
  totalBuiltAreaSqFt: number,
  params: StructureParameters,
  prices: Record<CivilRateKey, number>
): BaselineStructuralSummary {
  const totalSqFt = Math.max(0, totalBuiltAreaSqFt);
  const specDefaults = SPEC_MULTIPLIERS[params.spec];

  const cementCoeff = params.cementBagsPerSqFt ?? specDefaults.cementBagsPerSqFt;
  const sandCoeff = params.sandCftPerSqFt ?? specDefaults.sandCftPerSqFt;
  const aggregateCoeff = params.aggregateCftPerSqFt ?? specDefaults.aggregateCftPerSqFt;
  const steelCoeff = params.steelKgPerSqFt ?? specDefaults.steelKgPerSqFt;
  const bricksCoeff = params.bricksPerSqFt ?? specDefaults.bricksPerSqFt;

  const cementBags = totalSqFt * cementCoeff;
  const sandCuft = totalSqFt * sandCoeff;
  const aggregateCuft = totalSqFt * aggregateCoeff;
  const steelKg = totalSqFt * steelCoeff;
  const bricksCount = totalSqFt * bricksCoeff;

  const cementCost = cementBags * (prices.cement || 420);
  const sandCost = sandCuft * (prices.sand || 65);
  const aggregateCost = aggregateCuft * (prices.aggregate || 70);
  const steelCost = steelKg * (prices.steel || 68);
  const bricksCost = bricksCount * (prices.bricks || 9);

  const totalCost = cementCost + sandCost + aggregateCost + steelCost + bricksCost;
  const costPerSqFt = totalSqFt > 0 ? Math.round(totalCost / totalSqFt) : 0;

  return {
    cementBags: Math.round(cementBags),
    cementTons: Number((cementBags * 0.05).toFixed(2)),
    cementCost: Math.round(cementCost),
    cementPct: totalCost > 0 ? Math.round((cementCost / totalCost) * 100) : 0,

    sandCuft: Math.round(sandCuft),
    sandBrass: Number((sandCuft / 100).toFixed(2)),
    sandCost: Math.round(sandCost),
    sandPct: totalCost > 0 ? Math.round((sandCost / totalCost) * 100) : 0,

    aggregateCuft: Math.round(aggregateCuft),
    aggregateBrass: Number((aggregateCuft / 100).toFixed(2)),
    aggregateCost: Math.round(aggregateCost),
    aggregatePct: totalCost > 0 ? Math.round((aggregateCost / totalCost) * 100) : 0,

    steelKg: Math.round(steelKg),
    steelTons: Number((steelKg / 1000).toFixed(2)),
    steelCost: Math.round(steelCost),
    steelPct: totalCost > 0 ? Math.round((steelCost / totalCost) * 100) : 0,

    bricksCount: Math.round(bricksCount),
    bricksCost: Math.round(bricksCost),
    bricksPct: totalCost > 0 ? Math.round((bricksCost / totalCost) * 100) : 0,

    totalEstimatedCost: Math.round(totalCost),
    costPerSqFt,
  };
}

// -------------------------------------------------------------
// 4. Scope-Aware Expanded Material Takeoff (No Double Counting)
// -------------------------------------------------------------
export interface MaterialTakeoffLine {
  id: string;
  group: 'structural' | 'masonry' | 'finishing' | 'plumbing' | 'electrical';
  name: string;
  quantity: number;
  unit: string;
  secondaryLabel?: string;
  estimatedCost?: number;
}

export interface ExpandedMaterialTakeoff {
  structural: MaterialTakeoffLine[];
  masonry: MaterialTakeoffLine[];
  finishing: MaterialTakeoffLine[];
  plumbing: MaterialTakeoffLine[];
  electrical: MaterialTakeoffLine[];
  totals: {
    cementBags: number;
    steelKg: number;
    sandCuft: number;
    aggregateCuft: number;
    bindingWireKg: number;
    admixtureLitres: number;
    bricksCount: number;
    aacBlocksCount: number;
    tilesSqft: number;
    adhesiveBags: number;
    groutKg: number;
    puttyKg: number;
    primerLitres: number;
    paintLitres: number;
    gypsumBoardsCount: number;
    cpvcRmt: number;
    upvcRmt: number;
    plumbingFittingsNos: number;
    valvesNos: number;
    sanitaryFixturesNos: number;
    copperWireRmt: number;
    pvcConduitRmt: number;
    switchesSocketsNos: number;
    distributionBoardsNos: number;
    lightingFixturesNos: number;
  };
}

export function computeExpandedMaterialTakeoff(
  items: BOQLineItem[],
  enabledCategoryIds: string[],
  prices: Record<CivilRateKey, number>
): ExpandedMaterialTakeoff {
  const activeItems = items.filter(
    (it) => it.included && enabledCategoryIds.includes(it.categoryId) && it.calculatedQuantity > 0
  );

  let structuralCementBags = 0;
  let structuralSandCuft = 0;
  let aggregateCuft = 0;
  let steelKg = 0;
  let bindingWireKg = 0;
  let admixtureLitres = 0;

  let bricksCount = 0;
  let aacBlocksCount = 0;
  let masonryCementBags = 0;
  let masonrySandCuft = 0;

  let tilesSqft = 0;
  let adhesiveBags = 0;
  let groutKg = 0;
  let puttyKg = 0;
  let primerLitres = 0;
  let paintLitres = 0;
  let gypsumBoardsCount = 0;
  let plasterCementBags = 0;
  let plasterSandCuft = 0;

  let cpvcRmt = 0;
  let upvcRmt = 0;
  let plumbingFittingsNos = 0;
  let valvesNos = 0;
  let sanitaryFixturesNos = 0;

  let copperWireRmt = 0;
  let pvcConduitRmt = 0;
  let switchesSocketsNos = 0;
  let distributionBoardsNos = 0;
  let lightingFixturesNos = 0;

  for (const it of activeItems) {
    const qty = it.calculatedQuantity;
    const procQty = it.procurementQuantity;

    switch (it.materialBinding) {
      case 'concrete_pcc':
      case 'concrete_dpc':
      case 'concrete_m20':
      case 'concrete_m25': {
        // Material takeoff uses the procurement quantity (net × (1 + line wastage)) — the same
        // basis as steel and the material cost — so wastage is applied exactly once.
        const isDpc = it.materialBinding === 'concrete_dpc';
        let volCum = 0;
        if (it.unit === 'Cum') volCum = procQty;
        else if (it.unit === 'Cft') volCum = procQty / CFT_PER_CUM;
        // DPC: typical 40 mm thick (1:2:4 / M15 with waterproofing compound); chajjas ~75 mm average
        else if (it.unit === 'Sqm') volCum = procQty * (isDpc ? 0.04 : 0.075);
        else if (it.unit === 'Rmt') volCum = procQty * 0.045; // parapet coping / pile
        const mix = it.materialBinding === 'concrete_pcc'
          ? 'pcc_1_4_8'
          : isDpc
          ? 'pcc_1_2_4'
          : it.materialBinding === 'concrete_m25' ? 'm25' : 'm20';
        // includeSteel = false because steel rebar is a dedicated line item (03.09) -> avoids double counting
        const res = estimateConcreteMaterials(volCum, 'cum', mix, false);
        structuralCementBags += res.cementBags;
        structuralSandCuft += res.sandCft;
        aggregateCuft += res.aggregateCft;
        if (mix !== 'pcc_1_4_8' && !isDpc) {
          admixtureLitres += volCum * 1.8;
        }
        break;
      }
      case 'steel_rebar': {
        const kg = it.unit === 'MT' ? procQty * 1000 : procQty;
        steelKg += kg;
        break;
      }
      case 'binding_wire': {
        bindingWireKg += procQty;
        break;
      }
      case 'admixture': {
        admixtureLitres += procQty;
        break;
      }
      case 'brickwork_clay':
      case 'brickwork_flyash':
      case 'blockwork_aac':
      case 'blockwork_concrete': {
        const volCum = it.unit === 'Cum' ? procQty : it.unit === 'Sqm' ? procQty * 0.115 : procQty / CFT_PER_CUM;
        const bType =
          it.materialBinding === 'brickwork_flyash'
            ? 'fly_ash'
            : it.materialBinding === 'blockwork_aac'
            ? 'aac_block'
            : it.materialBinding === 'blockwork_concrete'
            ? 'concrete_block'
            : 'standard';
        const res = estimateBrickworkMaterials(volCum, 'cum', bType, it.mortarRatio || '1_6');
        if (bType === 'aac_block' || bType === 'concrete_block') {
          aacBlocksCount += res.brickCount;
        } else {
          bricksCount += res.brickCount;
        }
        masonryCementBags += res.cementBags;
        masonrySandCuft += res.sandCft;
        break;
      }
      case 'plaster_cement': {
        // Plaster: the shared method's default 20 % allowance already covers joint filling,
        // uneven surfaces AND wastage, so it is applied to the NET quantity (line wastage not added again).
        const sqm = it.unit === 'Sqft' ? qty / SQFT_PER_SQM : qty;
        const res = estimatePlasterMaterials(sqm, 'sqm', it.plasterThicknessMm || 12, it.mortarRatio || '1_4');
        plasterCementBags += res.cementBags;
        plasterSandCuft += res.sandCft;
        break;
      }
      case 'tiles_floor': {
        const sqm = it.unit === 'Sqft' ? qty / SQFT_PER_SQM : qty;
        const res = estimateFlooringMaterials(sqm, 'sqm', 2, 2, it.wastagePercent || 8, 4, 'adhesive');
        tilesSqft += res.totalTileAreaSqft;
        adhesiveBags += res.adhesiveBags20kg;
        groutKg += res.groutKg;
        break;
      }
      case 'putty': {
        const sqft = it.unit === 'Sqm' ? procQty * SQFT_PER_SQM : procQty;
        const res = estimatePaintingMaterials(sqft, 'sqft', 2);
        puttyKg += res.puttyKg;
        break;
      }
      case 'primer': {
        const sqft = it.unit === 'Sqm' ? procQty * SQFT_PER_SQM : procQty;
        const res = estimatePaintingMaterials(sqft, 'sqft', 2);
        primerLitres += res.primerLitres;
        break;
      }
      case 'paint': {
        const sqft = it.unit === 'Sqm' ? procQty * SQFT_PER_SQM : procQty;
        const res = estimatePaintingMaterials(sqft, 'sqft', 2);
        paintLitres += res.paintLitres;
        break;
      }
      case 'gypsum_board': {
        const sqm = it.unit === 'Sqft' ? qty / SQFT_PER_SQM : qty;
        // Standard 1830 x 1220 mm gypsum board = 2.23 sqm (or 2400x1200 = 2.88 sqm); using 2.23 sqm
        gypsumBoardsCount += Math.ceil((sqm * (1 + (it.wastagePercent || 5) / 100)) / 2.23);
        break;
      }
      case 'cpvc_pipe':
        cpvcRmt += procQty;
        break;
      case 'upvc_pipe':
        upvcRmt += procQty;
        break;
      case 'plumbing_fitting':
        plumbingFittingsNos += Math.ceil(procQty);
        break;
      case 'plumbing_valve':
        valvesNos += Math.ceil(procQty);
        break;
      case 'sanitary_fixture':
        sanitaryFixturesNos += Math.ceil(qty);
        break;
      case 'copper_wire':
        copperWireRmt += procQty;
        break;
      case 'pvc_conduit':
        pvcConduitRmt += procQty;
        break;
      case 'elec_switch_socket':
        switchesSocketsNos += Math.ceil(qty);
        break;
      case 'elec_db':
        distributionBoardsNos += Math.ceil(qty);
        break;
      case 'elec_light':
        lightingFixturesNos += Math.ceil(qty);
        break;
      default:
        break;
    }
  }

  const totalCementBags = Math.round(structuralCementBags + masonryCementBags + plasterCementBags);
  const totalSandCuft = Math.round(structuralSandCuft + masonrySandCuft + plasterSandCuft);

  const structural: MaterialTakeoffLine[] = [];
  if (structuralCementBags > 0) {
    structural.push({
      id: 'mat_str_cement',
      group: 'structural',
      name: 'Cement (Concrete & RCC)',
      quantity: Math.round(structuralCementBags),
      unit: 'Bags',
      secondaryLabel: `${(structuralCementBags * 0.05).toFixed(2)} MT`,
      estimatedCost: Math.round(structuralCementBags * prices.cement),
    });
  }
  if (steelKg > 0) {
    structural.push({
      id: 'mat_str_steel',
      group: 'structural',
      name: 'Steel Rebar (TMT)',
      quantity: Math.round(steelKg),
      unit: 'Kg',
      secondaryLabel: `${(steelKg / 1000).toFixed(2)} MT`,
      estimatedCost: Math.round(steelKg * prices.steel),
    });
  }
  if (structuralSandCuft > 0) {
    structural.push({
      id: 'mat_str_sand',
      group: 'structural',
      name: 'Sand (Concrete Fine Agg.)',
      quantity: Math.round(structuralSandCuft),
      unit: 'Cu Ft',
      secondaryLabel: `${(structuralSandCuft / 100).toFixed(2)} Brass`,
      estimatedCost: Math.round(structuralSandCuft * prices.sand),
    });
  }
  if (aggregateCuft > 0) {
    structural.push({
      id: 'mat_str_agg',
      group: 'structural',
      name: 'Coarse Aggregate (10/20mm)',
      quantity: Math.round(aggregateCuft),
      unit: 'Cu Ft',
      secondaryLabel: `${(aggregateCuft / 100).toFixed(2)} Brass`,
      estimatedCost: Math.round(aggregateCuft * prices.aggregate),
    });
  }
  if (bindingWireKg > 0) {
    structural.push({
      id: 'mat_str_wire',
      group: 'structural',
      name: 'GI Binding Wire (18G)',
      quantity: Math.round(bindingWireKg),
      unit: 'Kg',
      estimatedCost: Math.round(bindingWireKg * 88),
    });
  }
  if (admixtureLitres > 0) {
    structural.push({
      id: 'mat_str_admix',
      group: 'structural',
      name: 'Concrete Plasticizer / Admixture',
      quantity: Math.round(admixtureLitres),
      unit: 'Litres',
      estimatedCost: Math.round(admixtureLitres * 135),
    });
  }

  const masonry: MaterialTakeoffLine[] = [];
  if (bricksCount > 0) {
    masonry.push({
      id: 'mat_mas_bricks',
      group: 'masonry',
      name: 'Red / Fly Ash Bricks',
      quantity: Math.round(bricksCount),
      unit: 'Pcs',
      secondaryLabel: `~${Math.round(bricksCount / 1000)}k bricks`,
      estimatedCost: Math.round(bricksCount * prices.bricks),
    });
  }
  if (aacBlocksCount > 0) {
    masonry.push({
      id: 'mat_mas_aac',
      group: 'masonry',
      name: 'AAC / Concrete Blocks',
      quantity: Math.round(aacBlocksCount),
      unit: 'Blocks',
      estimatedCost: Math.round(aacBlocksCount * 68),
    });
  }
  if (masonryCementBags > 0) {
    masonry.push({
      id: 'mat_mas_cement',
      group: 'masonry',
      name: 'Cement (Masonry Mortar)',
      quantity: Math.round(masonryCementBags),
      unit: 'Bags',
      estimatedCost: Math.round(masonryCementBags * prices.cement),
    });
  }
  if (masonrySandCuft > 0) {
    masonry.push({
      id: 'mat_mas_sand',
      group: 'masonry',
      name: 'Sand (Masonry Mortar)',
      quantity: Math.round(masonrySandCuft),
      unit: 'Cu Ft',
      secondaryLabel: `${(masonrySandCuft / 100).toFixed(2)} Brass`,
      estimatedCost: Math.round(masonrySandCuft * prices.sand),
    });
  }

  const finishing: MaterialTakeoffLine[] = [];
  if (plasterCementBags > 0) {
    finishing.push({
      id: 'mat_fin_plaster_cement',
      group: 'finishing',
      name: 'Cement (Plastering)',
      quantity: Math.round(plasterCementBags),
      unit: 'Bags',
      estimatedCost: Math.round(plasterCementBags * prices.cement),
    });
  }
  if (plasterSandCuft > 0) {
    finishing.push({
      id: 'mat_fin_plaster_sand',
      group: 'finishing',
      name: 'Fine Sand (Plastering)',
      quantity: Math.round(plasterSandCuft),
      unit: 'Cu Ft',
      estimatedCost: Math.round(plasterSandCuft * prices.sand),
    });
  }
  if (tilesSqft > 0) {
    finishing.push({
      id: 'mat_fin_tiles',
      group: 'finishing',
      name: 'Flooring & Wall Tiles',
      quantity: Math.round(tilesSqft),
      unit: 'Sq Ft',
      secondaryLabel: `${Math.ceil(tilesSqft / 16)} Boxes`,
    });
  }
  if (adhesiveBags > 0) {
    finishing.push({
      id: 'mat_fin_adh',
      group: 'finishing',
      name: 'Polymer Tile Adhesive',
      quantity: Math.round(adhesiveBags),
      unit: 'Bags (20kg)',
    });
  }
  if (groutKg > 0) {
    finishing.push({
      id: 'mat_fin_grout',
      group: 'finishing',
      name: 'Tile Grout',
      quantity: Number(groutKg.toFixed(1)),
      unit: 'Kg',
    });
  }
  if (puttyKg > 0) {
    finishing.push({
      id: 'mat_fin_putty',
      group: 'finishing',
      name: 'Wall Putty',
      quantity: Math.round(puttyKg),
      unit: 'Kg',
      secondaryLabel: `${Math.ceil(puttyKg / 40)} Bags (40kg)`,
    });
  }
  if (primerLitres > 0) {
    finishing.push({
      id: 'mat_fin_primer',
      group: 'finishing',
      name: 'Interior / Exterior Primer',
      quantity: Number(primerLitres.toFixed(1)),
      unit: 'Litres',
    });
  }
  if (paintLitres > 0) {
    finishing.push({
      id: 'mat_fin_paint',
      group: 'finishing',
      name: 'Emulsion / Enamel Paint',
      quantity: Number(paintLitres.toFixed(1)),
      unit: 'Litres',
    });
  }
  if (gypsumBoardsCount > 0) {
    finishing.push({
      id: 'mat_fin_gypsum',
      group: 'finishing',
      name: 'Gypsum False Ceiling Boards',
      quantity: gypsumBoardsCount,
      unit: 'Boards',
    });
  }

  const plumbing: MaterialTakeoffLine[] = [];
  if (cpvcRmt > 0) plumbing.push({ id: 'mat_plm_cpvc', group: 'plumbing', name: 'CPVC Water Pipes', quantity: Math.round(cpvcRmt), unit: 'Rmt' });
  if (upvcRmt > 0) plumbing.push({ id: 'mat_plm_upvc', group: 'plumbing', name: 'UPVC / SWR Pipes', quantity: Math.round(upvcRmt), unit: 'Rmt' });
  if (plumbingFittingsNos > 0) plumbing.push({ id: 'mat_plm_fit', group: 'plumbing', name: 'Pipe Fittings & Traps', quantity: plumbingFittingsNos, unit: 'Nos.' });
  if (valvesNos > 0) plumbing.push({ id: 'mat_plm_val', group: 'plumbing', name: 'Control & Isolation Valves', quantity: valvesNos, unit: 'Nos.' });
  if (sanitaryFixturesNos > 0) plumbing.push({ id: 'mat_plm_san', group: 'plumbing', name: 'Sanitary Fixtures & Faucets', quantity: sanitaryFixturesNos, unit: 'Nos.' });

  const electrical: MaterialTakeoffLine[] = [];
  if (copperWireRmt > 0) electrical.push({ id: 'mat_elc_wire', group: 'electrical', name: 'FRLS Copper Wire', quantity: Math.round(copperWireRmt), unit: 'Rmt', secondaryLabel: `${Math.ceil(copperWireRmt / 90)} Coils (90m)` });
  if (pvcConduitRmt > 0) electrical.push({ id: 'mat_elc_cond', group: 'electrical', name: 'PVC Conduits', quantity: Math.round(pvcConduitRmt), unit: 'Rmt' });
  if (switchesSocketsNos > 0) electrical.push({ id: 'mat_elc_sw', group: 'electrical', name: 'Switches, Sockets & MCBs', quantity: switchesSocketsNos, unit: 'Nos.' });
  if (distributionBoardsNos > 0) electrical.push({ id: 'mat_elc_db', group: 'electrical', name: 'Distribution Boards & Panels', quantity: distributionBoardsNos, unit: 'Nos.' });
  if (lightingFixturesNos > 0) electrical.push({ id: 'mat_elc_lgt', group: 'electrical', name: 'LED Lighting Fixtures', quantity: lightingFixturesNos, unit: 'Nos.' });

  return {
    structural,
    masonry,
    finishing,
    plumbing,
    electrical,
    totals: {
      cementBags: totalCementBags,
      steelKg: Math.round(steelKg),
      sandCuft: totalSandCuft,
      aggregateCuft: Math.round(aggregateCuft),
      bindingWireKg: Math.round(bindingWireKg),
      admixtureLitres: Math.round(admixtureLitres),
      bricksCount: Math.round(bricksCount),
      aacBlocksCount: Math.round(aacBlocksCount),
      tilesSqft: Math.round(tilesSqft),
      adhesiveBags: Math.round(adhesiveBags),
      groutKg: Number(groutKg.toFixed(1)),
      puttyKg: Math.round(puttyKg),
      primerLitres: Number(primerLitres.toFixed(1)),
      paintLitres: Number(paintLitres.toFixed(1)),
      gypsumBoardsCount,
      cpvcRmt: Math.round(cpvcRmt),
      upvcRmt: Math.round(upvcRmt),
      plumbingFittingsNos,
      valvesNos,
      sanitaryFixturesNos,
      copperWireRmt: Math.round(copperWireRmt),
      pvcConduitRmt: Math.round(pvcConduitRmt),
      switchesSocketsNos,
      distributionBoardsNos,
      lightingFixturesNos,
    },
  };
}

// -------------------------------------------------------------
// 5. Project Cost Dashboard & Reconciliation Engine
// -------------------------------------------------------------
export interface CategoryCostSummary {
  categoryId: string;
  categoryName: string;
  shortName: string;
  costGroup: CostDashboardGroup;
  activeItemsCount: number;
  materialCost: number;
  labourCost: number;
  equipmentCost: number;
  transportCost: number;
  directCost: number;
  sharePct: number;
}

export interface ProjectCostDashboard {
  byGroup: Record<CostDashboardGroup, number>;
  byCategory: CategoryCostSummary[];
  totalMaterialCost: number;
  totalLabourCost: number;
  totalEquipmentCost: number;
  totalTransportCost: number;
  directConstructionCost: number;
  overheadAmount: number;
  contractorProfitAmount: number;
  contingencyAmount: number;
  preTaxSubtotal: number;
  gstAmount: number;
  totalEstimatedProjectCost: number;
  costPerSqFt: number;
  costPerSqm: number;
  reconciliationDiff: number;
}

export function computeProjectCostDashboard(
  items: BOQLineItem[],
  enabledCategoryIds: string[],
  rateConfig: GlobalRateConfig,
  builtUpAreaSqFt: number
): ProjectCostDashboard {
  const byGroup: Record<CostDashboardGroup, number> = {
    structural: 0,
    civil: 0,
    finishing: 0,
    electrical: 0,
    plumbing: 0,
    hvac: 0,
    fire: 0,
    external: 0,
  };

  let totalMaterialCost = 0;
  let totalLabourCost = 0;
  let totalEquipmentCost = 0;
  let totalTransportCost = 0;

  const rawByCategory: CategoryCostSummary[] = BOQ_CATEGORIES.map((cat) => {
    const isCatEnabled = enabledCategoryIds.includes(cat.id);
    const catItems = isCatEnabled
      ? items.filter((it) => it.categoryId === cat.id && it.included)
      : [];

    let mat = 0;
    let lab = 0;
    let eq = 0;
    let trn = 0;
    let dir = 0;

    for (const it of catItems) {
      mat += it.materialAmount;
      lab += it.labourAmount;
      eq += it.equipmentAmount;
      trn += it.transportAmount;
      dir += it.totalAmount;
    }

    byGroup[cat.costGroup] = Number((byGroup[cat.costGroup] + dir).toFixed(2));
    totalMaterialCost += mat;
    totalLabourCost += lab;
    totalEquipmentCost += eq;
    totalTransportCost += trn;

    return {
      categoryId: cat.id,
      categoryName: cat.name,
      shortName: cat.shortName,
      costGroup: cat.costGroup,
      activeItemsCount: catItems.length,
      materialCost: Number(mat.toFixed(2)),
      labourCost: Number(lab.toFixed(2)),
      equipmentCost: Number(eq.toFixed(2)),
      transportCost: Number(trn.toFixed(2)),
      directCost: Number(dir.toFixed(2)),
      sharePct: 0,
    };
  });

  const directConstructionCost = Number(
    rawByCategory.reduce((acc, c) => acc + c.directCost, 0).toFixed(2)
  );

  const byCategory = rawByCategory.map((c) => ({
    ...c,
    sharePct: directConstructionCost > 0 ? Number(((c.directCost / directConstructionCost) * 100).toFixed(1)) : 0,
  }));

  const overheadAmount = Number(
    (directConstructionCost * (Math.max(0, rateConfig.overheadPercent) / 100)).toFixed(2)
  );
  const contractorProfitAmount = Number(
    ((directConstructionCost + overheadAmount) * (Math.max(0, rateConfig.contractorProfitPercent) / 100)).toFixed(2)
  );
  const contingencyAmount = Number(
    (directConstructionCost * (Math.max(0, rateConfig.contingencyPercent) / 100)).toFixed(2)
  );
  const preTaxSubtotal = Number(
    (directConstructionCost + overheadAmount + contractorProfitAmount + contingencyAmount).toFixed(2)
  );
  const gstAmount = Number(
    (preTaxSubtotal * (Math.max(0, rateConfig.gstPercent) / 100)).toFixed(2)
  );
  const totalEstimatedProjectCost = Number((preTaxSubtotal + gstAmount).toFixed(2));

  const areaSqFt = Math.max(0, builtUpAreaSqFt);
  const areaSqm = areaSqFt / SQFT_PER_SQM;
  const costPerSqFt = areaSqFt > 0 ? Math.round(totalEstimatedProjectCost / areaSqFt) : 0;
  const costPerSqm = areaSqm > 0 ? Math.round(totalEstimatedProjectCost / areaSqm) : 0;

  const sumGroups = Object.values(byGroup).reduce((a, b) => a + b, 0);
  const reconciliationDiff = Number(
    Math.abs(
      totalEstimatedProjectCost -
        (sumGroups + overheadAmount + contractorProfitAmount + contingencyAmount + gstAmount)
    ).toFixed(2)
  );

  return {
    byGroup,
    byCategory,
    totalMaterialCost: Number(totalMaterialCost.toFixed(2)),
    totalLabourCost: Number(totalLabourCost.toFixed(2)),
    totalEquipmentCost: Number(totalEquipmentCost.toFixed(2)),
    totalTransportCost: Number(totalTransportCost.toFixed(2)),
    directConstructionCost,
    overheadAmount,
    contractorProfitAmount,
    contingencyAmount,
    preTaxSubtotal,
    gstAmount,
    totalEstimatedProjectCost,
    costPerSqFt,
    costPerSqm,
    reconciliationDiff,
  };
}
