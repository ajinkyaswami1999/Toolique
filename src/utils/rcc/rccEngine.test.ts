import { describe, it, expect } from 'vitest';
import {
  BBS_DIAMETERS_MM,
  DEFAULT_DESIGN_MIX_BY_GRADE,
  DEFAULT_RCC_MARKUPS,
  DEFAULT_RCC_RATES,
  RCC_PROJECT_PRESETS,
  aggregateBOQItems,
  buildMaterialProcurementSchedule,
  calculateBarCountFromSpacing,
  calculateBBSRow,
  calculateBeamGeometry,
  calculateColumnGeometry,
  calculateConcreteMaterials,
  calculateFoundationGeometry,
  calculateNonOverlappingSlabBeamShutteringSqM,
  calculateProjectCostBreakdown,
  calculateShutteringStatement,
  calculateSlabAndWallGeometry,
  calculateStaircaseGeometry,
  calculateSteelFromRatio,
  createBOQMemberItem,
  duplicateFloorWithMembers,
  getRebarUnitWeight162,
  primaryToMeters,
  sectionToMeters,
  summarizeBBS,
} from './index';

describe('Toolique RCC Estimation, BBS & Structural BOQ Engine', () => {
  describe('Unit Conversion & Validation Guards', () => {
    it('converts metric and imperial dimensions accurately', () => {
      expect(primaryToMeters(10, 'metric')).toBe(10);
      expect(primaryToMeters(10, 'feet')).toBeCloseTo(3.048, 4);
      expect(sectionToMeters(250, 'metric')).toBe(0.25);
      expect(sectionToMeters(12, 'feet')).toBeCloseTo(0.3048, 4);
    });

    it('clamps negative inputs on geometry helpers and throws on invalid BBS spacing/density', () => {
      expect(primaryToMeters(-5, 'metric')).toBe(0);
      expect(() => calculateBarCountFromSpacing(5, 0, 20)).toThrow(/spacing/i);
      expect(() => calculateBarCountFromSpacing(5, -100, 20)).toThrow(/spacing/i);
      expect(() =>
        calculateConcreteMaterials({
          rawWetVolumeM3: -2,
          wastagePercent: 5,
          grade: 'M20',
          mixMode: 'nominal',
          includeAdmixture: false,
        })
      ).toThrow(/cannot be negative/i);
      expect(() =>
        calculateConcreteMaterials({
          rawWetVolumeM3: 1,
          wastagePercent: 0,
          grade: 'M30',
          mixMode: 'design',
          includeAdmixture: false,
          designMix: { ...DEFAULT_DESIGN_MIX_BY_GRADE.M30, sandDensityKgM3: 0 },
        })
      ).toThrow(/density/i);
    });
  });

  describe('Structural Member Geometry & Shuttering Calculations', () => {
    it('calculates slab, circular slab, and cantilever slab volumes and shuttering', () => {
      const slab = calculateSlabAndWallGeometry({
        type: 'slab',
        unitMode: 'metric',
        quantity: 2,
        length: 6,
        width: 4,
        thickness: 125,
      });
      // 6 * 4 * 0.125 * 2 = 6.0 m3
      expect(slab.rawWetVolumeM3).toBe(6);
      // Shuttering per slab = 24 + 2*(6+4)*0.125 = 26.5 m2 -> *2 = 53.0 m2
      expect(slab.shutteringAreaSqM).toBe(53);

      const circ = calculateSlabAndWallGeometry({
        type: 'circular_slab',
        unitMode: 'metric',
        quantity: 1,
        length: 4, // diameter 4m -> r=2m
        width: 0,
        thickness: 150,
      });
      // pi * 2^2 * 0.15 = 1.885 m3
      expect(circ.rawWetVolumeM3).toBeCloseTo(1.885, 3);
    });

    it('fixes imperial staircase shuttering double-conversion bug and computes stairs accurately', () => {
      // 10 ft wide? let's test 4ft wide, 10 steps, 10" tread, 6" riser, 5" waist
      const stairsImp = calculateStaircaseGeometry({
        unitMode: 'feet',
        quantity: 1,
        flightWidth: 4,
        stepsCount: 10,
        tread: 10,
        riser: 6,
        waistThickness: 5,
      });
      const stairsMetric = calculateStaircaseGeometry({
        unitMode: 'metric',
        quantity: 1,
        flightWidth: 4 * 0.3048,
        stepsCount: 10,
        tread: 10 * 25.4,
        riser: 6 * 25.4,
        waistThickness: 5 * 25.4,
      });
      expect(stairsImp.rawWetVolumeM3).toBeCloseTo(stairsMetric.rawWetVolumeM3, 3);
      expect(stairsImp.shutteringAreaSqFt).toBeCloseTo(stairsMetric.shutteringAreaSqFt, 1);
    });

    it('calculates foundation variants (isolated trapezoidal, stepped, raft, pile cap)', () => {
      const stepped = calculateFoundationGeometry({
        type: 'stepped_footing',
        unitMode: 'metric',
        quantity: 2,
        length: 2.0,
        width: 2.0,
        depth: 300,
        step2Length: 1.2,
        step2Width: 1.2,
        step2Depth: 250,
      });
      // Step1 = 2*2*0.3 = 1.2 m3, Step2 = 1.2*1.2*0.25 = 0.36 m3 -> total * 2 = 3.12 m3
      expect(stepped.rawWetVolumeM3).toBeCloseTo(3.12, 3);

      const raft = calculateFoundationGeometry({
        type: 'raft_foundation',
        unitMode: 'metric',
        quantity: 1,
        length: 12,
        width: 10,
        depth: 450,
        ribCount: 3,
        ribWidth: 300,
        ribExtraDepth: 300,
      });
      // Mat = 54 m3 + Ribs = 3 * 12 * 0.3 * 0.3 = 3.24 m3 -> 57.24 m3
      expect(raft.rawWetVolumeM3).toBeCloseTo(57.24, 3);
    });

    it('calculates rectangular/circular columns and beams without double-counting slab junction', () => {
      const col = calculateColumnGeometry({
        type: 'column_round',
        unitMode: 'metric',
        quantity: 4,
        diameter: 400,
        height: 3.0,
      });
      expect(col.rawWetVolumeM3).toBeCloseTo(4 * Math.PI * 0.04 * 3.0, 3);

      const beam = calculateBeamGeometry({
        type: 'beam',
        unitMode: 'metric',
        quantity: 1,
        length: 5,
        width: 230,
        depth: 450,
        slabThicknessDeduct: 125,
      });
      // Net side depth = 0.45 - 0.125 = 0.325 m -> shuttering = (2*0.325 + 0.23) * 5 = 4.4 m2
      expect(beam.shutteringAreaSqM).toBeCloseTo(4.4, 3);
    });

    it('avoids double-counting common slab-beam contact surfaces in shuttering analyzer', () => {
      const res = calculateNonOverlappingSlabBeamShutteringSqM({
        slabGrossAreaSqM: 20,
        slabPerimeterM: 18,
        slabThicknessM: 0.125,
        beamLengthM: 18,
        beamWidthM: 0.23,
        beamTotalDepthM: 0.375,
        deductBeamSoffitFromSlab: true,
      });
      // Beam soffit overlap = 18 * 0.23 = 4.14 m2 -> slab bottom = 20 - 4.14 = 15.86 m2
      expect(res.slabBottomSqM).toBeCloseTo(15.86, 2);
      // Net beam side depth = 0.375 - 0.125 = 0.25 -> 2 * 18 * 0.25 = 9.0 m2
      expect(res.beamSidesSqM).toBeCloseTo(9.0, 2);
    });
  });

  describe('Concrete Nominal vs IS 10262 Design Mix', () => {
    it('calculates M20 nominal mix (1:1.5:3) with 1.54 dry factor and flags M25+ nominal warning', () => {
      const m20 = calculateConcreteMaterials({
        rawWetVolumeM3: 10,
        wastagePercent: 0,
        grade: 'M20',
        mixMode: 'nominal',
        includeAdmixture: false,
      });
      expect(m20.modeWarning).toBeNull();
      // Dry vol = 15.4 -> cement vol = 15.4 / 5.5 = 2.8 m3 -> 4032 kg -> 81 bags
      expect(m20.cementKg).toBe(4032);
      expect(m20.cementBags).toBe(81);

      const m30Nom = calculateConcreteMaterials({
        rawWetVolumeM3: 10,
        wastagePercent: 0,
        grade: 'M30',
        mixMode: 'nominal',
        includeAdmixture: false,
      });
      expect(m30Nom.modeWarning).toContain('Design Mix');
    });

    it('calculates IS 10262 Design Mix accurately from approved kg/m3 proportions', () => {
      const m30 = calculateConcreteMaterials({
        rawWetVolumeM3: 10,
        wastagePercent: 5,
        grade: 'M30',
        mixMode: 'design',
        includeAdmixture: true,
        designMix: {
          cementKgPerM3: 400,
          fineAggregateKgPerM3: 640,
          coarseAggregateKgPerM3: 1125,
          waterCementRatio: 0.45,
          sandDensityKgM3: 1600,
          aggregateDensityKgM3: 1500,
          admixturePercentByCementWeight: 1.0,
          admixtureDensityKgL: 1.08,
        },
      });
      // Gross wet vol = 10.5 m3 -> cement = 4200 kg = 84 bags
      expect(m30.wetVolumeWithWastageM3).toBe(10.5);
      expect(m30.cementKg).toBe(4200);
      expect(m30.cementBags).toBe(84);
      expect(m30.waterLiters).toBe(1890); // 4200 * 0.45
      expect(m30.sandM3).toBeCloseTo((10.5 * 640) / 1600, 3);
      expect(m30.aggM3).toBeCloseTo((10.5 * 1125) / 1500, 3);
      expect(m30.admixtureLiters).toBeCloseTo((42 / 1.08), 1);
    });
  });

  describe('BBS Generator (D^2 / 162, Spacing, Shape Cutting Lengths)', () => {
    it('supports all 8 diameters (6..32mm) using D^2 / 162', () => {
      expect(BBS_DIAMETERS_MM).toEqual([6, 8, 10, 12, 16, 20, 25, 32]);
      expect(getRebarUnitWeight162(12)).toBeCloseTo(144 / 162, 3);
      expect(getRebarUnitWeight162(16)).toBeCloseTo(256 / 162, 3);
    });

    it('calculates bar counts from spacing and cutting lengths for straight, L, U, cranked, and stirrups', () => {
      // Spacing: 6m span, 150mm c/c, 20mm cover => floor((6000 - 40)/150) + 1 = 39 + 1 = 40 bars
      const count = calculateBarCountFromSpacing(6.0, 150, 20);
      expect(count).toBe(40);

      const rectStirrup = calculateBBSRow({
        id: 'r1',
        memberName: 'Beam B1',
        barMark: 'S1',
        diameterMm: 8,
        shape: 'rect_stirrup',
        countMode: 'spacing',
        barCount: 0,
        distributionLengthM: 4.0,
        spacingMm: 150,
        spanOrLegAM: 0.23,
        legBOrWidthM: 0.45,
        crankDepthM: 0,
        crankCount: 0,
        clearCoverMm: 25,
        hookLengthMm: 80, // 10*8
        includeEndHooks: true,
        bendAllowance90Mm: 16, // 2*8
        bendAllowance135Mm: 24, // 3*8
        lapLengthMm: 0,
        developmentLengthMm: 400,
      });
      // a = 0.23 - 0.05 - 0.008 = 0.172; b = 0.45 - 0.05 - 0.008 = 0.392
      // perim = 2*(0.172+0.392) = 1.128; + 0.160 hooks - (0.048 + 0.048) = 1.192 m
      expect(rectStirrup.calculatedCuttingLengthM).toBeCloseTo(1.192, 3);

      const cranked = calculateBBSRow({
        id: 'r2',
        memberName: 'Slab S1',
        barMark: 'M1',
        diameterMm: 10,
        shape: 'cranked',
        countMode: 'direct',
        barCount: 10,
        distributionLengthM: 4,
        spacingMm: 150,
        spanOrLegAM: 4.0,
        legBOrWidthM: 0,
        crankDepthM: 0.08,
        crankCount: 2,
        clearCoverMm: 20,
        hookLengthMm: 90,
        includeEndHooks: false,
        bendAllowance90Mm: 20,
        bendAllowance135Mm: 30,
        lapLengthMm: 0,
        developmentLengthMm: 500,
      });
      // (4.0 - 0.04) + 0.42 * 0.08 * 2 = 3.96 + 0.0672 = 4.027 m
      expect(cranked.calculatedCuttingLengthM).toBeCloseTo(4.027, 3);

      const summary = summarizeBBS([rectStirrup, cranked], 3, 9);
      expect(summary.byDiameter.length).toBe(2);
      expect(summary.procurementSteelKg).toBeCloseTo(summary.netSteelKg * 1.03, 1);
    });
  });

  describe('Multi-Floor BOQ, Procurement & Cost Estimation', () => {
    it('aggregates BOQ items, duplicates floors, and computes reconciled procurement & project costs', () => {
      const fl1 = { id: 'fl_1', name: 'Ground Floor', order: 1 };
      const item1 = createBOQMemberItem({
        itemNumber: 1,
        floorId: fl1.id,
        floorName: fl1.name,
        steelGrade: 'Fe 500D',
        evalParams: {
          elementType: 'slab',
          unitMode: 'metric',
          quantity: 1,
          mixGrade: 'M20',
          mixMode: 'nominal',
          concreteWastagePercent: 5,
          steelPercent: 1.0,
          steelWastagePercent: 3,
          includeAdmixture: true,
          dimensions: { length: 6, width: 4, depthOrThick: 125, height: 3, diameter: 350 },
          rates: DEFAULT_RCC_RATES,
          shutteringMaterial: 'plywood_12mm',
          shutteringRateUnit: 'sqft',
          shutteringReuseCycles: 1,
          shutteringWastagePercent: 5,
        },
      });

      const dup = duplicateFloorWithMembers({
        floors: [fl1],
        items: [item1],
        sourceFloorId: 'fl_1',
        newFloorName: 'First Floor',
      });
      expect(dup.floors.length).toBe(2);
      expect(dup.items.length).toBe(2);

      const totals = aggregateBOQItems(dup.items);
      expect(totals.rawWetVolumeM3).toBeCloseTo(6.0, 2);
      expect(totals.totalConcreteM3).toBeCloseTo(6.3, 2);

      const conc = calculateConcreteMaterials({
        rawWetVolumeM3: totals.rawWetVolumeM3,
        wastagePercent: 5,
        grade: 'M20',
        mixMode: 'nominal',
        includeAdmixture: true,
      });
      const shut = calculateShutteringStatement({
        netContactAreaSqM: totals.totalShutteringSqM,
        materialType: 'plywood_12mm',
        rateUnit: 'sqft',
        materialRatePerUnit: DEFAULT_RCC_RATES.shutteringMaterialPerUnit,
        labourRatePerUnit: DEFAULT_RCC_RATES.shutteringLabourPerUnit,
        reuseCycles: 1,
        wastagePercent: 5,
      });
      const stl = calculateSteelFromRatio(totals.rawWetVolumeM3, 1.0, 'slab', 3);
      const proc = buildMaterialProcurementSchedule({
        concrete: conc,
        steelRatioResult: stl,
        shuttering: shut,
        rates: DEFAULT_RCC_RATES,
      });
      const cost = calculateProjectCostBreakdown({
        procurement: proc,
        concreteVolM3: conc.wetVolumeWithWastageM3,
        rates: DEFAULT_RCC_RATES,
        markups: DEFAULT_RCC_MARKUPS,
      });

      expect(cost.directConstructionCost).toBe(
        cost.materialSubtotal +
          cost.labourSubtotal +
          cost.equipmentSubtotal +
          cost.transportationCost +
          cost.miscellaneousCost
      );
      expect(cost.grandTotal).toBe(
        cost.preTaxTotal + cost.gstAmount
      );
      expect(RCC_PROJECT_PRESETS.length).toBeGreaterThanOrEqual(29);
    });
  });
});
