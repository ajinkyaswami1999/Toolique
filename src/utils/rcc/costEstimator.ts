// Project-Level RCC Cost Estimator (Materials, Labour, Equipment, Overheads, Contingency & GST)

import type { MaterialProcurementSchedule, RCCRateSettings } from './materialCalculator';
import { assertNonNegativeValue, roundTo } from './unitConverter';

export interface RCCCostMarkupConfig {
  overheadsPercent: number;
  contingencyPercent: number;
  gstPercent: number;
}

export const DEFAULT_RCC_MARKUPS: RCCCostMarkupConfig = {
  overheadsPercent: 5,
  contingencyPercent: 3,
  gstPercent: 18,
};

export interface RCCProjectCostBreakdown {
  concreteMaterialCost: number;
  tmtSteelCost: number;
  shutteringMaterialCost: number;
  bindingWireCost: number;
  materialSubtotal: number;
  concreteLabourCost: number;
  steelLabourCost: number;
  shutteringLabourCost: number;
  labourSubtotal: number;
  equipmentSubtotal: number;
  transportationCost: number;
  miscellaneousCost: number;
  directConstructionCost: number;
  overheadsAmount: number;
  contingencyAmount: number;
  preTaxTotal: number;
  gstAmount: number;
  grandTotal: number;
  costPerCumConcrete: number;
}

export function calculateProjectCostBreakdown(params: {
  procurement: MaterialProcurementSchedule;
  concreteVolM3: number;
  rates: RCCRateSettings;
  markups: RCCCostMarkupConfig;
  coverBlocksUnitCost?: number;
}): RCCProjectCostBreakdown {
  const { procurement, concreteVolM3, rates, markups, coverBlocksUnitCost = 6 } = params;
  assertNonNegativeValue(markups.overheadsPercent, 'Overheads %');
  assertNonNegativeValue(markups.contingencyPercent, 'Contingency %');
  assertNonNegativeValue(markups.gstPercent, 'GST %');

  const concreteMaterialCost =
    procurement.cement.totalCost +
    procurement.sand.totalCost +
    procurement.aggregate.totalCost +
    procurement.other.admixtureCost +
    procurement.other.waterCost;

  const tmtSteelCost = procurement.steel.totalCost;
  const bindingWireCost = procurement.steel.bindingWireCost;

  // Shuttering material cost only (labour is counted in labourSubtotal so never double-counted)
  const shutteringRow = procurement.rows.find((r) => r.id === 'proc_shutter');
  const shutteringMaterialCost = shutteringRow ? shutteringRow.totalCost : 0;

  const materialSubtotal =
    concreteMaterialCost + tmtSteelCost + shutteringMaterialCost + bindingWireCost;

  const concreteLabourCost = Math.round(concreteVolM3 * rates.concreteLabourPerM3);
  const steelLabourCost = Math.round(procurement.steel.procurementKg * rates.steelFixingLabourPerKg);
  const shutteringLabourCost = Math.max(
    0,
    procurement.other.shutteringCost - shutteringMaterialCost
  );
  const labourSubtotal = concreteLabourCost + steelLabourCost + shutteringLabourCost;

  const equipmentSubtotal = procurement.other.equipmentCost;
  const transportationCost = procurement.other.transportCost;
  const miscellaneousCost =
    Math.round(procurement.other.coverBlocksCount * coverBlocksUnitCost) +
    Math.round(rates.miscLumpSum || 0);

  const directConstructionCost =
    materialSubtotal +
    labourSubtotal +
    equipmentSubtotal +
    transportationCost +
    miscellaneousCost;

  const overheadsAmount = Math.round(
    directConstructionCost * (markups.overheadsPercent / 100)
  );
  const contingencyAmount = Math.round(
    directConstructionCost * (markups.contingencyPercent / 100)
  );
  const preTaxTotal = directConstructionCost + overheadsAmount + contingencyAmount;
  const gstAmount = Math.round(preTaxTotal * (markups.gstPercent / 100));
  const grandTotal = preTaxTotal + gstAmount;
  const costPerCumConcrete = concreteVolM3 > 0 ? roundTo(grandTotal / concreteVolM3, 0) : 0;

  return {
    concreteMaterialCost,
    tmtSteelCost,
    shutteringMaterialCost,
    bindingWireCost,
    materialSubtotal,
    concreteLabourCost,
    steelLabourCost,
    shutteringLabourCost,
    labourSubtotal,
    equipmentSubtotal,
    transportationCost,
    miscellaneousCost,
    directConstructionCost,
    overheadsAmount,
    contingencyAmount,
    preTaxTotal,
    gstAmount,
    grandTotal,
    costPerCumConcrete,
  };
}
