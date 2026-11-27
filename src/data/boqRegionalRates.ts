// Regional Reference Rate Profiles & Rate Configuration Defaults for Toolique BOQ Calculator
// IMPORTANT: Regional profiles are indicative editable reference baselines only — NOT verified live market quotes.

export type RegionalCityId =
  | 'delhi_ncr'
  | 'mumbai'
  | 'pune'
  | 'bengaluru'
  | 'hyderabad'
  | 'chennai'
  | 'kolkata'
  | 'jaipur'
  | 'lucknow'
  | 'ahmedabad'
  | 'custom';

export interface RegionalRateProfile {
  id: RegionalCityId;
  name: string;
  state: string;
  materialIndex: number;   // multiplier vs baseline (1.00 = baseline)
  labourIndex: number;     // multiplier vs baseline
  equipmentIndex: number;  // multiplier vs baseline
  transportIndex: number;  // multiplier vs baseline
  referenceRates: {
    cement: number;     // ₹ / 50kg bag
    steel: number;      // ₹ / kg
    sand: number;       // ₹ / cu ft
    aggregate: number;  // ₹ / cu ft
    bricks: number;     // ₹ / piece
  };
  source: string;
  lastUpdated: string;
  notes: string;
}

export const REGIONAL_RATE_PROFILES: RegionalRateProfile[] = [
  {
    id: 'delhi_ncr',
    name: 'Delhi NCR',
    state: 'Delhi / Haryana / UP',
    materialIndex: 1.0,
    labourIndex: 1.0,
    equipmentIndex: 1.0,
    transportIndex: 1.0,
    referenceRates: { cement: 420, steel: 68, sand: 65, aggregate: 70, bricks: 9 },
    source: 'Indicative CPWD DSR / NCR Trade Reference Baseline (Editable)',
    lastUpdated: '2026-11',
    notes: 'Baseline reference profile; verify local sand, brick, and RMC quotes before tendering.',
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    materialIndex: 1.14,
    labourIndex: 1.25,
    equipmentIndex: 1.15,
    transportIndex: 1.22,
    referenceRates: { cement: 445, steel: 71, sand: 88, aggregate: 78, bricks: 10.5 },
    source: 'Indicative MMR Trade Reference Baseline (Editable)',
    lastUpdated: '2026-11',
    notes: 'Reflects higher urban logistics, skilled labour, and crushed sand costs in MMR.',
  },
  {
    id: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    materialIndex: 1.04,
    labourIndex: 1.08,
    equipmentIndex: 1.05,
    transportIndex: 1.06,
    referenceRates: { cement: 425, steel: 69, sand: 74, aggregate: 68, bricks: 9.5 },
    source: 'Indicative Pune Regional Trade Reference Baseline (Editable)',
    lastUpdated: '2026-11',
    notes: 'Indicative baseline for Pune/PCMC; adjust for crushed sand vs river sand availability.',
  },
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    state: 'Karnataka',
    materialIndex: 1.06,
    labourIndex: 1.15,
    equipmentIndex: 1.08,
    transportIndex: 1.10,
    referenceRates: { cement: 435, steel: 70, sand: 72, aggregate: 66, bricks: 9.8 },
    source: 'Indicative Bengaluru Regional Trade Reference Baseline (Editable)',
    lastUpdated: '2026-11',
    notes: 'Indicative baseline; solid concrete/AAC blocks are commonly used alongside clay bricks.',
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    state: 'Telangana',
    materialIndex: 0.99,
    labourIndex: 1.04,
    equipmentIndex: 1.02,
    transportIndex: 1.02,
    referenceRates: { cement: 405, steel: 67, sand: 66, aggregate: 62, bricks: 8.8 },
    source: 'Indicative Hyderabad Regional Trade Reference Baseline (Editable)',
    lastUpdated: '2026-11',
    notes: 'Indicative baseline; adjust cement/aggregate rates for project distance from quarries.',
  },
  {
    id: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    materialIndex: 1.05,
    labourIndex: 1.10,
    equipmentIndex: 1.05,
    transportIndex: 1.08,
    referenceRates: { cement: 430, steel: 69, sand: 76, aggregate: 68, bricks: 9.5 },
    source: 'Indicative Chennai Regional Trade Reference Baseline (Editable)',
    lastUpdated: '2026-11',
    notes: 'Indicative baseline; coastal projects should check CRS/Fe-500D rebar rates separately.',
  },
  {
    id: 'kolkata',
    name: 'Kolkata',
    state: 'West Bengal',
    materialIndex: 0.97,
    labourIndex: 0.92,
    equipmentIndex: 0.96,
    transportIndex: 0.98,
    referenceRates: { cement: 410, steel: 66, sand: 58, aggregate: 64, bricks: 9.2 },
    source: 'Indicative Kolkata Regional Trade Reference Baseline (Editable)',
    lastUpdated: '2026-11',
    notes: 'Indicative baseline; verify piling/foundation costs for soft alluvial soil zones.',
  },
  {
    id: 'jaipur',
    name: 'Jaipur',
    state: 'Rajasthan',
    materialIndex: 0.94,
    labourIndex: 0.90,
    equipmentIndex: 0.95,
    transportIndex: 0.95,
    referenceRates: { cement: 395, steel: 67, sand: 54, aggregate: 56, bricks: 8.0 },
    source: 'Indicative Jaipur Regional Trade Reference Baseline (Editable)',
    lastUpdated: '2026-11',
    notes: 'Indicative baseline reflecting regional stone aggregate & brick supply.',
  },
  {
    id: 'lucknow',
    name: 'Lucknow',
    state: 'Uttar Pradesh',
    materialIndex: 0.93,
    labourIndex: 0.86,
    equipmentIndex: 0.92,
    transportIndex: 0.94,
    referenceRates: { cement: 400, steel: 67, sand: 56, aggregate: 62, bricks: 7.8 },
    source: 'Indicative Lucknow Regional Trade Reference Baseline (Editable)',
    lastUpdated: '2026-11',
    notes: 'Indicative baseline; confirm Morang sand and kiln brick rates locally.',
  },
  {
    id: 'ahmedabad',
    name: 'Ahmedabad',
    state: 'Gujarat',
    materialIndex: 0.96,
    labourIndex: 0.96,
    equipmentIndex: 0.98,
    transportIndex: 0.98,
    referenceRates: { cement: 405, steel: 67, sand: 58, aggregate: 60, bricks: 8.2 },
    source: 'Indicative Ahmedabad Regional Trade Reference Baseline (Editable)',
    lastUpdated: '2026-11',
    notes: 'Indicative baseline; fly ash bricks and AAC blocks are widely adopted in Gujarat.',
  },
  {
    id: 'custom',
    name: 'Other / Custom',
    state: 'User Defined',
    materialIndex: 1.0,
    labourIndex: 1.0,
    equipmentIndex: 1.0,
    transportIndex: 1.0,
    referenceRates: { cement: 420, steel: 68, sand: 65, aggregate: 70, bricks: 9 },
    source: 'User-Configured Custom Rates',
    lastUpdated: 'User Defined',
    notes: 'Customize material, labour, equipment, transport, wastage, overhead, profit, and GST below.',
  },
];

export interface GlobalRateConfig {
  regionId: RegionalCityId;
  materialMultiplier: number;
  labourMultiplier: number;
  equipmentMultiplier: number;
  transportPerUnitPct: number; // % of direct base or flat transport factor
  wastagePercent: number;
  overheadPercent: number;
  contractorProfitPercent: number;
  contingencyPercent: number;
  gstPercent: number;
}

export const DEFAULT_GLOBAL_RATE_CONFIG: GlobalRateConfig = {
  regionId: 'delhi_ncr',
  materialMultiplier: 1.0,
  labourMultiplier: 1.0,
  equipmentMultiplier: 1.0,
  transportPerUnitPct: 3.0,
  wastagePercent: 5.0,
  overheadPercent: 5.0,
  contractorProfitPercent: 10.0,
  contingencyPercent: 3.0,
  gstPercent: 18.0,
};
