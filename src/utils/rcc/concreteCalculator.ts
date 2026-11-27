// Concrete Mix Proportioning & Material Calculator
// Compliant with IS 456:2000 (Nominal Mixes up to M20) and IS 10262:2019 (Design Mix Methodology).

import {
  RCC_CONSTANTS,
  assertNonNegativeValue,
  assertPositiveValue,
  cftToBrass,
  cumToCft,
  roundTo,
} from './unitConverter';

export type ConcreteGradeCode = 'M10' | 'M15' | 'M20' | 'M25' | 'M30' | 'M35' | 'M40';
export type ConcreteMixMode = 'nominal' | 'design';

export interface NominalMixDefinition {
  grade: ConcreteGradeCode;
  name: string;
  cementPart: number;
  sandPart: number;
  aggregatePart: number;
  strengthMpa: number;
  defaultWCRatio: number;
  isNominalPermittedIS456: boolean;
  is456Note: string;
  recommendedFor: string;
}

export const RCC_MIX_GRADES: Record<ConcreteGradeCode, NominalMixDefinition> = {
  M10: {
    grade: 'M10',
    name: 'M10 (1:3:6)',
    cementPart: 1,
    sandPart: 3,
    aggregatePart: 6,
    strengthMpa: 10,
    defaultWCRatio: 0.6,
    isNominalPermittedIS456: true,
    is456Note: 'Permitted as nominal mix per IS 456:2000 Table 9 (PCC / Lean Concrete only, NOT for RCC).',
    recommendedFor: 'PCC mud-mat, levelling beds, non-structural sub-base',
  },
  M15: {
    grade: 'M15',
    name: 'M15 (1:2:4)',
    cementPart: 1,
    sandPart: 2,
    aggregatePart: 4,
    strengthMpa: 15,
    defaultWCRatio: 0.58,
    isNominalPermittedIS456: true,
    is456Note: 'Permitted as nominal mix per IS 456:2000 Table 9 (PCC / light unreinforced concrete; RCC min is M20).',
    recommendedFor: 'Plain flooring, pathways, non-structural bedding',
  },
  M20: {
    grade: 'M20',
    name: 'M20 (1:1.5:3)',
    cementPart: 1,
    sandPart: 1.5,
    aggregatePart: 3,
    strengthMpa: 20,
    defaultWCRatio: 0.55,
    isNominalPermittedIS456: true,
    is456Note: 'Permitted as nominal mix per IS 456:2000 Table 9; minimum grade for structural RCC (Cl. 6.1.2).',
    recommendedFor: 'Standard residential RCC slabs, beams, columns & footings',
  },
  M25: {
    grade: 'M25',
    name: 'M25 (Design Mix / 1:1:2 Ref)',
    cementPart: 1,
    sandPart: 1,
    aggregatePart: 2,
    strengthMpa: 25,
    defaultWCRatio: 0.48,
    isNominalPermittedIS456: false,
    is456Note: 'IS 456 Cl. 9.1 requires Design Mix (IS 10262) for M25+; 1:1:2 is an indicative preliminary reference only.',
    recommendedFor: 'Multi-storey columns, heavy footings, water retaining tanks',
  },
  M30: {
    grade: 'M30',
    name: 'M30 (IS 10262 Design Mix)',
    cementPart: 1,
    sandPart: 0.75,
    aggregatePart: 1.5,
    strengthMpa: 30,
    defaultWCRatio: 0.45,
    isNominalPermittedIS456: false,
    is456Note: 'Design Mix mandatory per IS 456 / IS 10262. Enter approved lab mix proportions in Design Mix mode.',
    recommendedFor: 'Commercial frames, cantilever slabs, shear walls',
  },
  M35: {
    grade: 'M35',
    name: 'M35 (IS 10262 Design Mix)',
    cementPart: 1,
    sandPart: 0.65,
    aggregatePart: 1.35,
    strengthMpa: 35,
    defaultWCRatio: 0.42,
    isNominalPermittedIS456: false,
    is456Note: 'Design Mix mandatory per IS 456 / IS 10262. Proportions depend on aggregate grading & superplasticizer.',
    recommendedFor: 'Heavy infrastructure, industrial slabs, high-rise towers',
  },
  M40: {
    grade: 'M40',
    name: 'M40 (IS 10262 Design Mix)',
    cementPart: 1,
    sandPart: 0.55,
    aggregatePart: 1.15,
    strengthMpa: 40,
    defaultWCRatio: 0.38,
    isNominalPermittedIS456: false,
    is456Note: 'Design Mix mandatory per IS 456 / IS 10262. Requires trial batching & cube testing (IS 516).',
    recommendedFor: 'Bridge piers, pre-stressed concrete, heavy marine structures',
  },
};

