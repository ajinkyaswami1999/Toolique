import { describe, it, expect } from 'vitest';
import {
  calculate3DPrintCosts,
  calculateShippingCost,
  estimatePrintTime,
  detectStlFormat,
  analyzeMeshTopology,
  signedTetraVolume,
  type CostCalculatorInputs,
} from './threeDCalc';

describe('3D Printing & Physical Manufacturing Cost Engine', () => {
  const baseFdmInput: CostCalculatorInputs = {
    printTechnology: 'fdm',
    name: 'Mechanical Gear Enclosure',
    category: 'Engineering Prototypes',
    filamentSlots: [
      {
        id: 'slot-1',
        name: 'PLA Standard Black',
        materialType: 'PLA',
        pricePerKg: 1000, // ₹1,000 / kg -> ₹1 / gram
        weightGrams: 200,
        isSupport: false,
      },
    ],
    filamentPrice: 1000,
    filamentUsed: 200,
    filamentWastage: 5, // 5%
    supportUsed: 30, // 30g
    failedWastage: 10, // 10g
    amsPurgeMultiplier: 0,
    resinType: 'Standard Resin',
    resinPricePerLiter: 1800,
    resinVolumeMl: 50,
    resinDensity: 1.1,
    washCostPerBatch: 20,
    cureTimeMinutes: 10,
    fepWearCostPerJob: 15,
    ppeCostPerJob: 12,
    printDuration: 10, // 10 hours
    electricityUnitCost: 8, // ₹8 / kWh
    printerWattage: 150, // 150 Watts -> 0.15 kW
    machineWearCost: 10, // ₹10 / hour
    maintenanceCost: 5, // ₹5 / hour
    printerPurchasePrice: 45000,
    designTime: 1, // 1 hour fixed
    slicingTime: 0.5, // 0.5 hours fixed
    postProcessingTime: 0.5, // 0.5 hours
    paintingTime: 0,
    packingTime: 0.25,
    labourRate: 200, // ₹200 / hr
    packingMaterialsCost: 30,
    shippingCost: 70,
    transactionFeePercentage: 2,
    gstPercentage: 18,
    profitMarginPercentage: 30,
    riskBufferPercentage: 5,
    orderQuantity: 1,
    customCosts: [],
  };

  it('accurately calculates FDM material, energy, and labour costs', () => {
    const res = calculate3DPrintCosts(baseFdmInput);

    // 1. Filament: 200g @ ₹1/g + 30g support @ ₹1/g + 5% wastage + 10g failure
    // Net grams = 200 + 30 + 10 = 240g + 5% on 200g (10g) = 250g -> ₹250
    expect(res.materialCost).toBeGreaterThanOrEqual(240);

    // 2. Power cost: 150W * 10 hrs = 1.5 kWh * ₹8 = ₹12
    expect(res.powerCost).toBeCloseTo(12, 1);

    // 3. Machine wear & maintenance: (10 + 5) * 10 hrs = ₹150
    expect(res.machineWearCost + res.maintenanceCost).toBeCloseTo(150, 1);

    // 4. Labour cost must be positive and computed from hourly rate
    expect(res.labourCost).toBeGreaterThan(0);

    // 5. Total cost and suggested retail price with profit margin
    expect(res.totalCost).toBeGreaterThan(res.materialCost);
    expect(res.sellingPrice).toBeGreaterThan(res.totalCost);
    expect(res.profitAmount).toBeGreaterThan(0);
  });

  it('accurately calculates SLA Resin material costs and chemical consumables', () => {
    const resinInput: CostCalculatorInputs = {
      ...baseFdmInput,
      printTechnology: 'resin',
      resinPricePerLiter: 2000, // ₹2 / ml
      resinVolumeMl: 100, // 100 ml -> ₹200 base resin
    };

    const res = calculate3DPrintCosts(resinInput);

    expect(res.materialCost).toBeGreaterThanOrEqual(200);
    // Wash, FEP wear, and PPE consumable additions
    expect(res.resinConsumablesCost).toBeGreaterThanOrEqual(
      resinInput.washCostPerBatch + resinInput.fepWearCostPerJob + resinInput.ppeCostPerJob
    );
  });

  it('scales cost per unit across batch orders (fixed labour amortized)', () => {
    const singleUnit = calculate3DPrintCosts({ ...baseFdmInput, orderQuantity: 1 });
    const batchOf10 = calculate3DPrintCosts({ ...baseFdmInput, orderQuantity: 10 });

    // Fixed design and slicing labour is amortized over 10 units, so per-unit cost must decrease!
    expect(batchOf10.costPerUnit).toBeLessThan(singleUnit.costPerUnit);
  });

  it('charges platform/payment fees on the selling price and hits the target net margin', () => {
    const res = calculate3DPrintCosts({ ...baseFdmInput, platformCommission: 10, paymentGateway: 2, gst: 18, profitMargin: 30, discount: 0 });
    const cost = res.totalProductionCost;
    // Fees are a % of the GST-inclusive selling price
    expect(res.platformCommissionAmount).toBeCloseTo(res.finalSellingPrice * 0.1, 6);
    expect(res.paymentGatewayAmount).toBeCloseTo(res.finalSellingPrice * 0.02, 6);
    // GST is the tax portion of the gross price
    expect(res.gstAmount).toBeCloseTo(res.finalSellingPrice - res.finalSellingPrice / 1.18, 6);
    // Net profit = price − GST − fees − cost, equal to 30% of cost (no discount)
    expect(res.profitAmount).toBeCloseTo(res.finalSellingPrice - res.gstAmount - res.businessOverhead - cost, 6);
    expect(res.profitAmount).toBeCloseTo(cost * 0.3, 6);
    // Break-even price yields zero profit
    const be = res.minSellingPrice;
    expect(be / 1.18 - be * 0.12 - cost).toBeCloseTo(0, 6);
  });

  it('reports the actual (reduced) net profit after a discount', () => {
    const res = calculate3DPrintCosts({ ...baseFdmInput, platformCommission: 10, gst: 18, profitMargin: 30, discount: 20 });
    expect(res.finalSellingPrice).toBeCloseTo(res.suggestedSellingPrice * 0.8, 6);
    expect(res.profitAmount).toBeCloseTo(res.finalSellingPrice / 1.18 - res.finalSellingPrice * 0.1 - res.totalProductionCost, 6);
    expect(res.profitAmount).toBeLessThan(res.totalProductionCost * 0.3);
  });

  it('returns a non-finite price when fees consume the whole price', () => {
    const res = calculate3DPrintCosts({ ...baseFdmInput, platformCommission: 90, gst: 18 });
    expect(Number.isFinite(res.suggestedSellingPrice)).toBe(false);
  });

  it('keeps the cost breakdown consistent (batch totals) at quantity > 1', () => {
    const q = 5;
    const one = calculate3DPrintCosts({ ...baseFdmInput, orderQuantity: 1, miscellaneousCost: 40 });
    const res = calculate3DPrintCosts({ ...baseFdmInput, orderQuantity: q, miscellaneousCost: 40 });
    const sum =
      res.materialCost + res.electricityCost + res.machineCost + res.labourCost +
      res.extraMaterialCost + res.customCostTotal + res.miscellaneousCost;
    expect(sum).toBeCloseTo(res.totalProductionCost, 6);
    expect(res.materialCost).toBeCloseTo(one.materialCost * q, 6);
    expect(res.electricityCost).toBeCloseTo(one.electricityCost * q, 6);
    expect(res.totalFilamentGrams).toBeCloseTo(one.totalFilamentGrams * q, 6);
    expect(res.unitProductionCost).toBeCloseTo(res.totalProductionCost / q, 6);
  });
});

