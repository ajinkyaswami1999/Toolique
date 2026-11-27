// Material Procurement Schedule Engine
// Produces required vs procurement quantities without double-applying wastage.

import type { BBSSummaryResult } from './bbsCalculator';
import type { ConcreteMaterialBreakdown } from './concreteCalculator';
import type { ShutteringCalculationResult } from './shutteringCalculator';
import type { DiameterBreakdownKg, SteelCalculationResult } from './steelCalculator';
import { RCC_CONSTANTS, roundTo } from './unitConverter';

export interface RCCRateSettings {
  cementBag: number;          // ₹ per 50 kg bag
  sandCft: number;            // ₹ per cu.ft
  aggregateCft: number;       // ₹ per cu.ft
  steelKg: number;            // ₹ per kg
  bindingWireKg: number;      // ₹ per kg
  admixtureLitre: number;     // ₹ per litre
  waterPer1000L: number;      // ₹ per 1000 litres
  shutteringMaterialPerUnit: number; // ₹ per sq.ft or m²
  shutteringLabourPerUnit: number;   // ₹ per sq.ft or m²
  concreteLabourPerM3: number; // ₹ per m³ (mixing, pouring, vibrating, curing)
  steelFixingLabourPerKg: number; // ₹ per kg (bar bending & tying)
  equipmentPerM3: number;     // ₹ per m³ (vibrator, hoist, mixer/pump hire)
  transportPerM3: number;     // ₹ per m³ (freight / unloading)
  miscLumpSum: number;        // ₹ miscellaneous sundries (cover blocks, oil, testing)
}

export const DEFAULT_RCC_RATES: RCCRateSettings = {
  cementBag: 420,
  sandCft: 65,
  aggregateCft: 70,
  steelKg: 68,
  bindingWireKg: 88,
  admixtureLitre: 130,
  waterPer1000L: 80,
  shutteringMaterialPerUnit: 22,
  shutteringLabourPerUnit: 18,
  concreteLabourPerM3: 950,
  steelFixingLabourPerKg: 9.5,
  equipmentPerM3: 280,
  transportPerM3: 180,
  miscLumpSum: 0,
};

export interface ProcurementLineItem {
  id: string;
  group: 'cement' | 'sand' | 'aggregate' | 'steel' | 'other';
  name: string;
  requiredQty: number;
  procurementQty: number;
  unit: string;
  secondaryText: string;
  rate: number;
  totalCost: number;
}

export interface MaterialProcurementSchedule {
  cement: {
    requiredKg: number;
    procurementKg: number;
    bags: number;
    tonnes: number;
    totalCost: number;
  };
  sand: {
    requiredM3: number;
    procurementM3: number;
    cft: number;
    brass: number;
    tonnes: number;
    totalCost: number;
  };
  aggregate: {
    requiredM3: number;
    procurementM3: number;
    cft: number;
    brass: number;
    tonnes: number;
    agg20mmTonnes: number;
    agg10mmTonnes: number;
    totalCost: number;
  };
  steel: {
    source: 'bbs' | 'ratio';
    requiredKg: number;
    procurementKg: number;
    tonnes: number;
    wastagePercent: number;
    bindingWireKg: number;
    diameterSummary: DiameterBreakdownKg;
    totalCost: number;
    bindingWireCost: number;
  };
  other: {
    admixtureLitres: number;
    admixtureCost: number;
    waterLitres: number;
    waterCost: number;
    shutteringSqFt: number;
    shutteringSqM: number;
    shutteringCost: number;
    labourCost: number;
    equipmentCost: number;
    transportCost: number;
    coverBlocksCount: number;
  };
  rows: ProcurementLineItem[];
}

