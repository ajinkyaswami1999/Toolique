export interface CustomCostItem {
  id: string;
  name: string;
  cost: number;
}

export interface FilamentSlot {
  id: string;
  name: string;
  materialType: string;
  pricePerKg: number;
  weightGrams: number;
  isSupport?: boolean;
}

export interface CostCalculatorInputs {
  // Mode: FDM or Resin
  printTechnology: 'fdm' | 'resin';

  // Product Details
  name: string;
  category: string;
  customerName?: string;
  notes?: string;
  image?: string; // Base64 image URL or empty

  // FDM Filament Inputs
  filamentSlots: FilamentSlot[];
  filamentPrice: number; // fallback / single spool price per kg
  filamentUsed: number; // fallback / single spool weight grams
  filamentWastage: number; // % (e.g. 5)
  supportUsed: number; // grams (e.g. 20)
  failedWastage: number; // grams (e.g. 10)
  amsPurgeMultiplier: number; // % extra purge for multi-color (e.g. 10%)

  // Resin / SLA Inputs
  resinType: string;
  resinPricePerLiter: number; // e.g. 1800
  resinVolumeMl: number; // e.g. 45
  resinDensity: number; // g/ml (default 1.1)
  washCostPerBatch: number; // e.g. 20 (IPA / wash fluid)
  cureTimeMinutes: number; // e.g. 10
  fepWearCostPerJob: number; // e.g. 15 (film wear)
  ppeCostPerJob: number; // e.g. 12 (gloves, filters)

  // Print Time / Machine Cost
  printDuration: number; // hours (e.g. 8)
  electricityUnitCost: number; // ₹/unit or $/kWh (e.g. 8)
  printerWattage: number; // Watts (e.g. 150)
  machineWearCost: number; // ₹/hour (e.g. 5)
  maintenanceCost: number; // ₹/hour (e.g. 2)
  printerPurchasePrice: number; // For ROI calculation (e.g. 45000)

  // Labour Cost (Fixed setup vs Variable per unit)
  designTime: number; // hours (Fixed setup)
  slicingTime: number; // hours (Fixed setup)
  postProcessingTime: number; // hours (Variable)
  paintingTime: number; // hours (Variable)
  packingTime: number; // hours (Variable)
  labourRate: number; // hourly rate

  // Extra Material & Shipping Cost
  paintCost?: number;
  glueCost?: number;
  sandpaperCost?: number;
  screwsMagnetsCost?: number;
  packagingBoxCost?: number;
  bubbleWrapCost?: number;
  labelStickerCost?: number;
  courierHandlingCost?: number;

  // Custom Cost Fields
  customCosts?: CustomCostItem[];

  // Batch Quantity
  batchQuantity?: number; // e.g. 1

  // Business Cost & Margins
  platformCommission?: number; // %
  paymentGateway?: number; // %
  gst?: number; // %
  marketingCost?: number; // %
  miscellaneousCost?: number; // flat cost (e.g. 50)
  discount?: number; // %
  profitMargin?: number; // %

  // Additional aliases / integration parameters
  orderQuantity?: number;
  packingMaterialsCost?: number;
  shippingCost?: number;
  transactionFeePercentage?: number;
  gstPercentage?: number;
  profitMarginPercentage?: number;
  riskBufferPercentage?: number;
}

export interface BatchTier {
  qty: number;
  label: string;
  discountPct: number;
  unitCost: number;
  unitPrice: number;
  unitProfit: number;
  totalOrderPrice: number;
  totalSavings: number;
}

export interface MachineRoiOutput {
  printerPurchasePrice: number;
  hourlyDepreciationEarned: number;
  hoursToPayoff: number;
  jobsToPayoff: number;
  monthlyEarningsAt60Pct: number;
  monthlyDepreciationFund: number;
}

export interface CostCalculatorOutputs {
  // Material breakdown
  materialCost: number;
  totalFilamentGrams: number;
  filamentSlotsBreakdown: { name: string; cost: number; weight: number }[];

