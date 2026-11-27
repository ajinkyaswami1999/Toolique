// Structural Member Catalog, IS 456 Steel Ratio Benchmarks & Steel Procurement Calculator
// Note: Default steel ratios are preliminary estimation thumb-rules, NOT structural design outputs.

import { RCC_CONSTANTS, assertNonNegativeValue, roundTo } from './unitConverter';

export type RCCElementType =
  | 'slab'
  | 'circular_slab'
  | 'cantilever_slab'
  | 'beam'
  | 'cantilever_beam'
  | 'combined_beam'
  | 'column_rect'
  | 'column_round'
  | 'footing'
  | 'combined_footing'
  | 'strip_footing'
  | 'raft_foundation'
  | 'pile_cap'
  | 'stepped_footing'
  | 'retaining_wall'
  | 'rcc_wall'
  | 'stairs'
  | 'lintel_chajja'
  | 'water_tank'
  | 'compound_wall'
  | 'custom_member'
  | 'direct_volume';

export type RCCBOQCategory =
  | 'Foundation'
  | 'Columns'
  | 'Beams'
  | 'Slabs'
  | 'Staircases'
  | 'Walls'
  | 'Other RCC Members';

export type SteelGradeCode = 'Fe 415' | 'Fe 500' | 'Fe 500D' | 'Fe 550D';

export interface MemberCatalogMeta {
  id: RCCElementType;
  name: string;
  shortDesc: string;
  boqCategory: RCCBOQCategory;
  groupTab: 'foundation' | 'columns' | 'beams' | 'slabs' | 'walls_stairs' | 'special';
  minSteelPct: number;
  maxSteelPct: number;
  stdSteelPct: number;
  clearCoverMm: number;
  defaultShutteringFactor: number; // fallback m2 per m3
  is456Note: string;
}

