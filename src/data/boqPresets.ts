// Categorized Project Presets & Configurable Structure Assumptions for Toolique BOQ Calculator
// All quantities derived from presets are preliminary estimates based on configurable assumptions,
// NOT certified construction estimates or structural designs.

export type PresetCategoryId =
  | 'residential'
  | 'commercial'
  | 'institutional'
  | 'industrial'
  | 'hospitality'
  | 'government'
  | 'other_civil';

export type SpecGrade = 'economic' | 'standard' | 'heavy';

export type BuildingConfiguration =
  | 'independent_house'
  | 'duplex_villa'
  | 'multi_storey_apartment'
  | 'commercial_complex'
  | 'institutional_campus'
  | 'industrial_shed_peb'
  | 'hospital_healthcare'
  | 'hospitality_public'
  | 'civil_infrastructure';

export type FoundationType =
  | 'isolated_footing'
  | 'combined_footing'
  | 'raft_foundation'
  | 'pile_foundation'
  | 'strip_footing';

export type StructuralSystem =
  | 'rcc_framed'
  | 'rcc_shear_wall'
  | 'load_bearing_masonry'
  | 'peb_steel_frame'
  | 'composite_steel_rcc'
  | 'civil_retaining_tank';

export type ConcreteGrade = 'M15' | 'M20' | 'M25' | 'M30' | 'M35';
export type SteelGrade = 'Fe415' | 'Fe500' | 'Fe500D' | 'Fe550D';
export type RoofType = 'rcc_flat_slab' | 'rcc_sloped_roof' | 'peb_metal_sheet' | 'truss_roofing' | 'open_civil_work';

export interface SpecAssumptions {
  grade: SpecGrade;
  label: string;
  badge: string;
  cementBagsPerSqFt: number;
  sandCftPerSqFt: number;
  aggregateCftPerSqFt: number;
  steelKgPerSqFt: number;
  bricksPerSqFt: number;
  defaultConcreteGrade: ConcreteGrade;
  defaultSteelGrade: SteelGrade;
  finishingFactor: number;
  mepFactor: number;
  description: string;
}

export const SPEC_MULTIPLIERS: Record<SpecGrade, SpecAssumptions> = {
  economic: {
    grade: 'economic',
    label: 'Economical / Low-Rise Frame',
    badge: 'Budget Friendly',
    cementBagsPerSqFt: 0.35,
    sandCftPerSqFt: 1.6,
    aggregateCftPerSqFt: 1.2,
    steelKgPerSqFt: 3.2,
    bricksPerSqFt: 10.0,
    defaultConcreteGrade: 'M20',
    defaultSteelGrade: 'Fe500',
    finishingFactor: 0.85,
    mepFactor: 0.8,
    description: 'Low-rise functional finishes, standard ceramic tiles, basic electrical & plumbing fixtures.',
  },
  standard: {
    grade: 'standard',
    label: 'Standard RCC Frame (IS 456)',
    badge: 'Recommended',
    cementBagsPerSqFt: 0.40,
    sandCftPerSqFt: 1.8,
    aggregateCftPerSqFt: 1.35,
    steelKgPerSqFt: 4.0,
    bricksPerSqFt: 11.2,
    defaultConcreteGrade: 'M20',
    defaultSteelGrade: 'Fe500D',
    finishingFactor: 1.0,
    mepFactor: 1.0,
    description: 'Standard IS 456 RCC frame, vitrified tiles, concealed CPVC & FRLS wiring, acrylic emulsion.',
  },
  heavy: {
    grade: 'heavy',
    label: 'Heavy Structural RCC',
    badge: 'High Strength',
    cementBagsPerSqFt: 0.48,
    sandCftPerSqFt: 2.1,
    aggregateCftPerSqFt: 1.55,
    steelKgPerSqFt: 4.8,
    bricksPerSqFt: 12.0,
    defaultConcreteGrade: 'M25',
    defaultSteelGrade: 'Fe550D',
    finishingFactor: 1.25,
    mepFactor: 1.25,
    description: 'Higher structural loads/spans, M25+ concrete, Fe550D steel, premium stone/granite & MEP specs.',
  },
};

export interface StructureParameters {
  plotAreaSqFt: number;
  footprintAreaSqFt: number;
  builtUpAreaSqFt: number;
  builtUpAreaManualOverride: boolean;
  floors: number;
  basementFloors: number;
  floorHeightFt: number;
  buildingConfig: BuildingConfiguration;
  foundationType: FoundationType;
  structuralSystem: StructuralSystem;
  spec: SpecGrade;
  externalWallThicknessIn: number;
  internalWallThicknessIn: number;
  concreteGrade: ConcreteGrade;
  steelGrade: SteelGrade;
  roofType: RoofType;
  // Editable consumption assumptions (loaded from spec & preset, overridable by user)
  cementBagsPerSqFt: number;
  sandCftPerSqFt: number;
  aggregateCftPerSqFt: number;
  steelKgPerSqFt: number;
  bricksPerSqFt: number;
}

export interface ProjectPreset {
  id: string;
  name: string;
  category: PresetCategoryId;
  tag: string;
  icon: string;
  desc: string;
  isQuickPopular?: boolean;
  // Core compatible fields
  area: number; // footprint area in sq ft
  floors: number;
  spec: SpecGrade;
  // Expanded parameters
  plotAreaSqFt: number;
  basementFloors: number;
  floorHeightFt: number;
  buildingConfig: BuildingConfiguration;
  foundationType: FoundationType;
  structuralSystem: StructuralSystem;
  externalWallThicknessIn: number;
  internalWallThicknessIn: number;
  concreteGrade: ConcreteGrade;
  steelGrade: SteelGrade;
  roofType: RoofType;
  // Optional building-type-specific consumption overrides (never assume identical steel/cement across all building types)
  steelKgPerSqFtOverride?: number;
  cementBagsPerSqFtOverride?: number;
  bricksPerSqFtOverride?: number;
  defaultCategories: string[];
  assumptionNote: string;
}