  // Operational breakdown
  electricityCost: number;
  machineCost: number;
  machineWearCost: number;
  maintenanceCost: number;
  setupLabourCost: number;
  variableLabourCost: number;
  labourCost: number;
  extraMaterialCost: number;
  customCostTotal: number;
  totalProductionCost: number; // Full batch total (all breakdown components are batch totals)
  miscellaneousCost: number; // fixed per batch

  // Business overheads & Taxes
  platformCommissionAmount: number;
  paymentGatewayAmount: number;
  marketingCostAmount: number;
  businessOverhead: number;
  profitAmount: number;
  gstAmount: number;

  // Pricing Results
  suggestedSellingPrice: number; // before discount
  discountAmount: number;
  finalSellingPrice: number; // after discount

  // Batch Specifics
  unitProductionCost: number;
  unitSellingPrice: number;
  unitProfitAmount: number;
  batchTotalSellingPrice: number;
  batchTiers: BatchTier[];

  // Unit Rates
  pricePerGram: number;
  pricePerPrintHour: number;
  costPerPrintHour: number;

  // Smart Pricing Tiers
  minSellingPrice: number;
  recSellingPrice: number;
  premiumSellingPrice: number;

  // Rounded Charm Prices
  rounded49: number;
  rounded99: number;
  rounded95: number;

  // Machine ROI
  roi: MachineRoiOutput;

  // Aliases & Convenience Fields
  powerCost: number;
  totalCost: number;
  sellingPrice: number;
  costPerUnit: number;
  resinConsumablesCost: number;
}

export interface CalculatorSettings {
  currencySymbol: string;
  filamentPrice: number;
  electricityUnitCost: number;
  printerWattage: number;
  machineWearCost: number;
  maintenanceCost: number;
  labourRate: number;
  filamentWastage: number;
  profitMargin: number;
  gst: number;
  platformCommission: number;
  paymentGateway: number;
  packagingBoxCost: number;
  courierHandlingCost: number;
  printerPurchasePrice: number;
  productCategories: string[];
  roundingRule: 'nearest' | 'up' | 'down' | 'none';
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  inputs: CostCalculatorInputs;
  outputs: CostCalculatorOutputs;
}

/**
 * Robust, high-precision commercial 3D printing cost calculator.
 * Supports FDM multi-material & purge calculations, SLA resin photopolymer calculations,
 * batch quantity scaling, and print farm ROI modeling.
 */