export interface DesignMixInputs {
  /** Cement content in kg per m³ of compacted concrete (e.g. 340-430 kg/m³ per IS 10262) */
  cementKgPerM3: number;
  /** Approved fine aggregate (sand) mass in kg per m³ of concrete */
  fineAggregateKgPerM3: number;
  /** Approved coarse aggregate mass in kg per m³ of concrete */
  coarseAggregateKgPerM3: number;
  /** Target water-cement ratio (mass of water / mass of cement) */
  waterCementRatio: number;
  /** Bulk density of fine aggregate (kg/m³), default 1600 */
  sandDensityKgM3: number;
  /** Bulk density of coarse aggregate (kg/m³), default 1500 */
  aggregateDensityKgM3: number;
  /** Chemical admixture dosage (% by weight of cement, e.g. 0.8%) */
  admixturePercentByCementWeight: number;
  /** Admixture specific gravity / density (kg/L), default 1.08 */
  admixtureDensityKgL: number;
}

export const DEFAULT_DESIGN_MIX_BY_GRADE: Record<ConcreteGradeCode, DesignMixInputs> = {
  M10: { cementKgPerM3: 220, fineAggregateKgPerM3: 740, coarseAggregateKgPerM3: 1220, waterCementRatio: 0.60, sandDensityKgM3: 1600, aggregateDensityKgM3: 1500, admixturePercentByCementWeight: 0, admixtureDensityKgL: 1.08 },
  M15: { cementKgPerM3: 280, fineAggregateKgPerM3: 710, coarseAggregateKgPerM3: 1180, waterCementRatio: 0.55, sandDensityKgM3: 1600, aggregateDensityKgM3: 1500, admixturePercentByCementWeight: 0, admixtureDensityKgL: 1.08 },
  M20: { cementKgPerM3: 340, fineAggregateKgPerM3: 685, coarseAggregateKgPerM3: 1150, waterCementRatio: 0.50, sandDensityKgM3: 1600, aggregateDensityKgM3: 1500, admixturePercentByCementWeight: 0.4, admixtureDensityKgL: 1.08 },
  M25: { cementKgPerM3: 365, fineAggregateKgPerM3: 660, coarseAggregateKgPerM3: 1140, waterCementRatio: 0.48, sandDensityKgM3: 1600, aggregateDensityKgM3: 1500, admixturePercentByCementWeight: 0.6, admixtureDensityKgL: 1.08 },
  M30: { cementKgPerM3: 390, fineAggregateKgPerM3: 650, coarseAggregateKgPerM3: 1130, waterCementRatio: 0.45, sandDensityKgM3: 1600, aggregateDensityKgM3: 1500, admixturePercentByCementWeight: 0.8, admixtureDensityKgL: 1.08 },
  M35: { cementKgPerM3: 415, fineAggregateKgPerM3: 635, coarseAggregateKgPerM3: 1120, waterCementRatio: 0.42, sandDensityKgM3: 1600, aggregateDensityKgM3: 1500, admixturePercentByCementWeight: 1.0, admixtureDensityKgL: 1.08 },
  M40: { cementKgPerM3: 435, fineAggregateKgPerM3: 615, coarseAggregateKgPerM3: 1110, waterCementRatio: 0.38, sandDensityKgM3: 1600, aggregateDensityKgM3: 1500, admixturePercentByCementWeight: 1.2, admixtureDensityKgL: 1.08 },
};

export interface ConcreteCalculationInput {
  rawWetVolumeM3: number;
  wastagePercent: number;
  grade: ConcreteGradeCode;
  mixMode: ConcreteMixMode;
  includeAdmixture: boolean;
  designMix?: DesignMixInputs;
  nominalWCRatioOverride?: number;
}

export interface ConcreteMaterialBreakdown {
  grade: ConcreteGradeCode;
  mixMode: ConcreteMixMode;
  isNominalPermittedIS456: boolean;
  modeWarning: string | null;
  rawWetVolumeM3: number;
  wastagePercent: number;
  wastageVolumeM3: number;
  wetVolumeWithWastageM3: number;
  wetVolumeCuFt: number;
  dryVolumeM3: number;
  cementKg: number;
  cementBags: number;
  cementTonnes: number;
  sandM3: number;
  sandCuFt: number;
  sandBrass: number;
  sandTonnes: number;
  aggM3: number;
  aggCuFt: number;
  aggBrass: number;
  aggTonnes: number;
  agg20mmTonnes: number;
  agg10mmTonnes: number;
  waterLiters: number;
  admixtureLiters: number;
  rmcTrucks6m3: number;
  formulaSteps: string[];
}