export const RCC_MEMBER_CATALOG: Record<RCCElementType, MemberCatalogMeta> = {
  slab: {
    id: 'slab',
    name: 'Roof / Floor Slab',
    shortDesc: '1.0% Steel • 20mm Cover',
    boqCategory: 'Slabs',
    groupTab: 'slabs',
    minSteelPct: 0.7,
    maxSteelPct: 1.2,
    stdSteelPct: 1.0,
    clearCoverMm: 20,
    defaultShutteringFactor: 11.5,
    is456Note: 'IS 456 Cl. 26.5.2.1 min reinforcement: 0.12% (HYSD) of gross area; typical residential slab ~0.7–1.2%.',
  },
  circular_slab: {
    id: 'circular_slab',
    name: 'Circular Slab',
    shortDesc: '1.1% Steel • Radial/Ring',
    boqCategory: 'Slabs',
    groupTab: 'slabs',
    minSteelPct: 0.8,
    maxSteelPct: 1.4,
    stdSteelPct: 1.1,
    clearCoverMm: 20,
    defaultShutteringFactor: 10.5,
    is456Note: 'Circular domes/tank covers require radial and circumferential mesh per structural design.',
  },
  cantilever_slab: {
    id: 'cantilever_slab',
    name: 'Cantilever Slab',
    shortDesc: '1.3% Steel • Top Tension',
    boqCategory: 'Slabs',
    groupTab: 'slabs',
    minSteelPct: 0.9,
    maxSteelPct: 1.8,
    stdSteelPct: 1.3,
    clearCoverMm: 25,
    defaultShutteringFactor: 12.0,
    is456Note: 'Main tension bars placed on TOP face with proper anchorage length into adjacent slab/beam.',
  },
  beam: {
    id: 'beam',
    name: 'RCC Beam',
    shortDesc: '1.8% Steel • Stirrups',
    boqCategory: 'Beams',
    groupTab: 'beams',
    minSteelPct: 1.0,
    maxSteelPct: 2.5,
    stdSteelPct: 1.8,
    clearCoverMm: 25,
    defaultShutteringFactor: 12.0,
    is456Note: 'IS 456 Cl. 26.5.1.1 tension steel min 0.85/fy and max 4% of gross area.',
  },
  cantilever_beam: {
    id: 'cantilever_beam',
    name: 'Cantilever Beam',
    shortDesc: '2.0% Steel • Top Main',
    boqCategory: 'Beams',
    groupTab: 'beams',
    minSteelPct: 1.2,
    maxSteelPct: 2.8,
    stdSteelPct: 2.0,
    clearCoverMm: 25,
    defaultShutteringFactor: 12.5,
    is456Note: 'Top tension reinforcement must extend into back-span by development length Ld.',
  },
  combined_beam: {
    id: 'combined_beam',
    name: 'Combined / Tie Beam',
    shortDesc: '1.6% Steel • Plinth/Grade',
    boqCategory: 'Beams',
    groupTab: 'beams',
    minSteelPct: 1.0,
    maxSteelPct: 2.2,
    stdSteelPct: 1.6,
    clearCoverMm: 30,
    defaultShutteringFactor: 10.0,
    is456Note: 'Plinth/tie beams connect isolated footings and distribute differential settlement.',
  },
  lintel_chajja: {
    id: 'lintel_chajja',
    name: 'Lintel & Chajja',
    shortDesc: '1.4% Steel • Sunshade',
    boqCategory: 'Beams',
    groupTab: 'beams',
    minSteelPct: 1.0,
    maxSteelPct: 2.0,
    stdSteelPct: 1.4,
    clearCoverMm: 20,
    defaultShutteringFactor: 15.0,
    is456Note: 'Chajja cantilever bars anchored into lintel top face; minimum 150mm bearing on masonry.',
  },
  column_rect: {
    id: 'column_rect',
    name: 'Rect Column',
    shortDesc: '2.5% Steel • 40mm Cover',
    boqCategory: 'Columns',
    groupTab: 'columns',
    minSteelPct: 0.8,
    maxSteelPct: 4.0,
    stdSteelPct: 2.5,
    clearCoverMm: 40,
    defaultShutteringFactor: 13.5,
    is456Note: 'IS 456 Cl. 26.5.3.1: Min 0.8% longitudinal steel, min 4 bars (12mm min dia) for rectangular columns.',
  },
  column_round: {
    id: 'column_round',
    name: 'Round Column',
    shortDesc: '2.5% Steel • Helical Ties',
    boqCategory: 'Columns',
    groupTab: 'columns',
    minSteelPct: 0.8,
    maxSteelPct: 4.0,
    stdSteelPct: 2.5,
    clearCoverMm: 40,
    defaultShutteringFactor: 14.0,
    is456Note: 'IS 456 Cl. 26.5.3.1: Min 6 longitudinal bars (12mm min dia) for circular columns with circular/helical ties.',
  },
  footing: {
    id: 'footing',
    name: 'Isolated Footing',
    shortDesc: '0.8% Steel • 50mm Cover',
    boqCategory: 'Foundation',
    groupTab: 'foundation',
    minSteelPct: 0.5,
    maxSteelPct: 1.0,
    stdSteelPct: 0.8,
    clearCoverMm: 50,
    defaultShutteringFactor: 4.5,
    is456Note: 'IS 456 Cl. 26.4.2.2: Minimum 50mm clear cover for footings; 75mm if laid directly on earth without PCC.',
  },
  combined_footing: {
    id: 'combined_footing',
    name: 'Combined Footing',
    shortDesc: '1.0% Steel • Top+Bottom',
    boqCategory: 'Foundation',
    groupTab: 'foundation',
    minSteelPct: 0.7,
    maxSteelPct: 1.4,
    stdSteelPct: 1.0,
    clearCoverMm: 50,
    defaultShutteringFactor: 4.2,
    is456Note: 'Supports two or more columns; requires both bottom and hogging top reinforcement mesh.',
  },
  strip_footing: {
    id: 'strip_footing',
    name: 'Strip Footing',
    shortDesc: '0.7% Steel • Wall Base',
    boqCategory: 'Foundation',
    groupTab: 'foundation',
    minSteelPct: 0.5,
    maxSteelPct: 1.0,
    stdSteelPct: 0.7,
    clearCoverMm: 50,
    defaultShutteringFactor: 4.0,
    is456Note: 'Continuous footing under load-bearing or RCC shear walls.',
  },
  raft_foundation: {
    id: 'raft_foundation',
    name: 'Raft Foundation',
    shortDesc: '1.1% Steel • Double Mesh',
    boqCategory: 'Foundation',
    groupTab: 'foundation',
    minSteelPct: 0.8,
    maxSteelPct: 1.6,
    stdSteelPct: 1.1,
    clearCoverMm: 50,
    defaultShutteringFactor: 2.5,
    is456Note: 'Mat foundation with top & bottom rebar meshes; design governed by geotechnical SBC & subgrade modulus.',
  },
  pile_cap: {
    id: 'pile_cap',
    name: 'Pile Cap',
    shortDesc: '1.1% Steel • Heavy Shear',
    boqCategory: 'Foundation',
    groupTab: 'foundation',
    minSteelPct: 0.8,
    maxSteelPct: 1.5,
    stdSteelPct: 1.1,
    clearCoverMm: 60,
    defaultShutteringFactor: 3.8,
    is456Note: 'IS 2911: Minimum 60mm cover at pile cap sides/soffit; piles embed 50-75mm into cap.',
  },
  stepped_footing: {
    id: 'stepped_footing',
    name: 'Stepped Footing',
    shortDesc: '0.8% Steel • Tiered Pad',
    boqCategory: 'Foundation',
    groupTab: 'foundation',
    minSteelPct: 0.5,
    maxSteelPct: 1.1,
    stdSteelPct: 0.8,
    clearCoverMm: 50,
    defaultShutteringFactor: 5.2,
    is456Note: 'Two-step pedestal footing; verify punching shear at step transition.',
  },
  retaining_wall: {
    id: 'retaining_wall',
    name: 'Retaining Wall',
    shortDesc: '1.2% Steel • Earth Face',
    boqCategory: 'Walls',
    groupTab: 'walls_stairs',
    minSteelPct: 0.8,
    maxSteelPct: 1.8,
    stdSteelPct: 1.2,
    clearCoverMm: 30,
    defaultShutteringFactor: 10.0,
    is456Note: 'Earth-retaining face requires main vertical tension steel on backfill side + weep holes.',
  },
  rcc_wall: {
    id: 'rcc_wall',
    name: 'RCC Wall / Shear Wall',
    shortDesc: '1.4% Steel • 2 Curtains',
    boqCategory: 'Walls',
    groupTab: 'walls_stairs',
    minSteelPct: 0.8,
    maxSteelPct: 2.2,
    stdSteelPct: 1.4,
    clearCoverMm: 30,
    defaultShutteringFactor: 10.0,
    is456Note: 'IS 13920 ductile boundary elements required in seismic zones III, IV & V.',
  },
  stairs: {
    id: 'stairs',
    name: 'RCC Staircase',
    shortDesc: '1.2% Steel • Waist + Steps',
    boqCategory: 'Staircases',
    groupTab: 'walls_stairs',
    minSteelPct: 0.9,
    maxSteelPct: 1.5,
    stdSteelPct: 1.2,
    clearCoverMm: 20,
    defaultShutteringFactor: 14.5,
    is456Note: 'Main bars along inclined waist slab with crank/cross bars at landing junction.',
  },
  compound_wall: {
    id: 'compound_wall',
    name: 'Compound Wall (RCC)',
    shortDesc: '0.8% Steel • Perimeter',
    boqCategory: 'Walls',
    groupTab: 'walls_stairs',
    minSteelPct: 0.5,
    maxSteelPct: 1.2,
    stdSteelPct: 0.8,
    clearCoverMm: 25,
    defaultShutteringFactor: 10.0,
    is456Note: 'Precast or cast-in-situ RCC boundary wall panels and grade beam.',
  },
  water_tank: {
    id: 'water_tank',
    name: 'RCC Water Tank',
    shortDesc: '1.3% Steel • IS 3370',
    boqCategory: 'Other RCC Members',
    groupTab: 'special',
    minSteelPct: 1.0,
    maxSteelPct: 1.8,
    stdSteelPct: 1.3,
    clearCoverMm: 35,
    defaultShutteringFactor: 12.0,
    is456Note: 'IS 3370 liquid-retaining structures require crack-width control, M30+ concrete & PVC waterbars.',
  },
  custom_member: {
    id: 'custom_member',
    name: 'Custom RCC Member',
    shortDesc: 'User Ratio • Custom Spec',
    boqCategory: 'Other RCC Members',
    groupTab: 'special',
    minSteelPct: 0.5,
    maxSteelPct: 4.0,
    stdSteelPct: 1.2,
    clearCoverMm: 25,
    defaultShutteringFactor: 10.0,
    is456Note: 'Verify custom member dimensions and reinforcement ratio against structural drawings.',
  },
  direct_volume: {
    id: 'direct_volume',
    name: 'Direct Volume (m³)',
    shortDesc: 'Custom Mix & Ratio',
    boqCategory: 'Other RCC Members',
    groupTab: 'special',
    minSteelPct: 0.5,
    maxSteelPct: 4.0,
    stdSteelPct: 1.2,
    clearCoverMm: 25,
    defaultShutteringFactor: 10.0,
    is456Note: 'Direct concrete volume entry for rapid consolidated material estimation.',
  },
};