export function calculate3DPrintCosts(inputs: CostCalculatorInputs): CostCalculatorOutputs {
  const qty = Math.max(inputs.orderQuantity ?? inputs.batchQuantity ?? 1, 1);
  const isResin = inputs.printTechnology === 'resin';

  // 1. Material Cost Calculation
  let materialCost = 0;
  let totalFilamentGrams = 0;
  const filamentSlotsBreakdown: { name: string; cost: number; weight: number }[] = [];
  let resinConsumablesCost = 0;

  if (isResin) {
    // Resin / SLA Mode
    // Resin cost = (volume in ml / 1000) * price per liter
    const resinCost = ((inputs.resinVolumeMl || 0) / 1000) * (inputs.resinPricePerLiter || 0);
    // Wash & Cure consumables
    const washAndPpeCost = (inputs.washCostPerBatch || 0) + (inputs.fepWearCostPerJob || 0) + (inputs.ppeCostPerJob || 0);
    resinConsumablesCost = washAndPpeCost;
    materialCost = resinCost + washAndPpeCost;
    totalFilamentGrams = (inputs.resinVolumeMl || 0) * (inputs.resinDensity || 1.1);
    filamentSlotsBreakdown.push({
      name: `${inputs.resinType || 'Standard Resin'} (${inputs.resinVolumeMl || 0}ml)`,
      cost: resinCost,
      weight: totalFilamentGrams
    });
  } else {
    // FDM Mode
    if (inputs.filamentSlots && inputs.filamentSlots.length > 0) {
      const wastageMultiplier = 1 + ((inputs.filamentWastage || 0) + (inputs.amsPurgeMultiplier || 0)) / 100;
      inputs.filamentSlots.forEach((slot) => {
        const slotWeightWithWaste = (slot.weightGrams || 0) * wastageMultiplier;
        const slotCost = (slotWeightWithWaste / 1000) * (slot.pricePerKg || 0);
        materialCost += slotCost;
        totalFilamentGrams += (slot.weightGrams || 0);
        filamentSlotsBreakdown.push({
          name: slot.name || `${slot.materialType} Slot`,
          cost: slotCost,
          weight: slot.weightGrams || 0
        });
      });

      // Add support material wastage if specified
      if ((inputs.supportUsed || 0) > 0) {
        const avgPrice = inputs.filamentSlots.reduce((sum, s) => sum + (s.pricePerKg || 0), 0) / inputs.filamentSlots.length;
        const supportCost = ((inputs.supportUsed || 0) / 1000) * avgPrice;
        materialCost += supportCost;
        totalFilamentGrams += (inputs.supportUsed || 0);
        filamentSlotsBreakdown.push({
          name: 'Support Material',
          cost: supportCost,
          weight: inputs.supportUsed || 0
        });
      }

      // Add failed print wastage if specified
      if ((inputs.failedWastage || 0) > 0) {
        const avgPrice = inputs.filamentSlots.reduce((sum, s) => sum + (s.pricePerKg || 0), 0) / inputs.filamentSlots.length;
        const failCost = ((inputs.failedWastage || 0) / 1000) * avgPrice;
        materialCost += failCost;
        totalFilamentGrams += (inputs.failedWastage || 0);
      }
    } else {
      // Single spool fallback
      const totalWeight = (inputs.filamentUsed || 0) + (inputs.supportUsed || 0) + (inputs.failedWastage || 0);
      const wastageMultiplier = 1 + (inputs.filamentWastage || 0) / 100;
      materialCost = (totalWeight * wastageMultiplier / 1000) * (inputs.filamentPrice || 0);
      totalFilamentGrams = totalWeight;
      filamentSlotsBreakdown.push({
        name: 'Primary Filament',
        cost: materialCost,
        weight: totalWeight
      });
    }
  }

  // 2. Electricity Cost Calculation
  // Power (kWh) = (Watts * Duration) / 1000
  let totalWatts = inputs.printerWattage || 0;
  let effectiveDuration = inputs.printDuration || 0;
  let electricityCost = 0;
  if (isResin && (inputs.cureTimeMinutes || 0) > 0) {
    // Add UV Curing Station power (assume 60W for curing time)
    const curingHours = (inputs.cureTimeMinutes || 0) / 60;
    const curingKwh = (60 * curingHours) / 1000;
    const printerKwh = ((inputs.printerWattage || 0) * (inputs.printDuration || 0)) / 1000;
    const totalKwh = printerKwh + curingKwh;
    electricityCost = totalKwh * (inputs.electricityUnitCost || 0);
  } else {
    electricityCost = (effectiveDuration * totalWatts * (inputs.electricityUnitCost || 0)) / 1000;
  }

  // 3. Machine Depreciation & Maintenance
  const machineWearCost = effectiveDuration * (inputs.machineWearCost || 0);
  const maintenanceCost = effectiveDuration * (inputs.maintenanceCost || 0);
  const machineCost = machineWearCost + maintenanceCost;

  // 4. Labour Cost (Separated into Fixed Setup vs Variable Per Unit)
  // Fixed setup (design + slicing) amortizes over batch quantity
  const fixedLabourHours = (inputs.designTime || 0) + (inputs.slicingTime || 0);
  const setupLabourCost = fixedLabourHours * (inputs.labourRate || 0);

  // Variable labour (post processing + painting + packing) scales with quantity
  const variableLabourHours = (inputs.postProcessingTime || 0) + (inputs.paintingTime || 0) + (inputs.packingTime || 0);
  const variableLabourCost = variableLabourHours * (inputs.labourRate || 0);

  const labourCost = setupLabourCost + (variableLabourCost * qty);

  // 5. Extra Materials & Packaging Cost (Scaled by batch quantity)
  const extraMaterialPerUnit =
    (inputs.paintCost || 0) +
    (inputs.glueCost || 0) +
    (inputs.sandpaperCost || 0) +
    (inputs.screwsMagnetsCost || 0) +
    (inputs.packagingBoxCost || inputs.packingMaterialsCost || 0) +
    (inputs.bubbleWrapCost || 0) +
    (inputs.labelStickerCost || 0) +
    (inputs.courierHandlingCost || inputs.shippingCost || 0);
  const extraMaterialCost = extraMaterialPerUnit * qty;

  // 6. Custom Accessories (per unit)
  const customPerUnit = (inputs.customCosts || []).reduce((acc, curr) => acc + (curr.cost || 0), 0);
  const customCostTotal = customPerUnit * qty;

  // 7. Total Production Cost (for the full batch)
  // Variable costs scale by qty, fixed costs (setup labour, misc) stay fixed.
  const totalVariableCostPerUnit =
    materialCost +
    electricityCost +
    machineCost +
    variableLabourCost +
    extraMaterialPerUnit +
    customPerUnit;

  const miscCost = inputs.miscellaneousCost || 0;
  const totalProductionCost = (totalVariableCostPerUnit * qty) + setupLabourCost + miscCost;
  const unitProductionCost = totalProductionCost / qty;

  // 8. Pricing model
  // - Profit margin is a markup on production cost (target net profit = cost × margin%).
  // - Platform commission, payment-gateway fee and marketing are percentages of the
  //   customer price (GST-inclusive selling price), not of cost.
  // - GST is collected on top of the taxable value and passed to the government.
  // Price G (incl. GST) that yields a target net profit P:
  //   G / (1 + gst) − fees% × G − cost = P   →   G = (cost + P) / (1/(1+gst) − fees%)
  const profitMargin = inputs.profitMargin ?? inputs.profitMarginPercentage ?? 0;
  const platformComm = inputs.platformCommission ?? inputs.transactionFeePercentage ?? 0;
  const paymentGw = inputs.paymentGateway || 0;
  const marketing = inputs.marketingCost || 0;
  const gstRate = inputs.gst ?? inputs.gstPercentage ?? 0;
  const feeRate = (platformComm + paymentGw + marketing) / 100;
  const gstFactor = 1 + gstRate / 100;
  const priceDenominator = 1 / gstFactor - feeRate;

  // Returns Infinity when fees ≥ the taxable share of the price (no price can cover them).
  const priceForTargetProfit = (cost: number, targetProfit: number): number =>
    priceDenominator > 0 ? (cost + targetProfit) / priceDenominator : Infinity;
  const netProfitAtPrice = (grossPrice: number, cost: number): number =>
    grossPrice / gstFactor - grossPrice * feeRate - cost;

  const targetProfit = totalProductionCost * (profitMargin / 100);
  const suggestedSellingPrice = priceForTargetProfit(totalProductionCost, targetProfit); // before discount

  // 9. Discount Deductions
  const discountAmount = suggestedSellingPrice * ((inputs.discount || 0) / 100);
  const finalSellingPrice = Math.max(suggestedSellingPrice - discountAmount, 0);

  // 10. Actual fees, GST and net profit at the final (discounted) price
  const platformCommissionAmount = finalSellingPrice * (platformComm / 100);
  const paymentGatewayAmount = finalSellingPrice * (paymentGw / 100);
  const marketingCostAmount = finalSellingPrice * (marketing / 100);
  const businessOverhead = platformCommissionAmount + paymentGatewayAmount + marketingCostAmount;
  const gstAmount = finalSellingPrice - finalSellingPrice / gstFactor;
  // Net profit after GST, fees and discount (can be negative if the discount is too deep)
  const profitAmount = netProfitAtPrice(finalSellingPrice, totalProductionCost);

  // Unit metrics for batch
  const unitSellingPrice = finalSellingPrice / qty;
  const unitProfitAmount = profitAmount / qty;

  // 11. Unit Rates (Price per Gram & Price per Print Hour) — per unit
  const activeWeight = totalFilamentGrams > 0 ? totalFilamentGrams : 1;
  const activeDuration = effectiveDuration > 0 ? effectiveDuration : 1;
  const pricePerGram = unitSellingPrice / activeWeight;
  const pricePerPrintHour = unitSellingPrice / activeDuration;
  const costPerPrintHour = unitProductionCost / activeDuration;

  // 13. Smart Pricing Tiers (Minimum, Recommended, Premium) — batch totals
  // Minimum: break-even (0% profit after fees and GST)
  const minSellingPrice = priceForTargetProfit(totalProductionCost, 0);
  // Recommended: User's set profit margin
  const recSellingPrice = finalSellingPrice;
  // Premium: higher margin (1.5× the user's margin, at least 50%)
  const premiumMargin = Math.max(profitMargin * 1.5, 50);
  const premiumSellingPrice = priceForTargetProfit(totalProductionCost, totalProductionCost * (premiumMargin / 100));

  // 14. Psychological / Charm Pricing
  const rounded49 = Math.max(Math.round((unitSellingPrice - 49) / 100) * 100 + 49, 49);
  const rounded99 = Math.max(Math.round((unitSellingPrice - 99) / 100) * 100 + 99, 99);
  const rounded95 = Math.max(Math.round((unitSellingPrice - 95) / 100) * 100 + 95, 95);

  // 15. Batch Quantity Tier Matrix (1x, 5x, 10x, 25x, 50x, 100x) — per-unit figures
  const tierCounts = [1, 5, 10, 25, 50, 100];
  const unitListPriceAt = (tQty: number) => {
    const tUnitCost = totalVariableCostPerUnit + (setupLabourCost + miscCost) / tQty;
    return { tUnitCost, rawPrice: priceForTargetProfit(tUnitCost, tUnitCost * (profitMargin / 100)) };
  };
  const singleUnitListPrice = unitListPriceAt(1).rawPrice;
  const batchTiers: BatchTier[] = tierCounts.map((tQty) => {
    const { tUnitCost, rawPrice } = unitListPriceAt(tQty);

    // Volume discount tiers
    let discountPct = 0;
    if (tQty >= 50) discountPct = 15;
    else if (tQty >= 25) discountPct = 10;
    else if (tQty >= 10) discountPct = 7;
    else if (tQty >= 5) discountPct = 4;

    const discountedUnitPrice = rawPrice * (1 - discountPct / 100);
    const totalOrderPrice = discountedUnitPrice * tQty;
    const tProfit = netProfitAtPrice(discountedUnitPrice, tUnitCost);
    const totalSavings = Math.max(singleUnitListPrice * tQty - totalOrderPrice, 0);

    return {
      qty: tQty,
      label: tQty === 1 ? '1 Unit (Standard)' : `${tQty} Units (${discountPct}% Off)`,
      discountPct,
      unitCost: tUnitCost,
      unitPrice: discountedUnitPrice,
      unitProfit: tProfit,
      totalOrderPrice,
      totalSavings
    };
  });

  // 16. Machine Payback & Farm ROI Analysis
  const purchasePrice = inputs.printerPurchasePrice > 0 ? inputs.printerPurchasePrice : 45000;
  const totalHourlyDepreciation = inputs.machineWearCost + inputs.maintenanceCost;
  const hoursToPayoff = totalHourlyDepreciation > 0 ? purchasePrice / totalHourlyDepreciation : 5000;
  const jobsToPayoff = effectiveDuration > 0 ? Math.ceil(hoursToPayoff / effectiveDuration) : 500;
  // 60% bed utilization in a 30-day month = 30 * 24 * 0.6 = 432 operating hours/month
  const monthlyOperatingHours = 432;
  const monthlyDepreciationFund = monthlyOperatingHours * totalHourlyDepreciation;
  const estimatedHourlyProfit = effectiveDuration > 0 ? (profitAmount / qty) / effectiveDuration : 50;
  const monthlyEarningsAt60Pct = monthlyOperatingHours * estimatedHourlyProfit;

  const roi: MachineRoiOutput = {
    printerPurchasePrice: purchasePrice,
    hourlyDepreciationEarned: totalHourlyDepreciation,
    hoursToPayoff: Math.round(hoursToPayoff),
    jobsToPayoff: Math.round(jobsToPayoff),
    monthlyEarningsAt60Pct: Math.round(monthlyEarningsAt60Pct),
    monthlyDepreciationFund: Math.round(monthlyDepreciationFund)
  };

  // All breakdown components below are batch totals, so that
  // material + electricity + machine + labour + extras + custom + misc = totalProductionCost.
  return {
    materialCost: materialCost * qty,
    totalFilamentGrams: totalFilamentGrams * qty,
    filamentSlotsBreakdown: filamentSlotsBreakdown.map(slot => ({ ...slot, cost: slot.cost * qty, weight: slot.weight * qty })),
    electricityCost: electricityCost * qty,
    machineCost: machineCost * qty,
    machineWearCost: machineWearCost * qty,
    maintenanceCost: maintenanceCost * qty,
    setupLabourCost,
    variableLabourCost: variableLabourCost * qty,
    labourCost,
    extraMaterialCost,
    customCostTotal,
    totalProductionCost,
    miscellaneousCost: miscCost,
    platformCommissionAmount,
    paymentGatewayAmount,
    marketingCostAmount,
    businessOverhead,
    profitAmount,
    gstAmount,
    suggestedSellingPrice,
    discountAmount,
    finalSellingPrice,
    unitProductionCost,
    unitSellingPrice,
    unitProfitAmount,
    batchTotalSellingPrice: finalSellingPrice,
    batchTiers,
    pricePerGram,
    pricePerPrintHour,
    costPerPrintHour,
    minSellingPrice,
    recSellingPrice,
    premiumSellingPrice,
    rounded49,
    rounded99,
    rounded95,
    roi,
    powerCost: electricityCost * qty,
    totalCost: totalProductionCost,
    sellingPrice: finalSellingPrice,
    costPerUnit: unitProductionCost,
    resinConsumablesCost: resinConsumablesCost * qty
  };
}