export function calculateConcreteMaterials(input: ConcreteCalculationInput): ConcreteMaterialBreakdown {
  assertNonNegativeValue(input.rawWetVolumeM3, 'Concrete volume');
  assertNonNegativeValue(input.wastagePercent, 'Concrete wastage');

  const gradeSpec = RCC_MIX_GRADES[input.grade] || RCC_MIX_GRADES.M20;
  const wetVol = input.rawWetVolumeM3;
  const wastageVolumeM3 = wetVol * (input.wastagePercent / 100);
  const wetVolumeWithWastageM3 = wetVol + wastageVolumeM3;
  const wetVolumeCuFt = cumToCft(wetVolumeWithWastageM3);

  let cementKg: number;
  let sandM3: number;
  let sandTonnes: number;
  let aggM3: number;
  let aggTonnes: number;
  let waterLiters: number;
  let admixtureLiters = 0;
  let dryVolumeM3 = wetVolumeWithWastageM3 * RCC_CONSTANTS.DRY_VOLUME_FACTOR_CONCRETE;
  const formulaSteps: string[] = [];

  formulaSteps.push(
    `Gross Wet Volume = ${roundTo(wetVol, 3)} × (1 + ${input.wastagePercent}/100) = ${roundTo(wetVolumeWithWastageM3, 3)} m³`
  );

  if (input.mixMode === 'design') {
    const dm = input.designMix || DEFAULT_DESIGN_MIX_BY_GRADE[input.grade];
    assertPositiveValue(dm.cementKgPerM3, 'Design mix cement content');
    assertPositiveValue(dm.sandDensityKgM3, 'Sand bulk density');
    assertPositiveValue(dm.aggregateDensityKgM3, 'Aggregate bulk density');
    assertPositiveValue(dm.waterCementRatio, 'Water-cement ratio');
    assertPositiveValue(dm.admixtureDensityKgL || 1.08, 'Admixture density');

    cementKg = wetVolumeWithWastageM3 * dm.cementKgPerM3;
    const sandKg = wetVolumeWithWastageM3 * dm.fineAggregateKgPerM3;
    const aggKg = wetVolumeWithWastageM3 * dm.coarseAggregateKgPerM3;

    sandM3 = sandKg / dm.sandDensityKgM3;
    aggM3 = aggKg / dm.aggregateDensityKgM3;
    sandTonnes = sandKg / 1000;
    aggTonnes = aggKg / 1000;
    waterLiters = cementKg * dm.waterCementRatio;

    if (input.includeAdmixture && dm.admixturePercentByCementWeight > 0) {
      const admixKg = cementKg * (dm.admixturePercentByCementWeight / 100);
      admixtureLiters = admixKg / (dm.admixtureDensityKgL || 1.08);
    }

    // Effective loose dry volume sum for reporting consistency
    dryVolumeM3 = cementKg / RCC_CONSTANTS.CEMENT_DENSITY_KG_M3 + sandM3 + aggM3;

    formulaSteps.push(
      `IS 10262 Design Mix Batching: Cement = ${roundTo(wetVolumeWithWastageM3, 3)} × ${dm.cementKgPerM3} = ${Math.round(cementKg)} kg`,
      `Fine Aggregate = (${roundTo(wetVolumeWithWastageM3, 3)} × ${dm.fineAggregateKgPerM3} kg/m³) ÷ ${dm.sandDensityKgM3} = ${roundTo(sandM3, 3)} m³`,
      `Coarse Aggregate = (${roundTo(wetVolumeWithWastageM3, 3)} × ${dm.coarseAggregateKgPerM3} kg/m³) ÷ ${dm.aggregateDensityKgM3} = ${roundTo(aggM3, 3)} m³`,
      `Mixing Water = ${Math.round(cementKg)} kg × ${dm.waterCementRatio} = ${Math.round(waterLiters)} L`
    );
  } else {
    // Nominal volumetric mix (IS 456 Table 9)
    const totalParts = gradeSpec.cementPart + gradeSpec.sandPart + gradeSpec.aggregatePart;
    const wcRatio = input.nominalWCRatioOverride ?? gradeSpec.defaultWCRatio;
    const cementVolM3 = (gradeSpec.cementPart / totalParts) * dryVolumeM3;

    cementKg = cementVolM3 * RCC_CONSTANTS.CEMENT_DENSITY_KG_M3;
    sandM3 = (gradeSpec.sandPart / totalParts) * dryVolumeM3;
    aggM3 = (gradeSpec.aggregatePart / totalParts) * dryVolumeM3;
    sandTonnes = (sandM3 * RCC_CONSTANTS.SAND_DENSITY_KG_M3) / 1000;
    aggTonnes = (aggM3 * RCC_CONSTANTS.AGGREGATE_DENSITY_KG_M3) / 1000;
    waterLiters = cementKg * wcRatio;

    const bagsExact = cementKg / RCC_CONSTANTS.CEMENT_BAG_WEIGHT_KG;
    if (input.includeAdmixture) {
      admixtureLiters = (Math.ceil(bagsExact) * 200) / 1000; // 200 ml per 50kg bag standard integral admixture
    }

    formulaSteps.push(
      `Dry Volume (IS 456) = ${roundTo(wetVolumeWithWastageM3, 3)} × 1.54 = ${roundTo(dryVolumeM3, 3)} m³`,
      `Nominal Ratio ${gradeSpec.cementPart}:${gradeSpec.sandPart}:${gradeSpec.aggregatePart} (Sum = ${totalParts})`,
      `Cement = (${gradeSpec.cementPart}/${totalParts}) × ${roundTo(dryVolumeM3, 3)} × 1440 = ${Math.round(cementKg)} kg`,
      `Sand = (${gradeSpec.sandPart}/${totalParts}) × ${roundTo(dryVolumeM3, 3)} = ${roundTo(sandM3, 3)} m³`,
      `Coarse Aggregate = (${gradeSpec.aggregatePart}/${totalParts}) × ${roundTo(dryVolumeM3, 3)} = ${roundTo(aggM3, 3)} m³`
    );
  }

  const cementBags = cementKg > 0 ? Math.ceil(cementKg / RCC_CONSTANTS.CEMENT_BAG_WEIGHT_KG) : 0;
  const cementTonnes = roundTo(cementKg / 1000, 3);

  const sandCuFt = cumToCft(sandM3);
  const sandBrass = roundTo(cftToBrass(sandCuFt), 2);

  const aggCuFt = cumToCft(aggM3);
  const aggBrass = roundTo(cftToBrass(aggCuFt), 2);

  const agg20mmTonnes = roundTo(aggTonnes * RCC_CONSTANTS.AGGREGATE_20MM_SPLIT, 2);
  const agg10mmTonnes = roundTo(aggTonnes * RCC_CONSTANTS.AGGREGATE_10MM_SPLIT, 2);

  const modeWarning =
    input.mixMode === 'nominal' && !gradeSpec.isNominalPermittedIS456
      ? gradeSpec.is456Note
      : null;

  return {
    grade: input.grade,
    mixMode: input.mixMode,
    isNominalPermittedIS456: gradeSpec.isNominalPermittedIS456,
    modeWarning,
    rawWetVolumeM3: roundTo(wetVol, 3),
    wastagePercent: input.wastagePercent,
    wastageVolumeM3: roundTo(wastageVolumeM3, 3),
    wetVolumeWithWastageM3: roundTo(wetVolumeWithWastageM3, 3),
    wetVolumeCuFt: roundTo(wetVolumeCuFt, 1),
    dryVolumeM3: roundTo(dryVolumeM3, 3),
    cementKg: Math.round(cementKg),
    cementBags,
    cementTonnes,
    sandM3: roundTo(sandM3, 3),
    sandCuFt: Math.round(sandCuFt),
    sandBrass,
    sandTonnes: roundTo(sandTonnes, 2),
    aggM3: roundTo(aggM3, 3),
    aggCuFt: Math.round(aggCuFt),
    aggBrass,
    aggTonnes: roundTo(aggTonnes, 2),
    agg20mmTonnes,
    agg10mmTonnes,
    waterLiters: Math.round(waterLiters),
    admixtureLiters: roundTo(admixtureLiters, 2),
    rmcTrucks6m3: wetVolumeWithWastageM3 > 0 ? Math.ceil(wetVolumeWithWastageM3 / 6) : 0,
    formulaSteps,
  };
}