export interface DiameterBreakdownKg {
  dia6mmKg: number;
  dia8mmKg: number;
  dia10mmKg: number;
  dia12mmKg: number;
  dia16mmKg: number;
  dia20mmKg: number;
  dia25mmKg: number;
  dia32mmKg: number;
}

export interface SteelCalculationResult {
  steelPercent: number;
  rawSteelWeightKg: number;
  steelWastagePercent: number;
  procurementSteelWeightKg: number;
  steelTonnes: number;
  steelQuintals: number;
  bindingWireKg: number;
  coverBlocksCount: number;
  diameterBreakdown: DiameterBreakdownKg;
}

const ELEMENT_DIA_WEIGHTS: Record<RCCElementType, Partial<Record<keyof DiameterBreakdownKg, number>>> = {
  slab: { dia8mmKg: 0.4, dia10mmKg: 0.5, dia12mmKg: 0.1 },
  circular_slab: { dia8mmKg: 0.35, dia10mmKg: 0.5, dia12mmKg: 0.15 },
  cantilever_slab: { dia8mmKg: 0.3, dia10mmKg: 0.4, dia12mmKg: 0.3 },
  beam: { dia8mmKg: 0.25, dia12mmKg: 0.2, dia16mmKg: 0.4, dia20mmKg: 0.15 },
  cantilever_beam: { dia8mmKg: 0.2, dia12mmKg: 0.2, dia16mmKg: 0.35, dia20mmKg: 0.25 },
  combined_beam: { dia8mmKg: 0.25, dia12mmKg: 0.25, dia16mmKg: 0.35, dia20mmKg: 0.15 },
  lintel_chajja: { dia8mmKg: 0.45, dia10mmKg: 0.35, dia12mmKg: 0.2 },
  column_rect: { dia8mmKg: 0.2, dia12mmKg: 0.15, dia16mmKg: 0.4, dia20mmKg: 0.25 },
  column_round: { dia8mmKg: 0.2, dia12mmKg: 0.15, dia16mmKg: 0.35, dia20mmKg: 0.3 },
  footing: { dia10mmKg: 0.25, dia12mmKg: 0.6, dia16mmKg: 0.15 },
  combined_footing: { dia10mmKg: 0.2, dia12mmKg: 0.45, dia16mmKg: 0.35 },
  strip_footing: { dia10mmKg: 0.4, dia12mmKg: 0.5, dia16mmKg: 0.1 },
  raft_foundation: { dia12mmKg: 0.4, dia16mmKg: 0.4, dia20mmKg: 0.2 },
  pile_cap: { dia12mmKg: 0.25, dia16mmKg: 0.45, dia20mmKg: 0.2, dia25mmKg: 0.1 },
  stepped_footing: { dia10mmKg: 0.3, dia12mmKg: 0.5, dia16mmKg: 0.2 },
  retaining_wall: { dia10mmKg: 0.25, dia12mmKg: 0.45, dia16mmKg: 0.3 },
  rcc_wall: { dia10mmKg: 0.3, dia12mmKg: 0.45, dia16mmKg: 0.25 },
  stairs: { dia8mmKg: 0.3, dia10mmKg: 0.4, dia12mmKg: 0.3 },
  water_tank: { dia8mmKg: 0.25, dia10mmKg: 0.45, dia12mmKg: 0.3 },
  compound_wall: { dia8mmKg: 0.45, dia10mmKg: 0.4, dia12mmKg: 0.15 },
  custom_member: { dia8mmKg: 0.25, dia10mmKg: 0.35, dia12mmKg: 0.4 },
  direct_volume: { dia8mmKg: 0.25, dia10mmKg: 0.3, dia12mmKg: 0.3, dia16mmKg: 0.15 },
};