// ==========================================
// Courier shipping cost (volumetric weight)
// ==========================================

export interface ShippingCostInputs {
  actualWeightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  /** Carrier volumetric divisor in cm³/kg (5000 is the common courier default; some use 4000 or 6000). */
  volumetricDivisor: number;
  /** Rate covering the first `baseWeightKg` of chargeable weight. */
  baseRate: number;
  baseWeightKg: number;
  /** Charge per additional kg beyond the base weight. */
  ratePerAdditionalKg: number;
  /** Chargeable weight is rounded up to this slab (e.g. 0.5 kg). 0 disables rounding. */
  slabKg: number;
}

export interface ShippingCostOutputs {
  volumetricWeightKg: number;
  chargeableWeightKg: number;
  billedWeightKg: number;
  billedOn: 'actual' | 'volumetric';
  additionalKg: number;
  totalCost: number;
}

/**
 * Volumetric weight = L × W × H (cm) / divisor. Couriers bill the greater of
 * actual and volumetric weight, rounded up to their weight slab.
 */
export function calculateShippingCost(i: ShippingCostInputs): ShippingCostOutputs {
  const nn = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);
  const divisor = nn(i.volumetricDivisor) || 5000;
  const volumetricWeightKg = (nn(i.lengthCm) * nn(i.widthCm) * nn(i.heightCm)) / divisor;
  const actual = nn(i.actualWeightKg);
  const chargeableWeightKg = Math.max(actual, volumetricWeightKg);
  const slab = nn(i.slabKg);
  // small epsilon so 1.0000000001 (float noise) does not jump a slab
  const billedWeightKg = slab > 0 ? Math.ceil(chargeableWeightKg / slab - 1e-9) * slab : chargeableWeightKg;
  const additionalKg = Math.max(0, billedWeightKg - nn(i.baseWeightKg));
  const totalCost = billedWeightKg > 0 ? nn(i.baseRate) + additionalKg * nn(i.ratePerAdditionalKg) : 0;
  return {
    volumetricWeightKg,
    chargeableWeightKg,
    billedWeightKg,
    billedOn: volumetricWeightKg > actual ? 'volumetric' : 'actual',
    additionalKg,
    totalCost
  };
}