export const PRESET_CATEGORIES: Array<{ id: PresetCategoryId; label: string; shortLabel: string; icon: string }> = [
  { id: 'residential', label: 'A. Residential', shortLabel: 'Residential', icon: '🏠' },
  { id: 'commercial', label: 'B. Commercial', shortLabel: 'Commercial', icon: '🏢' },
  { id: 'institutional', label: 'C. Institutional Buildings', shortLabel: 'Institutional', icon: '🏫' },
  { id: 'industrial', label: 'D. Industrial', shortLabel: 'Industrial', icon: '🏭' },
  { id: 'hospitality', label: 'E. Hospitality & Recreation', shortLabel: 'Hospitality', icon: '🏨' },
  { id: 'government', label: 'F. Government & Public', shortLabel: 'Govt & Public', icon: '🏛️' },
  { id: 'other_civil', label: 'G. Other Civil Works', shortLabel: 'Civil Works', icon: '🧱' },
];

const RESIDENTIAL_CORE_CATS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '11', '12', '13', '19', '20'];
const RESIDENTIAL_FULL_CATS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '18', '19', '20'];
const APARTMENT_CATS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '16', '17', '18', '19', '20'];
const COMMERCIAL_CORE_CATS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '18', '20'];
const COMMERCIAL_HIGHRISE_CATS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '20'];
const INSTITUTIONAL_CATS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '18', '20'];
const HOSPITAL_CATS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '20'];
const INDUSTRIAL_CATS = ['01', '02', '03', '04', '05', '07', '08', '09', '11', '12', '13', '15', '16', '18', '20'];
const HOSPITALITY_CATS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20'];
const CIVIL_STRUCTURE_CATS = ['01', '02', '03', '04', '05', '06', '18', '20'];

interface PresetSeed {
  id: string;
  name: string;
  category: PresetCategoryId;
  tag: string;
  icon: string;
  area: number;
  floors: number;
  spec: SpecGrade;
  plotAreaSqFt?: number;
  basementFloors?: number;
  floorHeightFt?: number;
  buildingConfig?: BuildingConfiguration;
  foundationType?: FoundationType;
  structuralSystem?: StructuralSystem;
  externalWallThicknessIn?: number;
  internalWallThicknessIn?: number;
  concreteGrade?: ConcreteGrade;
  steelGrade?: SteelGrade;
  roofType?: RoofType;
  steelKgPerSqFtOverride?: number;
  cementBagsPerSqFtOverride?: number;
  bricksPerSqFtOverride?: number;
  defaultCategories?: string[];
  isQuickPopular?: boolean;
  desc?: string;
  assumptionNote?: string;
}

function buildPreset(seed: PresetSeed): ProjectPreset {
  const specDefaults = SPEC_MULTIPLIERS[seed.spec];
  const totalBuilt = seed.area * seed.floors + (seed.basementFloors || 0) * seed.area;
  const floorLabel = seed.floors === 1 ? 'Ground only' : `G+${seed.floors - 1}`;

  let defaultConfig: BuildingConfiguration = 'independent_house';
  const defaultFoundation: FoundationType = seed.floors >= 4 ? 'raft_foundation' : 'isolated_footing';
  let defaultSystem: StructuralSystem = 'rcc_framed';
  let defaultCategories = RESIDENTIAL_CORE_CATS;
  let defaultFloorHeight = 10;

  if (seed.category === 'commercial') {
    defaultConfig = 'commercial_complex';
    defaultCategories = seed.floors >= 3 ? COMMERCIAL_HIGHRISE_CATS : COMMERCIAL_CORE_CATS;
    defaultFloorHeight = 11.5;
  } else if (seed.category === 'institutional') {
    defaultConfig = seed.id.includes('hospital') || seed.id.includes('clinic') || seed.id.includes('diagnostic')
      ? 'hospital_healthcare'
      : 'institutional_campus';
    defaultCategories = defaultConfig === 'hospital_healthcare' ? HOSPITAL_CATS : INSTITUTIONAL_CATS;
    defaultFloorHeight = 11;
  } else if (seed.category === 'industrial') {
    defaultConfig = 'industrial_shed_peb';
    defaultSystem = seed.id.includes('shed') || seed.id.includes('peb') || seed.id.includes('warehouse') || seed.id.includes('logistics')
      ? 'peb_steel_frame'
      : 'composite_steel_rcc';
    defaultCategories = INDUSTRIAL_CATS;
    defaultFloorHeight = 18;
  } else if (seed.category === 'hospitality') {
    defaultConfig = 'hospitality_public';
    defaultCategories = HOSPITALITY_CATS;
    defaultFloorHeight = 11;
  } else if (seed.category === 'government') {
    defaultConfig = 'hospitality_public';
    defaultCategories = INSTITUTIONAL_CATS;
    defaultFloorHeight = 11;
  } else if (seed.category === 'other_civil') {
    defaultConfig = 'civil_infrastructure';
    defaultSystem = 'civil_retaining_tank';
    defaultCategories = CIVIL_STRUCTURE_CATS;
    defaultFloorHeight = 10;
  }

  return {
    id: seed.id,
    name: seed.name,
    category: seed.category,
    tag: seed.tag,
    icon: seed.icon,
    isQuickPopular: seed.isQuickPopular,
    desc: seed.desc || `${totalBuilt.toLocaleString()} sq ft total • ${floorLabel}`,
    area: seed.area,
    floors: seed.floors,
    spec: seed.spec,
    plotAreaSqFt: seed.plotAreaSqFt ?? Math.round(seed.area * 1.35),
    basementFloors: seed.basementFloors ?? 0,
    floorHeightFt: seed.floorHeightFt ?? defaultFloorHeight,
    buildingConfig: seed.buildingConfig ?? defaultConfig,
    foundationType: seed.foundationType ?? defaultFoundation,
    structuralSystem: seed.structuralSystem ?? defaultSystem,
    externalWallThicknessIn: seed.externalWallThicknessIn ?? 9,
    internalWallThicknessIn: seed.internalWallThicknessIn ?? 4.5,
    concreteGrade: seed.concreteGrade ?? specDefaults.defaultConcreteGrade,
    steelGrade: seed.steelGrade ?? specDefaults.defaultSteelGrade,
    roofType: seed.roofType ?? (defaultSystem === 'peb_steel_frame' ? 'peb_metal_sheet' : 'rcc_flat_slab'),
    steelKgPerSqFtOverride: seed.steelKgPerSqFtOverride,
    cementBagsPerSqFtOverride: seed.cementBagsPerSqFtOverride,
    bricksPerSqFtOverride: seed.bricksPerSqFtOverride,
    defaultCategories: seed.defaultCategories ?? defaultCategories,
    assumptionNote:
      seed.assumptionNote ||
      `Preliminary ${seed.category.replace('_', ' ')} estimate assuming ${seed.concreteGrade ?? specDefaults.defaultConcreteGrade} concrete, ${seed.steelGrade ?? specDefaults.defaultSteelGrade} steel, and ${seed.foundationType ?? defaultFoundation}. Subject to structural design verification.`,
  };
}

