// Multi-Floor Project & Member BOQ Management Engine

import { calculateBeamGeometry } from './beamCalculator';
import { calculateColumnGeometry } from './columnCalculator';
import {
  type ConcreteGradeCode,
  type ConcreteMaterialBreakdown,
  type ConcreteMixMode,
  type DesignMixInputs,
  calculateConcreteMaterials,
} from './concreteCalculator';
import { type MemberGeometryResult, calculateFoundationGeometry } from './foundationCalculator';
import type { RCCRateSettings } from './materialCalculator';
import {
  type ShutteringCalculationResult,
  type ShutteringMaterialType,
  type ShutteringRateUnit,
  calculateShutteringStatement,
} from './shutteringCalculator';
import { calculateSlabAndWallGeometry } from './slabCalculator';
import { calculateStaircaseGeometry } from './staircaseCalculator';
import {
  type RCCBOQCategory,
  type RCCElementType,
  type SteelCalculationResult,
  type SteelGradeCode,
  RCC_MEMBER_CATALOG,
  calculateSteelFromRatio,
} from './steelCalculator';
import { type UnitMode, roundTo } from './unitConverter';

export interface ProjectFloor {
  id: string;
  name: string;
  order: number;
}

export interface MemberDimensionsPayload {
  length: number;
  width: number;
  depthOrThick: number;
  height: number;
  diameter: number;
  topLength?: number;
  topWidth?: number;
  slopeHeight?: number;
  step2Length?: number;
  step2Width?: number;
  step2Depth?: number;
  ribCount?: number;
  ribWidth?: number;
  ribExtraDepth?: number;
  tipDepth?: number;
  slabThicknessDeduct?: number;
  chajjaProj?: number;
  chajjaThick?: number;
  stepsCount?: number;
  tread?: number;
  riser?: number;
  waistThick?: number;
  landingLength?: number;
  tankHeight?: number;
  tankBaseThick?: number;
  includeTopSlab?: boolean;
  directVolume?: number;
  customLabel?: string;
}

export interface RCCBOQMemberItem {
  id: string;
  itemNumber: number;
  floorId: string;
  floorName: string;
  category: RCCBOQCategory;
  elementType: RCCElementType;
  memberLabel: string;
  description: string;
  dimensionsText: string;
  unitMode: UnitMode;
  quantity: number;
  mixGrade: ConcreteGradeCode;
  mixMode: ConcreteMixMode;
  designMix?: DesignMixInputs;
  steelGrade: SteelGradeCode;
  steelPercent: number;
  steelWastagePercent: number;
  concreteWastagePercent: number;
  includeAdmixture: boolean;
  dimensions: MemberDimensionsPayload;
  // Computed engineering outputs
  rawWetVolumeM3: number;
  concreteVolM3: number;
  cementKg: number;
  cementBags: number;
  sandM3: number;
  sandCuFt: number;
  sandBrass: number;
  aggM3: number;
  aggCuFt: number;
  aggBrass: number;
  waterLiters: number;
  admixtureLiters: number;
  steelKg: number;
  steelTonnes: number;
  bindingWireKg: number;
  shutteringAreaSqM: number;
  shutteringAreaSqFt: number;
  materialCost: number;
  labourCost: number;
  equipmentCost: number;
  transportCost: number;
  totalCost: number;
}

export interface EvaluateMemberParams {
  elementType: RCCElementType;
  unitMode: UnitMode;
  quantity: number;
  mixGrade: ConcreteGradeCode;
  mixMode: ConcreteMixMode;
  designMix?: DesignMixInputs;
  concreteWastagePercent: number;
  steelPercent: number;
  steelWastagePercent: number;
  includeAdmixture: boolean;
  dimensions: MemberDimensionsPayload;
  rates: RCCRateSettings;
  shutteringMaterial: ShutteringMaterialType;
  shutteringRateUnit: ShutteringRateUnit;
  shutteringReuseCycles: number;
  shutteringWastagePercent: number;
}

export interface EvaluatedMemberResult {
  geometry: MemberGeometryResult;
  concrete: ConcreteMaterialBreakdown;
  steel: SteelCalculationResult;
  shuttering: ShutteringCalculationResult;
  materialCost: number;
  labourCost: number;
  equipmentCost: number;
  transportCost: number;
  totalCost: number;
}