// ==========================================
// STL helpers
// ==========================================

/**
 * Decide whether an STL buffer is binary or ASCII. Many binary exporters write
 * "solid" at the start of the 80-byte header, so the prefix alone is not
 * reliable: a buffer whose size is exactly 84 + 50 × (triangle count in the
 * header) is binary.
 */
export function detectStlFormat(buffer: ArrayBuffer): 'binary' | 'ascii' | 'invalid' {
  if (buffer.byteLength < 84) {
    // tiny files can only be (very small) ASCII
    const t = new TextDecoder('ascii').decode(new Uint8Array(buffer));
    return /^\s*solid/.test(t) && t.includes('facet') ? 'ascii' : 'invalid';
  }
  const count = new DataView(buffer).getUint32(80, true);
  if (84 + 50 * count === buffer.byteLength) return 'binary';
  const head = new TextDecoder('ascii').decode(new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 1024)));
  if (/^\s*solid/.test(head) && /facet\s+normal|endsolid|vertex/.test(head + new TextDecoder('ascii').decode(new Uint8Array(buffer, Math.max(0, buffer.byteLength - 256))))) {
    return 'ascii';
  }
  // Some exporters append padding after the triangles; accept if large enough.
  if (count > 0 && 84 + 50 * count <= buffer.byteLength) return 'binary';
  return 'invalid';
}