describe('courier shipping cost', () => {
  const base = { baseRate: 80, baseWeightKg: 1, ratePerAdditionalKg: 50, slabKg: 0.5, volumetricDivisor: 5000 };

  it('bills volumetric weight when the box is bulky', () => {
    // 40×30×20 / 5000 = 4.8 kg volumetric vs 1 kg actual
    const r = calculateShippingCost({ ...base, actualWeightKg: 1, lengthCm: 40, widthCm: 30, heightCm: 20 });
    expect(r.volumetricWeightKg).toBeCloseTo(4.8, 9);
    expect(r.chargeableWeightKg).toBeCloseTo(4.8, 9);
    expect(r.billedOn).toBe('volumetric');
    expect(r.billedWeightKg).toBeCloseTo(5, 9);
    expect(r.totalCost).toBeCloseTo(80 + 4 * 50, 9);
  });

  it('bills actual weight when heavier and honours the divisor', () => {
    const r = calculateShippingCost({ ...base, actualWeightKg: 2.2, lengthCm: 20, widthCm: 15, heightCm: 10 });
    expect(r.billedOn).toBe('actual');
    expect(r.billedWeightKg).toBeCloseTo(2.5, 9);
    const r4000 = calculateShippingCost({ ...base, volumetricDivisor: 4000, actualWeightKg: 0, lengthCm: 20, widthCm: 20, heightCm: 10 });
    expect(r4000.volumetricWeightKg).toBeCloseTo(1, 9);
    expect(r4000.totalCost).toBeCloseTo(80, 9);
  });
});