export function buildMaterialProcurementSchedule(params: {
  concrete: ConcreteMaterialBreakdown;
  steelRatioResult: SteelCalculationResult;
  shuttering: ShutteringCalculationResult;
  rates: RCCRateSettings;
  bbsSummary?: BBSSummaryResult | null;
  useBBSSteelIfAvailable?: boolean;
}): MaterialProcurementSchedule {
  const { concrete, steelRatioResult, shuttering, rates, bbsSummary, useBBSSteelIfAvailable } = params;

  // Required (net before concrete wastage) vs Procurement (with wastage applied once)
  const wasteDiv = 1 + concrete.wastagePercent / 100;
  const reqCementKg = Math.round(concrete.cementKg / wasteDiv);
  const reqSandM3 = roundTo(concrete.sandM3 / wasteDiv, 3);
  const reqAggM3 = roundTo(concrete.aggM3 / wasteDiv, 3);

  const cementCost = Math.round(concrete.cementBags * rates.cementBag);
  const sandCost = Math.round(concrete.sandCuFt * rates.sandCft);
  const aggregateCost = Math.round(concrete.aggCuFt * rates.aggregateCft);

  const hasBBS = Boolean(useBBSSteelIfAvailable && bbsSummary && bbsSummary.rows.length > 0);
  const steelReqKg = hasBBS ? Math.round(bbsSummary!.netSteelKg) : steelRatioResult.rawSteelWeightKg;
  const steelProcKg = hasBBS ? Math.round(bbsSummary!.procurementSteelKg) : steelRatioResult.procurementSteelWeightKg;
  const steelTonnes = roundTo(steelProcKg / 1000, 3);
  const steelWastagePct = hasBBS ? bbsSummary!.wastagePercent : steelRatioResult.steelWastagePercent;
  const bindingWireKg = hasBBS ? Math.ceil(bbsSummary!.bindingWireKg) : steelRatioResult.bindingWireKg;

  const diameterSummary: DiameterBreakdownKg = hasBBS
    ? {
        dia6mmKg: Math.round(bbsSummary!.byDiameter.find((d) => d.diameterMm === 6)?.procurementWeightKg || 0),
        dia8mmKg: Math.round(bbsSummary!.byDiameter.find((d) => d.diameterMm === 8)?.procurementWeightKg || 0),
        dia10mmKg: Math.round(bbsSummary!.byDiameter.find((d) => d.diameterMm === 10)?.procurementWeightKg || 0),
        dia12mmKg: Math.round(bbsSummary!.byDiameter.find((d) => d.diameterMm === 12)?.procurementWeightKg || 0),
        dia16mmKg: Math.round(bbsSummary!.byDiameter.find((d) => d.diameterMm === 16)?.procurementWeightKg || 0),
        dia20mmKg: Math.round(bbsSummary!.byDiameter.find((d) => d.diameterMm === 20)?.procurementWeightKg || 0),
        dia25mmKg: Math.round(bbsSummary!.byDiameter.find((d) => d.diameterMm === 25)?.procurementWeightKg || 0),
        dia32mmKg: Math.round(bbsSummary!.byDiameter.find((d) => d.diameterMm === 32)?.procurementWeightKg || 0),
      }
    : steelRatioResult.diameterBreakdown;

  const steelCost = Math.round(steelProcKg * rates.steelKg);
  const bindingWireCost = Math.round(bindingWireKg * rates.bindingWireKg);
  const admixtureCost = Math.round(concrete.admixtureLiters * rates.admixtureLitre);
  const waterCost = Math.round((concrete.waterLiters / 1000) * rates.waterPer1000L);

  const concreteLabourCost = Math.round(concrete.wetVolumeWithWastageM3 * rates.concreteLabourPerM3);
  const steelLabourCost = Math.round(steelProcKg * rates.steelFixingLabourPerKg);
  const totalLabourCost = concreteLabourCost + steelLabourCost + shuttering.labourCost;
  const equipmentCost = Math.round(concrete.wetVolumeWithWastageM3 * rates.equipmentPerM3);
  const transportCost = Math.round(concrete.wetVolumeWithWastageM3 * rates.transportPerM3);

  const rows: ProcurementLineItem[] = [
    {
      id: 'proc_cement',
      group: 'cement',
      name: 'OPC / PPC Cement (50 kg bags)',
      requiredQty: Math.ceil(reqCementKg / RCC_CONSTANTS.CEMENT_BAG_WEIGHT_KG),
      procurementQty: concrete.cementBags,
      unit: 'Bags',
      secondaryText: `${concrete.cementKg.toLocaleString()} kg (${concrete.cementTonnes} MT)`,
      rate: rates.cementBag,
      totalCost: cementCost,
    },
    {
      id: 'proc_sand',
      group: 'sand',
      name: 'Fine Sand (River / M-Sand)',
      requiredQty: roundTo(reqSandM3, 2),
      procurementQty: concrete.sandCuFt,
      unit: 'Cu.Ft',
      secondaryText: `${concrete.sandM3} m³ • ${concrete.sandBrass} Brass`,
      rate: rates.sandCft,
      totalCost: sandCost,
    },
    {
      id: 'proc_agg',
      group: 'aggregate',
      name: 'Coarse Aggregate (10mm & 20mm)',
      requiredQty: roundTo(reqAggM3, 2),
      procurementQty: concrete.aggCuFt,
      unit: 'Cu.Ft',
      secondaryText: `${concrete.aggM3} m³ • ${concrete.aggBrass} Brass (${concrete.agg20mmTonnes}T 20mm + ${concrete.agg10mmTonnes}T 10mm)`,
      rate: rates.aggregateCft,
      totalCost: aggregateCost,
    },
    {
      id: 'proc_steel',
      group: 'steel',
      name: `TMT Reinforcement Steel (${hasBBS ? 'BBS Verified' : 'Ratio Est.'})`,
      requiredQty: steelReqKg,
      procurementQty: steelProcKg,
      unit: 'Kg',
      secondaryText: `${steelTonnes} MT (incl. ${steelWastagePct}% wastage)`,
      rate: rates.steelKg,
      totalCost: steelCost,
    },
    {
      id: 'proc_wire',
      group: 'steel',
      name: 'GI Binding Wire (18 Gauge)',
      requiredQty: bindingWireKg,
      procurementQty: bindingWireKg,
      unit: 'Kg',
      secondaryText: `~9 kg per MT of rebar`,
      rate: rates.bindingWireKg,
      totalCost: bindingWireCost,
    },
    {
      id: 'proc_admix',
      group: 'other',
      name: 'Concrete Plasticizer / Admixture',
      requiredQty: concrete.admixtureLiters,
      procurementQty: concrete.admixtureLiters,
      unit: 'Litres',
      secondaryText: `Mixing water: ${concrete.waterLiters.toLocaleString()} L`,
      rate: rates.admixtureLitre,
      totalCost: admixtureCost,
    },
    {
      id: 'proc_shutter',
      group: 'other',
      name: 'Shuttering Formwork Material (Amortized)',
      requiredQty: shuttering.netContactAreaSqFt,
      procurementQty: shuttering.procurementAreaSqFt,
      unit: 'Sq.Ft',
      secondaryText: `${shuttering.netContactAreaSqM} m² • ~${shuttering.plywoodSheets32SqFt} Ply Sheets`,
      rate: rates.shutteringMaterialPerUnit,
      totalCost: shuttering.effectiveMaterialCost,
    },
    {
      id: 'proc_labour',
      group: 'other',
      name: 'Site Execution Labour (Concrete + Steel + Formwork)',
      requiredQty: concrete.wetVolumeWithWastageM3,
      procurementQty: concrete.wetVolumeWithWastageM3,
      unit: 'Lump/m³',
      secondaryText: `Concrete ₹${concreteLabourCost.toLocaleString('en-IN')} + Rebar ₹${steelLabourCost.toLocaleString('en-IN')} + Shuttering ₹${shuttering.labourCost.toLocaleString('en-IN')}`,
      rate: rates.concreteLabourPerM3,
      totalCost: totalLabourCost,
    },
    {
      id: 'proc_transport',
      group: 'other',
      name: 'Material Transportation & Handling',
      requiredQty: concrete.wetVolumeWithWastageM3,
      procurementQty: concrete.wetVolumeWithWastageM3,
      unit: 'm³',
      secondaryText: `Site freight & unloading`,
      rate: rates.transportPerM3,
      totalCost: transportCost,
    },
  ];

  return {
    cement: {
      requiredKg: reqCementKg,
      procurementKg: concrete.cementKg,
      bags: concrete.cementBags,
      tonnes: concrete.cementTonnes,
      totalCost: cementCost,
    },
    sand: {
      requiredM3: reqSandM3,
      procurementM3: concrete.sandM3,
      cft: concrete.sandCuFt,
      brass: concrete.sandBrass,
      tonnes: concrete.sandTonnes,
      totalCost: sandCost,
    },
    aggregate: {
      requiredM3: reqAggM3,
      procurementM3: concrete.aggM3,
      cft: concrete.aggCuFt,
      brass: concrete.aggBrass,
      tonnes: concrete.aggTonnes,
      agg20mmTonnes: concrete.agg20mmTonnes,
      agg10mmTonnes: concrete.agg10mmTonnes,
      totalCost: aggregateCost,
    },
    steel: {
      source: hasBBS ? 'bbs' : 'ratio',
      requiredKg: steelReqKg,
      procurementKg: steelProcKg,
      tonnes: steelTonnes,
      wastagePercent: steelWastagePct,
      bindingWireKg,
      diameterSummary,
      totalCost: steelCost,
      bindingWireCost,
    },
    other: {
      admixtureLitres: concrete.admixtureLiters,
      admixtureCost,
      waterLitres: concrete.waterLiters,
      waterCost,
      shutteringSqFt: shuttering.netContactAreaSqFt,
      shutteringSqM: shuttering.netContactAreaSqM,
      shutteringCost: shuttering.totalShutteringCost,
      labourCost: totalLabourCost,
      equipmentCost,
      transportCost,
      coverBlocksCount: steelRatioResult.coverBlocksCount,
    },
    rows,
  };
}