/** Signed volume of the tetrahedron (origin, a, b, c) = a · (b × c) / 6. */
export function signedTetraVolume(
  x1: number, y1: number, z1: number,
  x2: number, y2: number, z2: number,
  x3: number, y3: number, z3: number
): number {
  return (x1 * (y2 * z3 - z2 * y3) - y1 * (x2 * z3 - z2 * x3) + z1 * (x2 * y3 - y2 * x3)) / 6;
}

export interface MeshTopology {
  checked: boolean;
  openEdges: number; // edges used by only one triangle (holes)
  nonManifoldEdges: number; // edges shared by more than two triangles
  inconsistentEdges: number; // shared edges whose triangles have opposite winding
  watertight: boolean;
}

/**
 * Edge-based manifold check on a flat triangle array (x1,y1,z1,x2,…; 9 numbers
 * per triangle). Vertices are welded by exact coordinate match (STL stores
 * repeated coordinates verbatim). A closed, consistently oriented mesh has every
 * edge shared by exactly two triangles traversing it in opposite directions —
 * only then is the signed-tetrahedron volume meaningful.
 */
export function analyzeMeshTopology(tris: ArrayLike<number>, maxTriangles = 3_000_000): MeshTopology {
  const triCount = Math.floor(tris.length / 9);
  if (triCount === 0 || triCount > maxTriangles) {
    return { checked: false, openEdges: 0, nonManifoldEdges: 0, inconsistentEdges: 0, watertight: false };
  }
  const vIndex = new Map<string, number>();
  const idx = (o: number) => {
    const key = `${tris[o]},${tris[o + 1]},${tris[o + 2]}`;
    let id = vIndex.get(key);
    if (id === undefined) {
      id = vIndex.size;
      vIndex.set(key, id);
    }
    return id;
  };
  // edge key → [count, orientation sum]
  const edges = new Map<number, number[]>();
  const N = triCount * 3 + 1;
  const addEdge = (a: number, b: number) => {
    if (a === b) return; // degenerate
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const key = lo * N + hi;
    const e = edges.get(key);
    const dir = a < b ? 1 : -1;
    if (e) {
      e[0]++;
      e[1] += dir;
    } else {
      edges.set(key, [1, dir]);
    }
  };
  for (let t = 0; t < triCount; t++) {
    const a = idx(t * 9);
    const b = idx(t * 9 + 3);
    const c = idx(t * 9 + 6);
    addEdge(a, b);
    addEdge(b, c);
    addEdge(c, a);
  }
  let openEdges = 0;
  let nonManifoldEdges = 0;
  let inconsistentEdges = 0;
  edges.forEach(([count, sum]) => {
    if (count === 1) openEdges++;
    else if (count > 2) nonManifoldEdges++;
    else if (sum !== 0) inconsistentEdges++;
  });
  return {
    checked: true,
    openEdges,
    nonManifoldEdges,
    inconsistentEdges,
    watertight: openEdges === 0 && nonManifoldEdges === 0 && inconsistentEdges === 0
  };
}