describe('print time estimate', () => {
  it('uses extrusion volume / (layer height × line width × speed) plus overheads', () => {
    const r = estimatePrintTime({
      extrudedVolumeCm3: 10.8, layerHeightMm: 0.2, lineWidthMm: 0.45, printSpeedMmS: 60,
      modelHeightMm: 20, travelOverheadPct: 0, layerChangeSec: 0, startupMin: 0,
    });
    // flow = 5.4 mm³/s → 10800 mm³ / 5.4 = 2000 s
    expect(r.volumetricFlowMm3S).toBeCloseTo(5.4, 9);
    expect(r.extrusionSeconds).toBeCloseTo(2000, 6);
    expect(r.layers).toBe(100);
    const withOverhead = estimatePrintTime({
      extrudedVolumeCm3: 10.8, layerHeightMm: 0.2, lineWidthMm: 0.45, printSpeedMmS: 60,
      modelHeightMm: 20, travelOverheadPct: 25, layerChangeSec: 2, startupMin: 5,
    });
    expect(withOverhead.totalSeconds).toBeCloseTo(2000 * 1.25 + 100 * 2 + 300, 6);
  });

  it('rejects invalid inputs instead of returning Infinity', () => {
    const r = estimatePrintTime({
      extrudedVolumeCm3: 10, layerHeightMm: 0, lineWidthMm: 0.4, printSpeedMmS: 60,
      modelHeightMm: 10, travelOverheadPct: 0, layerChangeSec: 0, startupMin: 0,
    });
    expect(r.valid).toBe(false);
  });
});

describe('STL helpers', () => {
  // closed 20 mm cube, outward winding (same as the tool's sample model)
  const cube = [
    [0,0,0, 20,0,0, 20,20,0], [0,0,0, 20,20,0, 0,20,0],
    [0,0,20, 20,20,20, 20,0,20], [0,0,20, 0,20,20, 20,20,20],
    [0,0,0, 20,0,20, 20,0,0], [0,0,0, 0,0,20, 20,0,20],
    [0,20,0, 20,20,0, 20,20,20], [0,20,0, 20,20,20, 0,20,20],
    [0,0,0, 0,20,0, 0,20,20], [0,0,0, 0,20,20, 0,0,20],
    [20,0,0, 20,20,20, 20,20,0], [20,0,0, 20,0,20, 20,20,20],
  ];
  const binaryStl = (tris: number[][], header = '') => {
    const buf = new ArrayBuffer(84 + tris.length * 50);
    const dv = new DataView(buf);
    new Uint8Array(buf).set(new TextEncoder().encode(header).slice(0, 80));
    dv.setUint32(80, tris.length, true);
    tris.forEach((t, i) => t.forEach((v, j) => dv.setFloat32(84 + i * 50 + 12 + j * 4, v, true)));
    return buf;
  };

  it('sums signed tetrahedra to the cube volume (abs of the total)', () => {
    const v = cube.reduce((s, t) => s + signedTetraVolume(t[0], t[1], t[2], t[3], t[4], t[5], t[6], t[7], t[8]), 0);
    expect(Math.abs(v)).toBeCloseTo(8000, 6);
  });

  it('detects a binary STL even when its header starts with "solid"', () => {
    expect(detectStlFormat(binaryStl(cube, 'solid exported by CAD facet normal'))).toBe('binary');
    const ascii = new TextEncoder().encode('solid cube\n facet normal 0 0 1\n outer loop\n vertex 0 0 0\n vertex 1 0 0\n vertex 0 1 0\n endloop\n endfacet\nendsolid cube\n');
    expect(detectStlFormat(ascii.buffer.slice(0))).toBe('ascii');
  });

  it('flags open and inconsistently wound meshes', () => {
    expect(analyzeMeshTopology(cube.flat()).watertight).toBe(true);
    const open = analyzeMeshTopology(cube.slice(1).flat());
    expect(open.watertight).toBe(false);
    expect(open.openEdges).toBe(3);
    const flipped = cube.map((t, i) => (i === 0 ? [t[0], t[1], t[2], t[6], t[7], t[8], t[3], t[4], t[5]] : t));
    const f = analyzeMeshTopology(flipped.flat());
    expect(f.watertight).toBe(false);
    expect(f.inconsistentEdges).toBeGreaterThan(0);
  });
});