export const PROJECT_PRESETS: ProjectPreset[] = [
  // ── A. RESIDENTIAL ─────────────────────────────────────────────
  buildPreset({ id: '1bhk', name: '1 BHK Flat', category: 'residential', tag: 'Compact', icon: '🏡', area: 600, floors: 1, spec: 'standard', plotAreaSqFt: 850, isQuickPopular: true, desc: '600 sq ft • Ground only' }),
  buildPreset({ id: '2bhk', name: '2 BHK Independent House', category: 'residential', tag: 'Popular', icon: '🏠', area: 1200, floors: 1, spec: 'standard', plotAreaSqFt: 1500, isQuickPopular: true, desc: '1,200 sq ft • 1 Floor' }),
  buildPreset({ id: '2bhk-duplex', name: '2 BHK Duplex (G+1)', category: 'residential', tag: 'Duplex', icon: '🏘️', area: 750, floors: 2, spec: 'standard', plotAreaSqFt: 1100, buildingConfig: 'duplex_villa' }),
  buildPreset({ id: '3bhk-ind', name: '3 BHK Independent House', category: 'residential', tag: 'Spacious', icon: '🏠', area: 1600, floors: 1, spec: 'standard', plotAreaSqFt: 2200, defaultCategories: RESIDENTIAL_FULL_CATS }),
  buildPreset({ id: '3bhk-duplex', name: '3 BHK Duplex', category: 'residential', tag: 'Family', icon: '🏢', area: 900, floors: 2, spec: 'standard', plotAreaSqFt: 1350, buildingConfig: 'duplex_villa', isQuickPopular: true, desc: '1,800 sq ft total • G+1', defaultCategories: RESIDENTIAL_FULL_CATS }),
  buildPreset({ id: '4bhk-triplex', name: '4 BHK Triplex', category: 'residential', tag: 'Triplex', icon: '🏰', area: 1100, floors: 3, spec: 'heavy', plotAreaSqFt: 1650, buildingConfig: 'duplex_villa', concreteGrade: 'M25', defaultCategories: RESIDENTIAL_FULL_CATS }),
  buildPreset({ id: 'villa', name: 'Luxury Villa', category: 'residential', tag: 'Heavy Spec', icon: '🏛️', area: 1600, floors: 2, spec: 'heavy', plotAreaSqFt: 3000, buildingConfig: 'duplex_villa', isQuickPopular: true, desc: '3,200 sq ft total • High Spec', defaultCategories: HOSPITALITY_CATS }),
  buildPreset({ id: 'row-house', name: 'Row House', category: 'residential', tag: 'Cluster', icon: '🏘️', area: 850, floors: 2, spec: 'standard', plotAreaSqFt: 1150, buildingConfig: 'duplex_villa' }),
  buildPreset({ id: 'g2-triple', name: 'Apartment Building', category: 'residential', tag: 'Multi-Floor', icon: '🏬', area: 800, floors: 3, spec: 'standard', plotAreaSqFt: 1200, buildingConfig: 'multi_storey_apartment', isQuickPopular: true, desc: '2,400 sq ft total • G+2', defaultCategories: APARTMENT_CATS }),
  buildPreset({ id: 'affordable-housing', name: 'Affordable Housing', category: 'residential', tag: 'Economic', icon: '🏢', area: 2400, floors: 4, spec: 'economic', plotAreaSqFt: 3600, buildingConfig: 'multi_storey_apartment', concreteGrade: 'M25', defaultCategories: APARTMENT_CATS }),
  buildPreset({ id: 'studio-apt', name: 'Studio Apartment', category: 'residential', tag: 'Micro', icon: '🛋️', area: 420, floors: 1, spec: 'standard', plotAreaSqFt: 650 }),
  buildPreset({ id: 'hostel-bldg', name: 'Hostel Building', category: 'residential', tag: 'Multi-Room', icon: '🛏️', area: 3000, floors: 4, spec: 'standard', plotAreaSqFt: 4800, buildingConfig: 'multi_storey_apartment', foundationType: 'raft_foundation', concreteGrade: 'M25', defaultCategories: APARTMENT_CATS }),
  buildPreset({ id: 'staff-quarters', name: 'Staff Quarters', category: 'residential', tag: 'Utility', icon: '🏠', area: 1800, floors: 2, spec: 'economic', plotAreaSqFt: 2800 }),

  // ── B. COMMERCIAL ──────────────────────────────────────────────
  buildPreset({ id: 'small-comm', name: 'Small Commercial Building', category: 'commercial', tag: 'Retail', icon: '🏪', area: 1000, floors: 2, spec: 'standard', plotAreaSqFt: 1400, defaultCategories: COMMERCIAL_CORE_CATS }),
  buildPreset({ id: 'commercial', name: 'Commercial Building (G+2)', category: 'commercial', tag: 'High Load', icon: '🏗️', area: 1250, floors: 3, spec: 'heavy', plotAreaSqFt: 2000, isQuickPopular: true, desc: '3,750 sq ft total • G+2', concreteGrade: 'M25', steelKgPerSqFtOverride: 5.0, defaultCategories: COMMERCIAL_HIGHRISE_CATS }),
  buildPreset({ id: 'office-bldg', name: 'Office Building', category: 'commercial', tag: 'Workspace', icon: '🏢', area: 3500, floors: 4, spec: 'heavy', plotAreaSqFt: 5500, basementFloors: 1, foundationType: 'raft_foundation', concreteGrade: 'M25', steelKgPerSqFtOverride: 5.2 }),
  buildPreset({ id: 'corp-office', name: 'Corporate Office', category: 'commercial', tag: 'Grade A', icon: '🏙️', area: 6000, floors: 6, spec: 'heavy', plotAreaSqFt: 9500, basementFloors: 1, foundationType: 'raft_foundation', structuralSystem: 'rcc_shear_wall', concreteGrade: 'M30', steelKgPerSqFtOverride: 5.8 }),
  buildPreset({ id: 'it-park', name: 'IT Office / IT Park', category: 'commercial', tag: 'Tech Campus', icon: '💻', area: 12000, floors: 6, spec: 'heavy', plotAreaSqFt: 20000, basementFloors: 2, foundationType: 'pile_foundation', structuralSystem: 'rcc_shear_wall', concreteGrade: 'M30', steelKgPerSqFtOverride: 6.0 }),
  buildPreset({ id: 'shopping-mall', name: 'Shopping Mall', category: 'commercial', tag: 'Wide Span', icon: '🛍️', area: 15000, floors: 4, spec: 'heavy', plotAreaSqFt: 24000, basementFloors: 2, floorHeightFt: 14, foundationType: 'pile_foundation', concreteGrade: 'M30', steelKgPerSqFtOverride: 6.2 }),
  buildPreset({ id: 'retail-showroom', name: 'Retail Showroom', category: 'commercial', tag: 'Display', icon: '🏬', area: 2500, floors: 2, spec: 'heavy', plotAreaSqFt: 3500, floorHeightFt: 13 }),
  buildPreset({ id: 'comm-complex', name: 'Commercial Complex', category: 'commercial', tag: 'Multi-Unit', icon: '🏬', area: 4500, floors: 4, spec: 'heavy', plotAreaSqFt: 7000, basementFloors: 1, foundationType: 'raft_foundation', concreteGrade: 'M25' }),
  buildPreset({ id: 'restaurant', name: 'Restaurant', category: 'commercial', tag: 'F&B', icon: '🍽️', area: 2200, floors: 1, spec: 'standard', plotAreaSqFt: 3200, floorHeightFt: 12, defaultCategories: [...COMMERCIAL_CORE_CATS, '19'] }),
  buildPreset({ id: 'comm-hotel', name: 'Hotel', category: 'commercial', tag: 'Hospitality', icon: '🏨', area: 4000, floors: 5, spec: 'heavy', plotAreaSqFt: 6500, basementFloors: 1, foundationType: 'raft_foundation', concreteGrade: 'M25', defaultCategories: HOSPITALITY_CATS }),
  buildPreset({ id: 'multiplex', name: 'Multiplex', category: 'commercial', tag: 'Long Span', icon: '🎬', area: 10000, floors: 3, spec: 'heavy', plotAreaSqFt: 16000, basementFloors: 1, floorHeightFt: 18, structuralSystem: 'composite_steel_rcc', concreteGrade: 'M30', steelKgPerSqFtOverride: 6.4 }),
  buildPreset({ id: 'banquet-hall', name: 'Banquet Hall', category: 'commercial', tag: 'Column-Free', icon: '🎊', area: 6000, floors: 2, spec: 'heavy', plotAreaSqFt: 10000, floorHeightFt: 16, structuralSystem: 'composite_steel_rcc', concreteGrade: 'M25' }),
  buildPreset({ id: 'convention-centre', name: 'Convention Centre', category: 'commercial', tag: 'Mega Span', icon: '🏛️', area: 18000, floors: 2, spec: 'heavy', plotAreaSqFt: 30000, basementFloors: 1, floorHeightFt: 20, structuralSystem: 'composite_steel_rcc', concreteGrade: 'M30', steelKgPerSqFtOverride: 6.5 }),
  buildPreset({ id: 'mixed-use', name: 'Mixed-Use Building', category: 'commercial', tag: 'Retail+Res', icon: '🏙️', area: 3500, floors: 5, spec: 'heavy', plotAreaSqFt: 5500, basementFloors: 1, foundationType: 'raft_foundation', concreteGrade: 'M25', defaultCategories: HOSPITALITY_CATS }),

  // ── C. INSTITUTIONAL BUILDINGS ─────────────────────────────────
  buildPreset({ id: 'primary-school', name: 'Primary School', category: 'institutional', tag: 'Education', icon: '🎒', area: 3500, floors: 2, spec: 'standard', plotAreaSqFt: 7500 }),
  buildPreset({ id: 'secondary-school', name: 'Secondary School', category: 'institutional', tag: 'Education', icon: '🏫', area: 6000, floors: 3, spec: 'standard', plotAreaSqFt: 12000 }),
  buildPreset({ id: 'higher-sec-school', name: 'Higher Secondary School', category: 'institutional', tag: 'Campus', icon: '🏫', area: 8000, floors: 3, spec: 'standard', plotAreaSqFt: 16000 }),
  buildPreset({ id: 'college-bldg', name: 'College Building', category: 'institutional', tag: 'Academic', icon: '🎓', area: 10000, floors: 4, spec: 'heavy', plotAreaSqFt: 20000, concreteGrade: 'M25', defaultCategories: HOSPITAL_CATS }),
  buildPreset({ id: 'engg-college', name: 'Engineering College', category: 'institutional', tag: 'Labs+Halls', icon: '⚙️', area: 15000, floors: 4, spec: 'heavy', plotAreaSqFt: 30000, concreteGrade: 'M25', defaultCategories: HOSPITAL_CATS }),
  buildPreset({ id: 'university-campus', name: 'University Campus', category: 'institutional', tag: 'Multi-Block', icon: '🏛️', area: 25000, floors: 4, spec: 'heavy', plotAreaSqFt: 55000, foundationType: 'raft_foundation', concreteGrade: 'M30', defaultCategories: HOSPITAL_CATS }),
  buildPreset({ id: 'medical-college', name: 'Medical College', category: 'institutional', tag: 'Specialized', icon: '🩺', area: 20000, floors: 5, spec: 'heavy', plotAreaSqFt: 40000, basementFloors: 1, foundationType: 'raft_foundation', concreteGrade: 'M30', defaultCategories: HOSPITAL_CATS }),
  buildPreset({ id: 'general-hospital', name: 'General Hospital', category: 'institutional', tag: 'Healthcare', icon: '🏥', area: 8000, floors: 4, spec: 'heavy', plotAreaSqFt: 14000, basementFloors: 1, floorHeightFt: 12, foundationType: 'raft_foundation', concreteGrade: 'M25', steelKgPerSqFtOverride: 5.3, defaultCategories: HOSPITAL_CATS }),
  buildPreset({ id: 'multi-spec-hospital', name: 'Multi-Speciality Hospital', category: 'institutional', tag: 'Critical MEP', icon: '🏥', area: 16000, floors: 6, spec: 'heavy', plotAreaSqFt: 28000, basementFloors: 2, floorHeightFt: 12.5, foundationType: 'pile_foundation', structuralSystem: 'rcc_shear_wall', concreteGrade: 'M30', steelKgPerSqFtOverride: 6.0, defaultCategories: HOSPITAL_CATS }),
  buildPreset({ id: 'clinic', name: 'Clinic', category: 'institutional', tag: 'OPD', icon: '🩺', area: 1500, floors: 1, spec: 'standard', plotAreaSqFt: 2200, floorHeightFt: 10.5 }),
  buildPreset({ id: 'diagnostic-centre', name: 'Diagnostic Centre', category: 'institutional', tag: 'Imaging', icon: '🔬', area: 3000, floors: 2, spec: 'heavy', plotAreaSqFt: 4500, floorHeightFt: 11.5, concreteGrade: 'M25' }),
  buildPreset({ id: 'lab-building', name: 'Laboratory Building', category: 'institutional', tag: 'R&D', icon: '🧪', area: 4500, floors: 3, spec: 'heavy', plotAreaSqFt: 7500, floorHeightFt: 12, concreteGrade: 'M25' }),
  buildPreset({ id: 'library', name: 'Library', category: 'institutional', tag: 'High Live Load', icon: '📚', area: 4000, floors: 2, spec: 'heavy', plotAreaSqFt: 6500, floorHeightFt: 12, concreteGrade: 'M25', steelKgPerSqFtOverride: 5.2 }),
  buildPreset({ id: 'auditorium', name: 'Auditorium', category: 'institutional', tag: 'Acoustic', icon: '🎭', area: 7500, floors: 1, spec: 'heavy', plotAreaSqFt: 14000, floorHeightFt: 22, structuralSystem: 'composite_steel_rcc', concreteGrade: 'M25', steelKgPerSqFtOverride: 5.6 }),
  buildPreset({ id: 'inst-govt-office', name: 'Government Office', category: 'institutional', tag: 'Admin', icon: '🏛️', area: 5000, floors: 3, spec: 'standard', plotAreaSqFt: 9000 }),
  buildPreset({ id: 'training-institute', name: 'Training Institute', category: 'institutional', tag: 'Skill Hub', icon: '🎓', area: 4500, floors: 3, spec: 'standard', plotAreaSqFt: 8000 }),
  buildPreset({ id: 'community-centre', name: 'Community Centre', category: 'institutional', tag: 'Civic', icon: '🤝', area: 3500, floors: 2, spec: 'standard', plotAreaSqFt: 6500 }),
  buildPreset({ id: 'police-station', name: 'Police Station', category: 'institutional', tag: 'Civic', icon: '🚔', area: 3000, floors: 2, spec: 'heavy', plotAreaSqFt: 6000, concreteGrade: 'M25' }),
  buildPreset({ id: 'court-building', name: 'Court Building', category: 'institutional', tag: 'Judicial', icon: '⚖️', area: 8500, floors: 3, spec: 'heavy', plotAreaSqFt: 16000, floorHeightFt: 12.5, concreteGrade: 'M25' }),

  // ── D. INDUSTRIAL ──────────────────────────────────────────────
  buildPreset({ id: 'industrial-shed', name: 'Industrial Shed', category: 'industrial', tag: 'PEB', icon: '🏭', area: 10000, floors: 1, spec: 'standard', plotAreaSqFt: 18000, floorHeightFt: 22, structuralSystem: 'peb_steel_frame', roofType: 'peb_metal_sheet', steelKgPerSqFtOverride: 5.5, cementBagsPerSqFtOverride: 0.24, bricksPerSqFtOverride: 4.5 }),
  buildPreset({ id: 'peb-structure', name: 'PEB Structure', category: 'industrial', tag: 'Pre-Engineered', icon: '🏗️', area: 15000, floors: 1, spec: 'heavy', plotAreaSqFt: 25000, floorHeightFt: 26, structuralSystem: 'peb_steel_frame', roofType: 'peb_metal_sheet', steelKgPerSqFtOverride: 6.2, cementBagsPerSqFtOverride: 0.25, bricksPerSqFtOverride: 4.0 }),
  buildPreset({ id: 'mfg-factory', name: 'Manufacturing Factory', category: 'industrial', tag: 'Heavy Slab', icon: '🏭', area: 18000, floors: 1, spec: 'heavy', plotAreaSqFt: 32000, floorHeightFt: 24, concreteGrade: 'M25', steelKgPerSqFtOverride: 5.8, cementBagsPerSqFtOverride: 0.34 }),
  buildPreset({ id: 'warehouse', name: 'Warehouse', category: 'industrial', tag: 'Storage', icon: '📦', area: 20000, floors: 1, spec: 'standard', plotAreaSqFt: 35000, floorHeightFt: 28, structuralSystem: 'peb_steel_frame', roofType: 'peb_metal_sheet', steelKgPerSqFtOverride: 5.2, cementBagsPerSqFtOverride: 0.26, bricksPerSqFtOverride: 3.5 }),
  buildPreset({ id: 'logistics-centre', name: 'Logistics Centre', category: 'industrial', tag: 'Dock Bays', icon: '🚛', area: 30000, floors: 1, spec: 'heavy', plotAreaSqFt: 55000, floorHeightFt: 30, structuralSystem: 'peb_steel_frame', roofType: 'peb_metal_sheet', steelKgPerSqFtOverride: 5.8, cementBagsPerSqFtOverride: 0.28, bricksPerSqFtOverride: 3.5 }),
  buildPreset({ id: 'cold-storage', name: 'Cold Storage', category: 'industrial', tag: 'Insulated', icon: '❄️', area: 8000, floors: 1, spec: 'heavy', plotAreaSqFt: 14000, floorHeightFt: 24, structuralSystem: 'peb_steel_frame', roofType: 'peb_metal_sheet', steelKgPerSqFtOverride: 5.4, cementBagsPerSqFtOverride: 0.30 }),
  buildPreset({ id: 'workshop', name: 'Workshop', category: 'industrial', tag: 'Utility', icon: '🔧', area: 3500, floors: 1, spec: 'economic', plotAreaSqFt: 6000, floorHeightFt: 16, structuralSystem: 'peb_steel_frame', roofType: 'truss_roofing', steelKgPerSqFtOverride: 3.8, cementBagsPerSqFtOverride: 0.25 }),
  buildPreset({ id: 'food-processing', name: 'Food Processing Unit', category: 'industrial', tag: 'Hygienic', icon: '🌾', area: 9000, floors: 1, spec: 'heavy', plotAreaSqFt: 15000, floorHeightFt: 18, concreteGrade: 'M25' }),
  buildPreset({ id: 'pharma-factory', name: 'Pharmaceutical Factory', category: 'industrial', tag: 'Cleanroom', icon: '💊', area: 14000, floors: 2, spec: 'heavy', plotAreaSqFt: 24000, floorHeightFt: 14, concreteGrade: 'M25', defaultCategories: HOSPITAL_CATS }),
  buildPreset({ id: 'textile-factory', name: 'Textile Factory', category: 'industrial', tag: 'Mill', icon: '🧵', area: 16000, floors: 1, spec: 'standard', plotAreaSqFt: 26000, floorHeightFt: 20, structuralSystem: 'peb_steel_frame', roofType: 'peb_metal_sheet' }),

  // ── E. HOSPITALITY & RECREATION ────────────────────────────────
  buildPreset({ id: 'hosp-hotel', name: 'Hotel', category: 'hospitality', tag: 'Boutique', icon: '🏨', area: 4500, floors: 4, spec: 'heavy', plotAreaSqFt: 7500, basementFloors: 1, foundationType: 'raft_foundation', concreteGrade: 'M25' }),
  buildPreset({ id: 'resort', name: 'Resort', category: 'hospitality', tag: 'Leisure', icon: '🌴', area: 6000, floors: 2, spec: 'heavy', plotAreaSqFt: 25000, roofType: 'rcc_sloped_roof' }),
  buildPreset({ id: 'guest-house', name: 'Guest House', category: 'hospitality', tag: 'Stay', icon: '🏡', area: 2200, floors: 2, spec: 'standard', plotAreaSqFt: 3800 }),
  buildPreset({ id: 'marriage-hall', name: 'Marriage Hall', category: 'hospitality', tag: 'Event', icon: '💐', area: 7500, floors: 2, spec: 'heavy', plotAreaSqFt: 15000, floorHeightFt: 16, structuralSystem: 'composite_steel_rcc' }),
  buildPreset({ id: 'clubhouse', name: 'Clubhouse', category: 'hospitality', tag: 'Amenity', icon: '🥂', area: 5000, floors: 2, spec: 'heavy', plotAreaSqFt: 10000, floorHeightFt: 12 }),
  buildPreset({ id: 'gymnasium', name: 'Gymnasium', category: 'hospitality', tag: 'Fitness', icon: '🏋️', area: 3000, floors: 1, spec: 'standard', plotAreaSqFt: 4500, floorHeightFt: 14 }),
  buildPreset({ id: 'sports-complex', name: 'Sports Complex', category: 'hospitality', tag: 'Multi-Sport', icon: '🏟️', area: 18000, floors: 2, spec: 'heavy', plotAreaSqFt: 45000, floorHeightFt: 24, structuralSystem: 'composite_steel_rcc', concreteGrade: 'M25' }),
  buildPreset({ id: 'indoor-stadium', name: 'Indoor Stadium', category: 'hospitality', tag: 'Clear Span', icon: '🏸', area: 25000, floors: 1, spec: 'heavy', plotAreaSqFt: 45000, floorHeightFt: 32, structuralSystem: 'composite_steel_rcc', roofType: 'truss_roofing', concreteGrade: 'M30', steelKgPerSqFtOverride: 6.8 }),
  buildPreset({ id: 'swimming-pool-complex', name: 'Swimming Pool Complex', category: 'hospitality', tag: 'Aquatic', icon: '🏊', area: 6500, floors: 1, spec: 'heavy', plotAreaSqFt: 12000, concreteGrade: 'M30', steelKgPerSqFtOverride: 5.5 }),

  // ── F. GOVERNMENT & PUBLIC BUILDINGS ───────────────────────────
  buildPreset({ id: 'govt-office', name: 'Government Office', category: 'government', tag: 'Public Admin', icon: '🏛️', area: 6000, floors: 3, spec: 'standard', plotAreaSqFt: 12000 }),
  buildPreset({ id: 'municipal-bldg', name: 'Municipal Building', category: 'government', tag: 'Civic HQ', icon: '🏢', area: 8000, floors: 3, spec: 'heavy', plotAreaSqFt: 15000, concreteGrade: 'M25' }),
  buildPreset({ id: 'fire-station', name: 'Fire Station', category: 'government', tag: 'Emergency', icon: '🚒', area: 4500, floors: 2, spec: 'heavy', plotAreaSqFt: 9500, floorHeightFt: 15, concreteGrade: 'M25' }),
  buildPreset({ id: 'bus-terminal', name: 'Bus Terminal', category: 'government', tag: 'Transit', icon: '🚌', area: 12000, floors: 2, spec: 'heavy', plotAreaSqFt: 30000, floorHeightFt: 16, structuralSystem: 'composite_steel_rcc', concreteGrade: 'M25' }),
  buildPreset({ id: 'railway-station', name: 'Railway Station', category: 'government', tag: 'Concourse', icon: '🚆', area: 20000, floors: 2, spec: 'heavy', plotAreaSqFt: 45000, floorHeightFt: 18, structuralSystem: 'composite_steel_rcc', concreteGrade: 'M30', steelKgPerSqFtOverride: 5.8 }),
  buildPreset({ id: 'airport-terminal', name: 'Airport Terminal', category: 'government', tag: 'Aviation', icon: '✈️', area: 40000, floors: 2, spec: 'heavy', plotAreaSqFt: 85000, basementFloors: 1, floorHeightFt: 24, foundationType: 'pile_foundation', structuralSystem: 'composite_steel_rcc', concreteGrade: 'M35', steelKgPerSqFtOverride: 6.8, defaultCategories: HOSPITAL_CATS }),
  buildPreset({ id: 'public-library', name: 'Public Library', category: 'government', tag: 'Civic', icon: '📖', area: 4500, floors: 2, spec: 'standard', plotAreaSqFt: 8000, floorHeightFt: 12 }),
  buildPreset({ id: 'public-toilet', name: 'Public Toilet Complex', category: 'government', tag: 'Sanitation', icon: '🚻', area: 600, floors: 1, spec: 'standard', plotAreaSqFt: 1000, defaultCategories: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '11', '12', '13', '18', '20'] }),
  buildPreset({ id: 'community-hall', name: 'Community Hall', category: 'government', tag: 'Public Hall', icon: '🏛️', area: 4000, floors: 1, spec: 'standard', plotAreaSqFt: 8000, floorHeightFt: 15 }),

  // ── G. OTHER CIVIL WORKS ───────────────────────────────────────
  buildPreset({ id: 'boundary-wall', name: 'Boundary Wall', category: 'other_civil', tag: 'Perimeter', icon: '🧱', area: 800, floors: 1, spec: 'economic', plotAreaSqFt: 5000, floorHeightFt: 7, foundationType: 'strip_footing', structuralSystem: 'load_bearing_masonry', roofType: 'open_civil_work', steelKgPerSqFtOverride: 1.2, cementBagsPerSqFtOverride: 0.22, bricksPerSqFtOverride: 14.0, defaultCategories: ['01', '02', '04', '05', '09', '18', '20'], desc: '~800 sq ft elevation • Strip footing' }),
  buildPreset({ id: 'compound-wall', name: 'Compound Wall', category: 'other_civil', tag: 'RCC+Brick', icon: '🧱', area: 1000, floors: 1, spec: 'standard', plotAreaSqFt: 6000, floorHeightFt: 7, foundationType: 'isolated_footing', roofType: 'open_civil_work', steelKgPerSqFtOverride: 1.6, cementBagsPerSqFtOverride: 0.25, bricksPerSqFtOverride: 14.0, defaultCategories: ['01', '02', '03', '04', '05', '09', '18', '20'] }),
  buildPreset({ id: 'retaining-wall', name: 'Retaining Wall', category: 'other_civil', tag: 'Earth Thrust', icon: '🪨', area: 1200, floors: 1, spec: 'heavy', plotAreaSqFt: 2500, floorHeightFt: 12, foundationType: 'raft_foundation', structuralSystem: 'rcc_shear_wall', concreteGrade: 'M25', roofType: 'open_civil_work', steelKgPerSqFtOverride: 5.5, cementBagsPerSqFtOverride: 0.55, bricksPerSqFtOverride: 0, defaultCategories: ['01', '02', '03', '06', '12', '20'] }),
  buildPreset({ id: 'basement-struct', name: 'Basement', category: 'other_civil', tag: 'Substructure', icon: '🕳️', area: 3000, floors: 1, spec: 'heavy', plotAreaSqFt: 4000, basementFloors: 1, floorHeightFt: 11, foundationType: 'raft_foundation', structuralSystem: 'rcc_shear_wall', concreteGrade: 'M25', steelKgPerSqFtOverride: 5.4, defaultCategories: ['01', '02', '03', '06', '12', '13', '15', '16', '20'] }),
  buildPreset({ id: 'parking-struct', name: 'Parking Structure', category: 'other_civil', tag: 'MLCP', icon: '🅿️', area: 6000, floors: 3, spec: 'heavy', plotAreaSqFt: 8500, floorHeightFt: 10, foundationType: 'raft_foundation', concreteGrade: 'M25', bricksPerSqFtOverride: 2.5, defaultCategories: ['01', '02', '03', '06', '07', '09', '12', '13', '16', '18', '20'] }),
  buildPreset({ id: 'ug-water-tank', name: 'Underground Water Tank', category: 'other_civil', tag: 'IS 3370', icon: '💧', area: 500, floors: 1, spec: 'heavy', plotAreaSqFt: 800, floorHeightFt: 10, foundationType: 'raft_foundation', structuralSystem: 'rcc_shear_wall', concreteGrade: 'M30', steelKgPerSqFtOverride: 5.8, cementBagsPerSqFtOverride: 0.62, bricksPerSqFtOverride: 0, defaultCategories: ['01', '02', '03', '05', '06', '11', '20'] }),
  buildPreset({ id: 'oh-water-tank', name: 'Overhead Water Tank', category: 'other_civil', tag: 'Elevated', icon: '🚰', area: 400, floors: 1, spec: 'heavy', plotAreaSqFt: 800, floorHeightFt: 35, foundationType: 'raft_foundation', concreteGrade: 'M30', steelKgPerSqFtOverride: 6.4, cementBagsPerSqFtOverride: 0.68, bricksPerSqFtOverride: 0, defaultCategories: ['01', '02', '03', '05', '06', '09', '11', '20'] }),
  buildPreset({ id: 'swimming-pool', name: 'Swimming Pool', category: 'other_civil', tag: 'Watertight', icon: '🏊', area: 800, floors: 1, spec: 'heavy', plotAreaSqFt: 1800, floorHeightFt: 6, foundationType: 'raft_foundation', concreteGrade: 'M30', roofType: 'open_civil_work', steelKgPerSqFtOverride: 5.5, cementBagsPerSqFtOverride: 0.58, bricksPerSqFtOverride: 0, defaultCategories: ['01', '02', '03', '06', '07', '11', '12', '13', '18', '20'] }),
  buildPreset({ id: 'septic-tank', name: 'Septic Tank', category: 'other_civil', tag: 'Sanitary', icon: '🛢️', area: 250, floors: 1, spec: 'standard', plotAreaSqFt: 450, floorHeightFt: 7, foundationType: 'raft_foundation', concreteGrade: 'M25', bricksPerSqFtOverride: 8, defaultCategories: ['01', '02', '03', '04', '05', '06', '12', '20'] }),
  buildPreset({ id: 'stp-building', name: 'STP Building', category: 'other_civil', tag: 'Treatment', icon: '♻️', area: 1800, floors: 1, spec: 'heavy', plotAreaSqFt: 3500, floorHeightFt: 12, foundationType: 'raft_foundation', concreteGrade: 'M30', steelKgPerSqFtOverride: 5.2, defaultCategories: ['01', '02', '03', '04', '05', '06', '11', '12', '13', '18', '20'] }),
  buildPreset({ id: 'pump-house', name: 'Pump House', category: 'other_civil', tag: 'Utility', icon: '⚙️', area: 400, floors: 1, spec: 'standard', plotAreaSqFt: 800, floorHeightFt: 11, defaultCategories: ['01', '02', '03', '04', '05', '07', '08', '09', '11', '13', '20'] }),
  buildPreset({ id: 'internal-road', name: 'Internal Road', category: 'other_civil', tag: 'Pavement', icon: '🛣️', area: 5000, floors: 1, spec: 'standard', plotAreaSqFt: 6000, floorHeightFt: 1, foundationType: 'strip_footing', roofType: 'open_civil_work', steelKgPerSqFtOverride: 0.4, cementBagsPerSqFtOverride: 0.20, bricksPerSqFtOverride: 0, defaultCategories: ['01', '12', '13', '18', '20'] }),
  buildPreset({ id: 'drainage-network', name: 'Drainage Network', category: 'other_civil', tag: 'Storm/Sewer', icon: '🌊', area: 2000, floors: 1, spec: 'standard', plotAreaSqFt: 4000, floorHeightFt: 4, foundationType: 'strip_footing', roofType: 'open_civil_work', steelKgPerSqFtOverride: 1.5, cementBagsPerSqFtOverride: 0.25, bricksPerSqFtOverride: 6.0, defaultCategories: ['01', '02', '04', '05', '12', '18', '20'] }),
  buildPreset({ id: 'footpath', name: 'Footpath', category: 'other_civil', tag: 'Pedestrian', icon: '🚶', area: 2500, floors: 1, spec: 'economic', plotAreaSqFt: 3000, floorHeightFt: 1, roofType: 'open_civil_work', steelKgPerSqFtOverride: 0.2, cementBagsPerSqFtOverride: 0.14, bricksPerSqFtOverride: 0, defaultCategories: ['01', '18', '20'] }),
  buildPreset({ id: 'landscaping', name: 'Landscaping', category: 'other_civil', tag: 'Soft/Hardscape', icon: '🌳', area: 4000, floors: 1, spec: 'standard', plotAreaSqFt: 5000, floorHeightFt: 1, roofType: 'open_civil_work', steelKgPerSqFtOverride: 0.1, cementBagsPerSqFtOverride: 0.08, bricksPerSqFtOverride: 1.0, defaultCategories: ['01', '11', '13', '18', '20'] }),
];