// ==========================================
// FDM print-time estimate (volumetric)
// ==========================================

export interface PrintTimeInputs {
  /** Plastic volume to extrude (cm³), including infill, walls and supports — e.g. slicer's filament volume, or weight ÷ density. */
  extrudedVolumeCm3: number;
  layerHeightMm: number;
  lineWidthMm: number;
  /** Average extrusion (printing) speed in mm/s. */
  printSpeedMmS: number;
  modelHeightMm: number;
  /** Extra time for travel moves, retractions and acceleration, as % of extrusion time. */
  travelOverheadPct: number;
  /** Fixed time per layer change (z-hop, wipe, cooling minimum), seconds. */
  layerChangeSec: number;
  /** Fixed time for heating, homing, levelling (minutes). */
  startupMin: number;
}

export interface PrintTimeOutputs {
  valid: boolean;
  layers: number;
  volumetricFlowMm3S: number;
  extrusionSeconds: number;
  overheadSeconds: number;
  totalSeconds: number;
}

/**
 * time = extruded volume / (layer height × line width × speed)   [pure extrusion]
 *        × (1 + travel overhead %) + layers × layer-change time + start-up time.
 * Assumes the average speed is actually reached (real printers lose time to
 * acceleration on short moves, which the overhead % is meant to cover).
 */
