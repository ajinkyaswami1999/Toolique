import { describe, it, expect } from 'vitest';
import { BOQ_CATEGORIES, BOQ_CATALOG } from '../data/boqCatalog';
import {
  PRESET_CATEGORIES,
  PROJECT_PRESETS,
  createParametersFromPreset,
} from '../data/boqPresets';
import {
  DEFAULT_GLOBAL_RATE_CONFIG,
  REGIONAL_RATE_PROFILES,
} from '../data/boqRegionalRates';
import { DEFAULT_CIVIL_RATES } from '../data/civilRatesData';
import {
  addCompatibleQuantities,
  areUnitsCompatible,
  computeBaselineStructuralTakeoff,
  computeExpandedMaterialTakeoff,
  computeLineItemMetrics,
  computeProjectCostDashboard,
  convertUnitValue,
  generateInitialBOQItems,
} from './boqCalculationEngine';

describe('Toolique BOQ Calculation Engine & Presets Library', () => {
  it('includes all 7 preset categories and full categorized presets with distinct structural assumptions', () => {
    expect(PRESET_CATEGORIES.length).toBe(7);
    expect(PROJECT_PRESETS.length).toBeGreaterThanOrEqual(89);

    const bhk2 = PROJECT_PRESETS.find((p) => p.id === '2bhk')!;
    const peb = PROJECT_PRESETS.find((p) => p.id === 'peb-structure')!;
    const hospital = PROJECT_PRESETS.find((p) => p.id === 'multi-spec-hospital')!;
    const boundary = PROJECT_PRESETS.find((p) => p.id === 'boundary-wall')!;

    expect(bhk2).toBeDefined();
    expect(peb.structuralSystem).toBe('peb_steel_frame');
    expect(hospital.foundationType).toBe('pile_foundation');
    expect(boundary.defaultCategories).not.toContain('17'); // Boundary wall does not include Lifts

    const pBhk = createParametersFromPreset(bhk2);
    const pHospital = createParametersFromPreset(hospital);
    expect(pBhk.steelKgPerSqFt).not.toBe(pHospital.steelKgPerSqFt);
    expect(pBhk.concreteGrade).not.toBe(pHospital.concreteGrade);
  });

  it('defines all 20 BOQ categories and 11 regional profiles', () => {
    expect(BOQ_CATEGORIES.length).toBe(20);
    expect(REGIONAL_RATE_PROFILES.length).toBe(11);
    const catIds = new Set(BOQ_CATALOG.map((i) => i.categoryId));
    expect(catIds.size).toBe(20);
  });

  it('preserves baseline structural thumb-rule calculations for 2 BHK (1200 sqft, 1 floor, standard)', () => {
    const bhk2 = PROJECT_PRESETS.find((p) => p.id === '2bhk')!;
    const params = createParametersFromPreset(bhk2);
    const res = computeBaselineStructuralTakeoff(
      params.builtUpAreaSqFt,
      params,
      DEFAULT_CIVIL_RATES
    );

    expect(res.cementBags).toBe(480); // 1200 * 0.40
    expect(res.steelKg).toBe(4800); // 1200 * 4.0
    expect(res.sandCuft).toBe(2160); // 1200 * 1.8
    expect(res.aggregateCuft).toBe(1620); // 1200 * 1.35
    expect(res.bricksCount).toBe(13440); // 1200 * 11.2
    expect(res.totalEstimatedCost).toBe(
      480 * DEFAULT_CIVIL_RATES.cement +
        4800 * DEFAULT_CIVIL_RATES.steel +
        2160 * DEFAULT_CIVIL_RATES.sand +
        1620 * DEFAULT_CIVIL_RATES.aggregate +
        13440 * DEFAULT_CIVIL_RATES.bricks
    );
  });

  it('enforces unit compatibility and prevents adding incompatible units', () => {
    expect(areUnitsCompatible('Cum', 'Cft')).toBe(true);
    expect(areUnitsCompatible('Sqm', 'Sqft')).toBe(true);
    expect(areUnitsCompatible('Kg', 'MT')).toBe(true);
    expect(areUnitsCompatible('Cum', 'Sqm')).toBe(false);
    expect(areUnitsCompatible('Kg', 'Nos.')).toBe(false);

    const volSum = addCompatibleQuantities(1, 'Cum', 35.3147, 'Cft', 'Cum');
    expect(volSum).toBeCloseTo(2, 3);

    const massKg = convertUnitValue(1.5, 'MT', 'Kg');
    expect(massKg).toBe(1500);

    expect(() => addCompatibleQuantities(5, 'Cum', 10, 'Sqm')).toThrow(/Incompatible units/);
  });

  it('computes line item formulas accurately: RCC slab, area deduction, brickwork, and rebar D^2/162.28', () => {
    const rateCfg = { ...DEFAULT_GLOBAL_RATE_CONFIG, transportPerUnitPct: 0 };

    // 1. RCC Slab: L * W * T * N = 10 * 8 * 0.15 * 2 = 24 Cum
    const slab = computeLineItemMetrics(
      {
        id: 't_slab',
        code: '03.03',
        categoryId: '03',
        name: 'Slabs',
        description: 'Slabs',
        specification: 'M20',
        unit: 'Cum',
        formulaMode: 'volume',
        length: 10,
        width: 8,
        height: 0.15,
        count: 2,
        deduction: 0,
        barDiameterMm: 12,
        included: true,
        materialRate: 5000,
        labourRate: 1000,
        equipmentRate: 200,
        transportRate: 100,
        wastagePercent: 5,
        is1200Ref: 'IS 1200 Pt-2',
        requiresEngineeringVerification: true,
        materialBinding: 'concrete_m20',
      },
      rateCfg
    );
    expect(slab.calculatedQuantity).toBe(24);
    expect(slab.procurementQuantity).toBe(25.2); // 24 * 1.05 (wastage applied ONCE to material)
    expect(slab.materialAmount).toBe(25.2 * 5000);
    expect(slab.labourAmount).toBe(24 * 1000);
    expect(slab.equipmentAmount).toBe(24 * 200);
    expect(slab.transportAmount).toBe(24 * 100);
    expect(slab.totalAmount).toBe(25.2 * 5000 + 24 * 1300);

    // 2. Painting with opening deductions: (20 * 3 * 1) - 10 = 50 Sqm
    const paint = computeLineItemMetrics(
      {
        id: 't_paint',
        code: '09.04',
        categoryId: '09',
        name: 'Interior Emulsion',
        description: 'Paint',
        specification: '2 coats',
        unit: 'Sqm',
        formulaMode: 'area_deduction',
        length: 20,
        width: 0,
        height: 3,
        count: 1,
        deduction: 10,
        barDiameterMm: 12,
        included: true,
        materialRate: 60,
        labourRate: 50,
        equipmentRate: 5,
        transportRate: 5,
        wastagePercent: 0,
        is1200Ref: 'IS 1200 Pt-13',
        requiresEngineeringVerification: false,
        materialBinding: 'paint',
      },
      rateCfg
    );
    expect(paint.calculatedQuantity).toBe(50);

    // 3. Steel Rebar: (16^2 / 162.28) * 12m * 10 bars ≈ 189.30 Kg
    const steel = computeLineItemMetrics(
      {
        id: 't_steel',
        code: '03.09',
        categoryId: '03',
        name: 'Reinforcement Steel',
        description: 'TMT',
        specification: 'Fe500D',
        unit: 'Kg',
        formulaMode: 'steel_bar',
        length: 12,
        width: 0,
        height: 0,
        count: 10,
        deduction: 0,
        barDiameterMm: 16,
        included: true,
        materialRate: 68,
        labourRate: 10,
        equipmentRate: 2,
        transportRate: 2,
        wastagePercent: 4,
        is1200Ref: 'IS 1200 Pt-8',
        requiresEngineeringVerification: true,
        materialBinding: 'steel_rebar',
      },
      rateCfg
    );
    expect(steel.calculatedQuantity).toBeCloseTo(189.3, 1);
    expect(steel.formulaExpression).toContain('16² / 162.28');
  });

  it('reconciles Project Cost Dashboard exactly with category totals and avoids double counting', () => {
    const bhk2 = PROJECT_PRESETS.find((p) => p.id === '2bhk')!;
    const params = createParametersFromPreset(bhk2);
    const items = generateInitialBOQItems(
      params,
      DEFAULT_GLOBAL_RATE_CONFIG,
      bhk2.defaultCategories,
      DEFAULT_CIVIL_RATES
    );

    const dashboard = computeProjectCostDashboard(
      items,
      bhk2.defaultCategories,
      DEFAULT_GLOBAL_RATE_CONFIG,
      params.builtUpAreaSqFt
    );

    expect(dashboard.reconciliationDiff).toBe(0);
    const catDirectSum = dashboard.byCategory.reduce((a, b) => a + b.directCost, 0);
    expect(catDirectSum).toBeCloseTo(dashboard.directConstructionCost, 1);

    const takeoff = computeExpandedMaterialTakeoff(
      items,
      bhk2.defaultCategories,
      DEFAULT_CIVIL_RATES
    );
    // Steel should come strictly from rebar item, not double-counted inside concrete items
    const steelItem = items.find((i) => i.code === '03.09')!;
    expect(takeoff.totals.steelKg).toBe(Math.round(steelItem.procurementQuantity));

    // Excluded categories (e.g. HVAC '15' & Lifts '17' for 2BHK) must contribute 0
    const cat17 = dashboard.byCategory.find((c) => c.categoryId === '17')!;
    expect(cat17.directCost).toBe(0);
  });
});