export function evaluateRCCMember(params: EvaluateMemberParams): EvaluatedMemberResult {
  const { elementType, unitMode, quantity, dimensions, rates } = params;
  let geometry: MemberGeometryResult;

  if (
    elementType === 'footing' ||
    elementType === 'combined_footing' ||
    elementType === 'strip_footing' ||
    elementType === 'raft_foundation' ||
    elementType === 'pile_cap' ||
    elementType === 'stepped_footing'
  ) {
    geometry = calculateFoundationGeometry({
      type: elementType,
      unitMode,
      quantity,
      length: dimensions.length,
      width: dimensions.width,
      depth: dimensions.depthOrThick,
      topLength: dimensions.topLength,
      topWidth: dimensions.topWidth,
      slopeHeight: dimensions.slopeHeight,
      step2Length: dimensions.step2Length,
      step2Width: dimensions.step2Width,
      step2Depth: dimensions.step2Depth,
      ribCount: dimensions.ribCount,
      ribWidth: dimensions.ribWidth,
      ribExtraDepth: dimensions.ribExtraDepth,
    });
  } else if (elementType === 'column_rect' || elementType === 'column_round') {
    geometry = calculateColumnGeometry({
      type: elementType,
      unitMode,
      quantity,
      width: dimensions.width,
      depth: dimensions.depthOrThick,
      diameter: dimensions.diameter,
      height: dimensions.height,
    });
  } else if (
    elementType === 'beam' ||
    elementType === 'cantilever_beam' ||
    elementType === 'combined_beam' ||
    elementType === 'lintel_chajja'
  ) {
    geometry = calculateBeamGeometry({
      type: elementType,
      unitMode,
      quantity,
      length: dimensions.length,
      width: dimensions.width,
      depth: dimensions.depthOrThick,
      tipDepth: dimensions.tipDepth,
      slabThicknessDeduct: dimensions.slabThicknessDeduct,
      chajjaProj: dimensions.chajjaProj,
      chajjaThick: dimensions.chajjaThick,
    });
  } else if (elementType === 'stairs') {
    geometry = calculateStaircaseGeometry({
      unitMode,
      quantity,
      flightWidth: dimensions.width,
      stepsCount: dimensions.stepsCount || 10,
      tread: dimensions.tread || 250,
      riser: dimensions.riser || 150,
      waistThickness: dimensions.waistThick || 125,
      landingLength: dimensions.landingLength,
    });
  } else {
    geometry = calculateSlabAndWallGeometry({
      type: elementType,
      unitMode,
      quantity,
      length: dimensions.length,
      width:
        elementType === 'retaining_wall' ||
        elementType === 'rcc_wall' ||
        elementType === 'compound_wall'
          ? dimensions.height
          : dimensions.width,
      thickness: dimensions.depthOrThick,
      tankHeight: dimensions.tankHeight,
      tankBaseThick: dimensions.tankBaseThick,
      includeTopSlab: dimensions.includeTopSlab,
      directVolume: dimensions.directVolume,
      customLabel: dimensions.customLabel,
    });
  }

  const concrete = calculateConcreteMaterials({
    rawWetVolumeM3: geometry.rawWetVolumeM3,
    wastagePercent: params.concreteWastagePercent,
    grade: params.mixGrade,
    mixMode: params.mixMode,
    includeAdmixture: params.includeAdmixture,
    designMix: params.designMix,
  });

  const steel = calculateSteelFromRatio(
    geometry.rawWetVolumeM3,
    params.steelPercent,
    elementType,
    params.steelWastagePercent
  );

  const shuttering = calculateShutteringStatement({
    netContactAreaSqM: geometry.shutteringAreaSqM,
    materialType: params.shutteringMaterial,
    rateUnit: params.shutteringRateUnit,
    materialRatePerUnit: rates.shutteringMaterialPerUnit,
    labourRatePerUnit: rates.shutteringLabourPerUnit,
    reuseCycles: params.shutteringReuseCycles,
    wastagePercent: params.shutteringWastagePercent,
  });

  const cementCost = concrete.cementBags * rates.cementBag;
  const sandCost = Math.round(concrete.sandCuFt * rates.sandCft);
  const aggCost = Math.round(concrete.aggCuFt * rates.aggregateCft);
  const steelCost = Math.round(steel.procurementSteelWeightKg * rates.steelKg);
  const bindingWireCost = Math.round(steel.bindingWireKg * rates.bindingWireKg);
  const admixCost = params.includeAdmixture ? Math.round(concrete.admixtureLiters * rates.admixtureLitre) : 0;
  const waterCost = Math.round((concrete.waterLiters / 1000) * rates.waterPer1000L);

  const materialCost =
    cementCost +
    sandCost +
    aggCost +
    steelCost +
    bindingWireCost +
    admixCost +
    waterCost +
    shuttering.effectiveMaterialCost;

  const concreteLabour = Math.round(concrete.wetVolumeWithWastageM3 * rates.concreteLabourPerM3);
  const steelLabour = Math.round(steel.procurementSteelWeightKg * rates.steelFixingLabourPerKg);
  const labourCost = concreteLabour + steelLabour + shuttering.labourCost;
  const equipmentCost = Math.round(concrete.wetVolumeWithWastageM3 * rates.equipmentPerM3);
  const transportCost = Math.round(concrete.wetVolumeWithWastageM3 * rates.transportPerM3);
  const totalCost = materialCost + labourCost + equipmentCost + transportCost;

  return {
    geometry,
    concrete,
    steel,
    shuttering,
    materialCost,
    labourCost,
    equipmentCost,
    transportCost,
    totalCost,
  };
}