export function estimatePrintTime(i: PrintTimeInputs): PrintTimeOutputs {
  const pos = (v: number) => Number.isFinite(v) && v > 0;
  if (!pos(i.extrudedVolumeCm3) || !pos(i.layerHeightMm) || !pos(i.lineWidthMm) || !pos(i.printSpeedMmS)) {
    return { valid: false, layers: 0, volumetricFlowMm3S: 0, extrusionSeconds: 0, overheadSeconds: 0, totalSeconds: 0 };
  }
  const flow = i.layerHeightMm * i.lineWidthMm * i.printSpeedMmS; // mm³/s
  const extrusionSeconds = (i.extrudedVolumeCm3 * 1000) / flow;
  const layers = pos(i.modelHeightMm) ? Math.ceil(i.modelHeightMm / i.layerHeightMm - 1e-9) : 0;
  const overheadSeconds =
    extrusionSeconds * Math.max(0, i.travelOverheadPct || 0) / 100 +
    layers * Math.max(0, i.layerChangeSec || 0) +
    Math.max(0, i.startupMin || 0) * 60;
  return {
    valid: true,
    layers,
    volumetricFlowMm3S: flow,
    extrusionSeconds,
    overheadSeconds,
    totalSeconds: extrusionSeconds + overheadSeconds
  };
}