export function createParametersFromPreset(preset: ProjectPreset): StructureParameters {
  const specDefaults = SPEC_MULTIPLIERS[preset.spec];
  const totalFloors = preset.floors + preset.basementFloors;
  return {
    plotAreaSqFt: preset.plotAreaSqFt,
    footprintAreaSqFt: preset.area,
    builtUpAreaSqFt: preset.area * totalFloors,
    builtUpAreaManualOverride: false,
    floors: preset.floors,
    basementFloors: preset.basementFloors,
    floorHeightFt: preset.floorHeightFt,
    buildingConfig: preset.buildingConfig,
    foundationType: preset.foundationType,
    structuralSystem: preset.structuralSystem,
    spec: preset.spec,
    externalWallThicknessIn: preset.externalWallThicknessIn,
    internalWallThicknessIn: preset.internalWallThicknessIn,
    concreteGrade: preset.concreteGrade,
    steelGrade: preset.steelGrade,
    roofType: preset.roofType,
    cementBagsPerSqFt: preset.cementBagsPerSqFtOverride ?? specDefaults.cementBagsPerSqFt,
    sandCftPerSqFt: specDefaults.sandCftPerSqFt,
    aggregateCftPerSqFt: specDefaults.aggregateCftPerSqFt,
    steelKgPerSqFt: preset.steelKgPerSqFtOverride ?? specDefaults.steelKgPerSqFt,
    bricksPerSqFt: preset.bricksPerSqFtOverride ?? specDefaults.bricksPerSqFt,
  };
}