export function createBOQMemberItem(params: {
  id?: string;
  itemNumber: number;
  floorId: string;
  floorName: string;
  description?: string;
  evalParams: EvaluateMemberParams;
  steelGrade: SteelGradeCode;
}): RCCBOQMemberItem {
  const { evalParams } = params;
  const res = evaluateRCCMember(evalParams);
  const meta = RCC_MEMBER_CATALOG[evalParams.elementType];

  return {
    id: params.id || `rcc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    itemNumber: params.itemNumber,
    floorId: params.floorId,
    floorName: params.floorName,
    category: meta.boqCategory,
    elementType: evalParams.elementType,
    memberLabel: meta.name,
    description: params.description?.trim() || res.geometry.specDescription,
    dimensionsText: res.geometry.specDescription,
    unitMode: evalParams.unitMode,
    quantity: evalParams.quantity,
    mixGrade: evalParams.mixGrade,
    mixMode: evalParams.mixMode,
    designMix: evalParams.designMix,
    steelGrade: params.steelGrade,
    steelPercent: evalParams.steelPercent,
    steelWastagePercent: evalParams.steelWastagePercent,
    concreteWastagePercent: evalParams.concreteWastagePercent,
    includeAdmixture: evalParams.includeAdmixture,
    dimensions: evalParams.dimensions,
    rawWetVolumeM3: res.geometry.rawWetVolumeM3,
    concreteVolM3: res.concrete.wetVolumeWithWastageM3,
    cementKg: res.concrete.cementKg,
    cementBags: res.concrete.cementBags,
    sandM3: res.concrete.sandM3,
    sandCuFt: res.concrete.sandCuFt,
    sandBrass: res.concrete.sandBrass,
    aggM3: res.concrete.aggM3,
    aggCuFt: res.concrete.aggCuFt,
    aggBrass: res.concrete.aggBrass,
    waterLiters: res.concrete.waterLiters,
    admixtureLiters: res.concrete.admixtureLiters,
    steelKg: res.steel.procurementSteelWeightKg,
    steelTonnes: res.steel.steelTonnes,
    bindingWireKg: res.steel.bindingWireKg,
    shutteringAreaSqM: res.shuttering.netContactAreaSqM,
    shutteringAreaSqFt: res.shuttering.netContactAreaSqFt,
    materialCost: res.materialCost,
    labourCost: res.labourCost,
    equipmentCost: res.equipmentCost,
    transportCost: res.transportCost,
    totalCost: res.totalCost,
  };
}

export interface ConsolidatedBOQTotals {
  itemCount: number;
  rawWetVolumeM3: number;
  totalConcreteM3: number;
  totalCementKg: number;
  totalCementBags: number;
  totalSandM3: number;
  totalSandCuFt: number;
  totalSandBrass: number;
  totalAggM3: number;
  totalAggCuFt: number;
  totalAggBrass: number;
  totalWaterLiters: number;
  totalAdmixtureLiters: number;
  totalSteelKg: number;
  totalSteelTonnes: number;
  totalBindingWireKg: number;
  totalShutteringSqM: number;
  totalShutteringSqFt: number;
  totalMaterialCost: number;
  totalLabourCost: number;
  totalEquipmentCost: number;
  totalTransportCost: number;
  totalCost: number;
}

export function aggregateBOQItems(items: RCCBOQMemberItem[]): ConsolidatedBOQTotals {
  const sum = items.reduce(
    (acc, it) => {
      acc.rawWetVolumeM3 += it.rawWetVolumeM3;
      acc.totalConcreteM3 += it.concreteVolM3;
      acc.totalCementKg += it.cementKg;
      acc.totalCementBags += it.cementBags;
      acc.totalSandM3 += it.sandM3;
      acc.totalSandCuFt += it.sandCuFt;
      acc.totalSandBrass += it.sandBrass;
      acc.totalAggM3 += it.aggM3;
      acc.totalAggCuFt += it.aggCuFt;
      acc.totalAggBrass += it.aggBrass;
      acc.totalWaterLiters += it.waterLiters;
      acc.totalAdmixtureLiters += it.admixtureLiters;
      acc.totalSteelKg += it.steelKg;
      acc.totalBindingWireKg += it.bindingWireKg;
      acc.totalShutteringSqM += it.shutteringAreaSqM;
      acc.totalShutteringSqFt += it.shutteringAreaSqFt;
      acc.totalMaterialCost += it.materialCost;
      acc.totalLabourCost += it.labourCost;
      acc.totalEquipmentCost += it.equipmentCost;
      acc.totalTransportCost += it.transportCost;
      acc.totalCost += it.totalCost;
      return acc;
    },
    {
      rawWetVolumeM3: 0,
      totalConcreteM3: 0,
      totalCementKg: 0,
      totalCementBags: 0,
      totalSandM3: 0,
      totalSandCuFt: 0,
      totalSandBrass: 0,
      totalAggM3: 0,
      totalAggCuFt: 0,
      totalAggBrass: 0,
      totalWaterLiters: 0,
      totalAdmixtureLiters: 0,
      totalSteelKg: 0,
      totalBindingWireKg: 0,
      totalShutteringSqM: 0,
      totalShutteringSqFt: 0,
      totalMaterialCost: 0,
      totalLabourCost: 0,
      totalEquipmentCost: 0,
      totalTransportCost: 0,
      totalCost: 0,
    }
  );

  return {
    itemCount: items.length,
    rawWetVolumeM3: roundTo(sum.rawWetVolumeM3, 3),
    totalConcreteM3: roundTo(sum.totalConcreteM3, 3),
    totalCementKg: Math.round(sum.totalCementKg),
    totalCementBags: Math.round(sum.totalCementBags),
    totalSandM3: roundTo(sum.totalSandM3, 3),
    totalSandCuFt: Math.round(sum.totalSandCuFt),
    totalSandBrass: roundTo(sum.totalSandBrass, 2),
    totalAggM3: roundTo(sum.totalAggM3, 3),
    totalAggCuFt: Math.round(sum.totalAggCuFt),
    totalAggBrass: roundTo(sum.totalAggBrass, 2),
    totalWaterLiters: Math.round(sum.totalWaterLiters),
    totalAdmixtureLiters: roundTo(sum.totalAdmixtureLiters, 2),
    totalSteelKg: Math.round(sum.totalSteelKg),
    totalSteelTonnes: roundTo(sum.totalSteelKg / 1000, 3),
    totalBindingWireKg: Math.round(sum.totalBindingWireKg),
    totalShutteringSqM: roundTo(sum.totalShutteringSqM, 2),
    totalShutteringSqFt: Math.round(sum.totalShutteringSqFt),
    totalMaterialCost: Math.round(sum.totalMaterialCost),
    totalLabourCost: Math.round(sum.totalLabourCost),
    totalEquipmentCost: Math.round(sum.totalEquipmentCost),
    totalTransportCost: Math.round(sum.totalTransportCost),
    totalCost: Math.round(sum.totalCost),
  };
}

export function reindexBOQItems(items: RCCBOQMemberItem[]): RCCBOQMemberItem[] {
  return items.map((it, idx) => ({ ...it, itemNumber: idx + 1 }));
}

export function reorderBOQItem(
  items: RCCBOQMemberItem[],
  itemId: string,
  direction: 'up' | 'down'
): RCCBOQMemberItem[] {
  const idx = items.findIndex((i) => i.id === itemId);
  if (idx === -1) return items;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= items.length) return items;

  const copy = [...items];
  const [moved] = copy.splice(idx, 1);
  copy.splice(targetIdx, 0, moved);
  return reindexBOQItems(copy);
}

export function duplicateFloorWithMembers(params: {
  floors: ProjectFloor[];
  items: RCCBOQMemberItem[];
  sourceFloorId: string;
  newFloorName: string;
}): { floors: ProjectFloor[]; items: RCCBOQMemberItem[]; newFloor: ProjectFloor } {
  const newFloorId = `fl_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const newFloor: ProjectFloor = {
    id: newFloorId,
    name: params.newFloorName,
    order: params.floors.length + 1,
  };
  const sourceItems = params.items.filter((it) => it.floorId === params.sourceFloorId);
  const clonedItems = sourceItems.map((it) => ({
    ...it,
    id: `rcc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    floorId: newFloorId,
    floorName: params.newFloorName,
  }));

  return {
    floors: [...params.floors, newFloor],
    items: reindexBOQItems([...params.items, ...clonedItems]),
    newFloor,
  };
}