export function calculateSteelFromRatio(
  rawWetConcreteM3: number,
  steelPercent: number,
  elementType: RCCElementType,
  steelWastagePercent = 0,
  bindingWireKgPerMT = 9
): SteelCalculationResult {
  assertNonNegativeValue(rawWetConcreteM3, 'Concrete volume');
  assertNonNegativeValue(steelPercent, 'Steel percentage');
  assertNonNegativeValue(steelWastagePercent, 'Steel wastage');

  // Note: Steel ratio applies to net geometric RCC volume (never compounded with concrete wastage)
  const steelVolM3 = rawWetConcreteM3 * (steelPercent / 100);
  const rawSteelWeightKg = Math.round(steelVolM3 * RCC_CONSTANTS.STEEL_DENSITY_KG_M3);
  const procurementSteelWeightKg = Math.round(rawSteelWeightKg * (1 + steelWastagePercent / 100));
  const steelTonnes = roundTo(procurementSteelWeightKg / 1000, 3);
  const steelQuintals = roundTo(procurementSteelWeightKg / 100, 2);

  const bindingWireKg = rawSteelWeightKg > 0
    ? Math.max(1, Math.round((procurementSteelWeightKg / 1000) * bindingWireKgPerMT))
    : 0;
  const coverBlocksCount = rawWetConcreteM3 > 0 ? Math.ceil(rawWetConcreteM3 * 18) : 0;

  const shares = ELEMENT_DIA_WEIGHTS[elementType] || ELEMENT_DIA_WEIGHTS.direct_volume;
  const diameterBreakdown: DiameterBreakdownKg = {
    dia6mmKg: Math.round(procurementSteelWeightKg * (shares.dia6mmKg || 0)),
    dia8mmKg: Math.round(procurementSteelWeightKg * (shares.dia8mmKg || 0)),
    dia10mmKg: Math.round(procurementSteelWeightKg * (shares.dia10mmKg || 0)),
    dia12mmKg: Math.round(procurementSteelWeightKg * (shares.dia12mmKg || 0)),
    dia16mmKg: Math.round(procurementSteelWeightKg * (shares.dia16mmKg || 0)),
    dia20mmKg: Math.round(procurementSteelWeightKg * (shares.dia20mmKg || 0)),
    dia25mmKg: Math.round(procurementSteelWeightKg * (shares.dia25mmKg || 0)),
    dia32mmKg: Math.round(procurementSteelWeightKg * (shares.dia32mmKg || 0)),
  };

  return {
    steelPercent,
    rawSteelWeightKg,
    steelWastagePercent,
    procurementSteelWeightKg,
    steelTonnes,
    steelQuintals,
    bindingWireKg,
    coverBlocksCount,
    diameterBreakdown,
  };
}
