// Modular 20-Category Construction BOQ Catalog & Parametric Item Library
// Aligned with IS 1200 measurement conventions and IS 456 / IS 1786 / NBC engineering principles.

import type { StructureParameters } from './boqPresets';

export type MeasurementUnit =
  | 'Cum'
  | 'Sqm'
  | 'Rmt'
  | 'Kg'
  | 'MT'
  | 'Nos.'
  | 'Set'
  | 'Litre'
  | 'Bag'
  | 'Piece'
  | 'Cft'
  | 'Sqft';

export type CostDashboardGroup =
  | 'structural'
  | 'civil'
  | 'finishing'
  | 'electrical'
  | 'plumbing'
  | 'hvac'
  | 'fire'
  | 'external';

export type ExcelSheetGroup =
  | 'Structural BOQ'
  | 'Civil BOQ'
  | 'Finishing BOQ'
  | 'Electrical BOQ'
  | 'Plumbing BOQ'
  | 'HVAC & Fire BOQ';

export type FormulaMode =
  | 'volume'          // L * W * H * N
  | 'area'            // L * W * N
  | 'area_deduction'  // (L * H * N) - deductions
  | 'brickwork'       // (L * H * T * N) - deductions
  | 'steel_bar'       // (D^2 / 162.28) * L * N
  | 'length'          // L * N
  | 'count';          // N

export type MaterialTakeoffBinding =
  | 'concrete_m20'
  | 'concrete_m25'
  | 'concrete_pcc'
  | 'concrete_dpc'
  | 'steel_rebar'
  | 'binding_wire'
  | 'admixture'
  | 'brickwork_clay'
  | 'brickwork_flyash'
  | 'blockwork_aac'
  | 'blockwork_concrete'
  | 'plaster_cement'
  | 'putty'
  | 'primer'
  | 'paint'
  | 'tiles_floor'
  | 'gypsum_board'
  | 'cpvc_pipe'
  | 'upvc_pipe'
  | 'plumbing_fitting'
  | 'plumbing_valve'
  | 'sanitary_fixture'
  | 'copper_wire'
  | 'pvc_conduit'
  | 'elec_switch_socket'
  | 'elec_db'
  | 'elec_light'
  | 'none';

export interface BOQCategoryMeta {
  id: string; // '01' .. '20'
  code: string;
  name: string;
  shortName: string;
  costGroup: CostDashboardGroup;
  excelSheet: ExcelSheetGroup;
  is1200Part: string;
  description: string;
}

export interface BOQCatalogTemplate {
  id: string;
  code: string;
  categoryId: string;
  name: string;
  description: string;
  specification: string;
  unit: MeasurementUnit;
  formulaMode: FormulaMode;
  defaultWastagePct: number;
  materialRate: number;
  labourRate: number;
  equipmentRate: number;
  transportRate: number;
  is1200Ref: string;
  requiresEngineeringVerification?: boolean;
  materialBinding: MaterialTakeoffBinding;
  mortarRatio?: '1_3' | '1_4' | '1_5' | '1_6';
  plasterThicknessMm?: 6 | 12 | 15 | 20;
  defaultBarDiaMm?: number;
  // Parametric defaults computed from current StructureParameters
  estimateDimensions: (params: StructureParameters) => {
    length: number;
    width: number;
    height: number;
    count: number;
    deductionAreaOrVol?: number;
    barDiameterMm?: number;
    includedByDefault?: boolean;
  };
}

export const BOQ_CATEGORIES: BOQCategoryMeta[] = [
  { id: '01', code: 'CAT-01', name: 'Site Preparation', shortName: 'Site Prep', costGroup: 'civil', excelSheet: 'Civil BOQ', is1200Part: 'IS 1200 Part 1 & 2', description: 'Clearing, excavation, filling, compaction, dewatering & anti-termite' },
  { id: '02', code: 'CAT-02', name: 'Foundation', shortName: 'Foundation', costGroup: 'structural', excelSheet: 'Structural BOQ', is1200Part: 'IS 1200 Part 2 & IS 456', description: 'PCC bed, footings, raft/piles, plinth beams, retaining walls & DPC' },
  { id: '03', code: 'CAT-03', name: 'RCC & Structural', shortName: 'RCC & Steel', costGroup: 'structural', excelSheet: 'Structural BOQ', is1200Part: 'IS 1200 Part 2, 5 & 8', description: 'Columns, beams, slabs, staircases, rebar steel, binding wire & shuttering' },
  { id: '04', code: 'CAT-04', name: 'Masonry', shortName: 'Masonry', costGroup: 'civil', excelSheet: 'Civil BOQ', is1200Part: 'IS 1200 Part 3 & IS 2212', description: 'Clay brick, fly ash, AAC & concrete block walls with mortar' },
  { id: '05', code: 'CAT-05', name: 'Plastering', shortName: 'Plastering', costGroup: 'finishing', excelSheet: 'Finishing BOQ', is1200Part: 'IS 1200 Part 12', description: 'Internal, external, ceiling, gypsum plaster, POP & texture finish' },
  { id: '06', code: 'CAT-06', name: 'Waterproofing', shortName: 'Waterproofing', costGroup: 'civil', excelSheet: 'Civil BOQ', is1200Part: 'IS 1200 Part 21', description: 'Terrace, toilets, basement, balcony, water tank & expansion joints' },
  { id: '07', code: 'CAT-07', name: 'Flooring', shortName: 'Flooring', costGroup: 'finishing', excelSheet: 'Finishing BOQ', is1200Part: 'IS 1200 Part 11', description: 'Vitrified, ceramic, marble, granite, Kota, wood, IPS, epoxy & skirting' },
  { id: '08', code: 'CAT-08', name: 'Doors & Windows', shortName: 'Doors & Win', costGroup: 'finishing', excelSheet: 'Finishing BOQ', is1200Part: 'IS 1200 Part 14 & 21', description: 'Main/internal/fire doors, UPVC/aluminium/glass windows, frames & hardware' },
  { id: '09', code: 'CAT-09', name: 'Painting', shortName: 'Painting', costGroup: 'finishing', excelSheet: 'Finishing BOQ', is1200Part: 'IS 1200 Part 13 & 15', description: 'Primers, wall putty, interior/exterior emulsion, enamel, wood & metal coats' },
  { id: '10', code: 'CAT-10', name: 'False Ceiling & Interior', shortName: 'Ceiling/Int', costGroup: 'finishing', excelSheet: 'Finishing BOQ', is1200Part: 'IS 1200 Part 12 & 21', description: 'Gypsum, POP, grid, mineral fibre, PVC, wood ceilings & acoustic panels' },
  { id: '11', code: 'CAT-11', name: 'Plumbing', shortName: 'Plumbing', costGroup: 'plumbing', excelSheet: 'Plumbing BOQ', is1200Part: 'IS 1200 Part 16 & 19', description: 'CPVC/UPVC/PPR/HDPE piping, fittings, valves, pumps, tanks & sanitaryware' },
  { id: '12', code: 'CAT-12', name: 'Drainage & Sewerage', shortName: 'Drainage', costGroup: 'plumbing', excelSheet: 'Plumbing BOQ', is1200Part: 'IS 1200 Part 16 & 19', description: 'Soil/waste/rainwater stacks, manholes, traps, septic/STP & RWH' },
  { id: '13', code: 'CAT-13', name: 'Electrical', shortName: 'Electrical', costGroup: 'electrical', excelSheet: 'Electrical BOQ', is1200Part: 'IS 1200 Part 20 & IS 732', description: 'FRLS wiring, conduits, trays, DBs, LT panels, switchgear, LEDs & earthing' },
  { id: '14', code: 'CAT-14', name: 'ELV Systems', shortName: 'ELV Systems', costGroup: 'electrical', excelSheet: 'Electrical BOQ', is1200Part: 'NBC / TIA Standards', description: 'CCTV, LAN, Wi-Fi, intercom, VDP, access control, biometric, PA & BMS' },
  { id: '15', code: 'CAT-15', name: 'HVAC', shortName: 'HVAC', costGroup: 'hvac', excelSheet: 'HVAC & Fire BOQ', is1200Part: 'ISHRAE / NBC Part 8', description: 'Split/VRF, chillers, AHU/FCU, ducting, diffusers, exhaust & insulation' },
  { id: '16', code: 'CAT-16', name: 'Fire Fighting', shortName: 'Fire Safety', costGroup: 'fire', excelSheet: 'HVAC & Fire BOQ', is1200Part: 'NBC Part 4 & IS 15105', description: 'Hydrants, sprinklers, fire pumps, tanks, extinguishers, alarms & fire doors' },
  { id: '17', code: 'CAT-17', name: 'Lifts', shortName: 'Lifts', costGroup: 'electrical', excelSheet: 'Electrical BOQ', is1200Part: 'IS 14665 / NBC Part 8', description: 'Passenger, service, fire, hospital, goods lifts, cabin & installation' },
  { id: '18', code: 'CAT-18', name: 'External Development', shortName: 'External Dev', costGroup: 'external', excelSheet: 'Civil BOQ', is1200Part: 'IS 1200 Part 1, 3 & 17', description: 'Boundary wall, gates, roads, pavers, kerbs, parking, landscaping & lighting' },
  { id: '19', code: 'CAT-19', name: 'Kitchen & Utility', shortName: 'Kitchen', costGroup: 'finishing', excelSheet: 'Finishing BOQ', is1200Part: 'IS 1200 Part 11 & 21', description: 'Kitchen platform, granite counter, sinks, cabinets, chimney & gas pipeline' },
  { id: '20', code: 'CAT-20', name: 'Testing & Commissioning', shortName: 'Testing', costGroup: 'civil', excelSheet: 'Civil BOQ', is1200Part: 'IS 456 / IS 1786 / NBC', description: 'Cube, steel, soil, hydro, electrical, HVAC, fire testing & handover' },
];

function areaSqm(params: StructureParameters): number {
  return Math.max(10, Number((params.builtUpAreaSqFt * 0.092903).toFixed(1)));
}

function footprintSqm(params: StructureParameters): number {
  return Math.max(10, Number((params.footprintAreaSqFt * 0.092903).toFixed(1)));
}

function plotSqm(params: StructureParameters): number {
  return Math.max(15, Number((params.plotAreaSqFt * 0.092903).toFixed(1)));
}

function perimeterM(params: StructureParameters): number {
  const sideM = Math.sqrt(footprintSqm(params));
  return Number((4 * sideM).toFixed(1));
}

function floorHeightM(params: StructureParameters): number {
  return Number((params.floorHeightFt * 0.3048).toFixed(2));
}

function totalFloorsCount(params: StructureParameters): number {
  return Math.max(1, params.floors + params.basementFloors);
}

function isHeavyConfig(params: StructureParameters): boolean {
  return params.spec === 'heavy' || params.buildingConfig === 'commercial_complex' || params.buildingConfig === 'hospital_healthcare';
}

function item(
  code: string,
  categoryId: string,
  name: string,
  specification: string,
  unit: MeasurementUnit,
  formulaMode: FormulaMode,
  rates: [number, number, number, number], // material, labour, equipment, transport
  wastagePct: number,
  is1200Ref: string,
  materialBinding: MaterialTakeoffBinding,
  estimateDimensions: BOQCatalogTemplate['estimateDimensions'],
  extras?: Partial<BOQCatalogTemplate>
): BOQCatalogTemplate {
  return {
    id: `cat_${code.replace('.', '_')}`,
    code,
    categoryId,
    name,
    description: name,
    specification,
    unit,
    formulaMode,
    defaultWastagePct: wastagePct,
    materialRate: rates[0],
    labourRate: rates[1],
    equipmentRate: rates[2],
    transportRate: rates[3],
    is1200Ref,
    materialBinding,
    estimateDimensions,
    ...extras,
  };
}

export const BOQ_CATALOG: BOQCatalogTemplate[] = [
  // ── CATEGORY 01 – SITE PREPARATION (8 items) ────────────────────────────────
  item('01.01', '01', 'Site Clearance', 'Clearing grass, shrubs, roots and rubbish up to 150mm depth', 'Sqm', 'area', [0, 22, 12, 6], 0, 'IS 1200 Pt-1 Cl.3', 'none', (p) => {
    const side = Number(Math.sqrt(plotSqm(p)).toFixed(2));
    return { length: side, width: side, height: 0, count: 1, includedByDefault: true };
  }),
  item('01.02', '01', 'Excavation', 'Earthwork excavation in foundation trenches/pits in ordinary soil up to 1.5m depth', 'Cum', 'volume', [0, 210, 85, 35], 0, 'IS 1200 Pt-1 Cl.2', 'none', (p) => {
    const perim = perimeterM(p);
    const depth = p.basementFloors > 0 ? 3.2 : p.foundationType === 'raft_foundation' ? 1.8 : 1.5;
    return { length: perim, width: 1.2, height: depth, count: 1, includedByDefault: true };
  }, { requiresEngineeringVerification: true }),
  item('01.03', '01', 'Earth Filling', 'Supplying & filling selected excavated earth/moorum in plinth in 150mm layers', 'Cum', 'volume', [180, 140, 45, 80], 5, 'IS 1200 Pt-1 Cl.6', 'none', (p) => {
    const side = Number(Math.sqrt(footprintSqm(p)).toFixed(2));
    return { length: side, width: side, height: 0.45, count: 1, includedByDefault: true };
  }),
  item('01.04', '01', 'Backfilling', 'Backfilling around foundation footings with excavated soil in consolidated layers', 'Cum', 'volume', [0, 130, 35, 15], 0, 'IS 1200 Pt-1 Cl.6', 'none', (p) => ({
    length: perimeterM(p), width: 0.6, height: 1.0, count: 1, includedByDefault: true,
  })),
  item('01.05', '01', 'Soil Disposal', 'Loading, carting & disposal of surplus excavated earth up to 5 km lead', 'Cum', 'volume', [0, 95, 75, 160], 0, 'IS 1200 Pt-1 Cl.7', 'none', (p) => ({
    length: Number((footprintSqm(p) * 0.25).toFixed(1)), width: 1, height: 1, count: 1, includedByDefault: p.basementFloors > 0,
  })),
  item('01.06', '01', 'Compaction', 'Mechanical plate/roller compaction of subgrade and plinth filling with watering', 'Sqm', 'area', [0, 28, 32, 5], 0, 'IS 1200 Pt-1 Cl.6', 'none', (p) => {
    const side = Number(Math.sqrt(footprintSqm(p)).toFixed(2));
    return { length: side, width: side, height: 0, count: 1, includedByDefault: true };
  }),
  item('01.07', '01', 'Dewatering', 'Pumping & bailing out subsoil/rainwater during foundation excavation', 'Nos.', 'count', [0, 450, 950, 100], 0, 'IS 1200 Pt-1 Cl.9', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: p.basementFloors > 0 ? 12 : 4, includedByDefault: p.basementFloors > 0,
  })),
  item('01.08', '01', 'Anti-Termite Treatment', 'Pre-construction chemical anti-termite barrier treatment per IS 6313 (Part 2)', 'Sqm', 'area', [95, 55, 10, 5], 2, 'IS 6313 Pt-2 / IS 1200 Pt-2', 'none', (p) => {
    const side = Number(Math.sqrt(footprintSqm(p)).toFixed(2));
    return { length: side, width: side, height: 0, count: 1, includedByDefault: true };
  }),

  // ── CATEGORY 02 – FOUNDATION (11 items) ─────────────────────────────────────
  item('02.01', '02', 'PCC', 'Plain Cement Concrete 1:4:8 (M7.5) leveling bed under footings & plinth', 'Cum', 'volume', [3650, 720, 160, 140], 3, 'IS 1200 Pt-2 Cl.3', 'concrete_pcc', (p) => ({
    length: Number((footprintSqm(p) * 0.45).toFixed(1)), width: 1, height: 0.1, count: 1, includedByDefault: true,
  })),
  item('02.02', '02', 'Isolated Footings', 'RCC M25/M20 isolated pad footings (concrete only; rebar measured separately)', 'Cum', 'volume', [5800, 1050, 320, 180], 3, 'IS 1200 Pt-2 / IS 456', 'concrete_m25', (p) => ({
    length: 1.5, width: 1.5, height: 0.45, count: Math.max(4, Math.round(footprintSqm(p) / 14)), includedByDefault: p.foundationType === 'isolated_footing',
  }), { requiresEngineeringVerification: true }),
  item('02.03', '02', 'Combined Footings', 'RCC M25 combined footings for closely spaced boundary columns', 'Cum', 'volume', [5900, 1100, 340, 190], 3, 'IS 1200 Pt-2 / IS 456', 'concrete_m25', (p) => ({
    length: 3.2, width: 1.6, height: 0.55, count: Math.max(2, Math.round(footprintSqm(p) / 40)), includedByDefault: p.foundationType === 'combined_footing',
  }), { requiresEngineeringVerification: true }),
  item('02.04', '02', 'Raft Foundation', 'RCC M25/M30 mat/raft foundation slab with thickened beams', 'Cum', 'volume', [6100, 1120, 360, 200], 3, 'IS 1200 Pt-2 / IS 456', 'concrete_m25', (p) => {
    const side = Number(Math.sqrt(footprintSqm(p)).toFixed(2));
    return { length: side, width: side, height: 0.45, count: 1, includedByDefault: p.foundationType === 'raft_foundation' };
  }, { requiresEngineeringVerification: true }),
  item('02.05', '02', 'Pile Foundation', 'Bored cast-in-situ RCC M30 piles 500mm dia (as per geotechnical report)', 'Rmt', 'length', [2100, 850, 680, 120], 3, 'IS 2911 / IS 1200 Pt-23', 'concrete_m25', (p) => ({
    length: 12, width: 0, height: 0, count: Math.max(8, Math.round(footprintSqm(p) / 18)), includedByDefault: p.foundationType === 'pile_foundation',
  }), { requiresEngineeringVerification: true }),
  item('02.06', '02', 'Pile Caps', 'RCC M25/M30 pile caps connecting pile groups to column pedestals', 'Cum', 'volume', [6000, 1100, 340, 190], 3, 'IS 1200 Pt-2 / IS 456', 'concrete_m25', (p) => ({
    length: 1.8, width: 1.8, height: 0.6, count: Math.max(4, Math.round(footprintSqm(p) / 25)), includedByDefault: p.foundationType === 'pile_foundation',
  }), { requiresEngineeringVerification: true }),
  item('02.07', '02', 'Foundation Beams', 'RCC M25 tie beams connecting column pedestals below plinth', 'Cum', 'volume', [5850, 1080, 300, 180], 3, 'IS 1200 Pt-2 / IS 456', 'concrete_m25', (p) => ({
    length: perimeterM(p), width: 0.25, height: 0.45, count: 1, includedByDefault: p.floors >= 2 || p.foundationType !== 'strip_footing',
  }), { requiresEngineeringVerification: true }),
  item('02.08', '02', 'Plinth Beams', 'RCC M20/M25 plinth beams along all load-bearing and partition lines', 'Cum', 'volume', [5500, 980, 280, 180], 3, 'IS 1200 Pt-2 / IS 456', 'concrete_m20', (p) => ({
    length: Number((perimeterM(p) * 1.8).toFixed(1)), width: 0.23, height: 0.35, count: 1, includedByDefault: true,
  }), { requiresEngineeringVerification: true }),
  item('02.09', '02', 'Retaining Walls', 'RCC M25 basement/earth retaining wall (concrete only)', 'Cum', 'volume', [6000, 1150, 360, 190], 3, 'IS 1200 Pt-2 / IS 456', 'concrete_m25', (p) => ({
    length: perimeterM(p), width: 0.25, height: 3.0, count: Math.max(1, p.basementFloors), includedByDefault: p.basementFloors > 0 || p.structuralSystem === 'civil_retaining_tank',
  }), { requiresEngineeringVerification: true }),
  item('02.10', '02', 'DPC', '40mm thick Damp Proof Course (1:2:4 / M15) with integral waterproofing compound', 'Sqm', 'area', [240, 140, 15, 15], 5, 'IS 1200 Pt-2 Cl.7', 'concrete_dpc', (p) => ({
    length: Number((perimeterM(p) * 1.6).toFixed(1)), width: 0.23, height: 0, count: 1, includedByDefault: true,
  })),
  item('02.11', '02', 'Foundation Waterproofing', 'Bituminous/crystalline waterproofing coat on sub-structure concrete', 'Sqm', 'area', [185, 95, 15, 10], 5, 'IS 1200 Pt-21', 'none', (p) => ({
    length: perimeterM(p), width: p.basementFloors > 0 ? 3.2 : 1.2, height: 0, count: 1, includedByDefault: p.basementFloors > 0 || isHeavyConfig(p),
  })),

  // ── CATEGORY 03 – RCC & STRUCTURAL (13 items) ───────────────────────────────
  item('03.01', '03', 'Columns', 'RCC M25/M20 vertical structural columns (concrete only; steel in 03.09)', 'Cum', 'volume', [5900, 1100, 340, 190], 3, 'IS 1200 Pt-2 / IS 456', 'concrete_m25', (p) => ({
    length: 0.23, width: 0.38, height: floorHeightM(p), count: Math.max(4, Math.round(footprintSqm(p) / 14)) * totalFloorsCount(p), includedByDefault: p.structuralSystem !== 'load_bearing_masonry',
  }), { requiresEngineeringVerification: true }),
  item('03.02', '03', 'Beams', 'RCC M20/M25 floor & roof structural beams (concrete only; steel in 03.09)', 'Cum', 'volume', [5600, 1020, 320, 180], 3, 'IS 1200 Pt-2 / IS 456', 'concrete_m20', (p) => ({
    length: Number((perimeterM(p) * 2.1).toFixed(1)), width: 0.23, height: 0.38, count: totalFloorsCount(p), includedByDefault: p.roofType !== 'open_civil_work',
  }), { requiresEngineeringVerification: true }),
  item('03.03', '03', 'Slabs', 'RCC M20/M25 suspended floor & roof slabs (125-150mm thick; steel in 03.09)', 'Cum', 'volume', [5450, 960, 320, 180], 3, 'IS 1200 Pt-2 / IS 456', 'concrete_m20', (p) => {
    const side = Number(Math.sqrt(footprintSqm(p)).toFixed(2));
    const thk = p.spec === 'heavy' ? 0.15 : 0.125;
    return { length: side, width: side, height: thk, count: totalFloorsCount(p), includedByDefault: p.roofType !== 'peb_metal_sheet' && p.roofType !== 'open_civil_work' };
  }, { requiresEngineeringVerification: true }),
  item('03.04', '03', 'Staircases', 'RCC M20 waist slab and folded plate steps per floor flight', 'Cum', 'volume', [5600, 1280, 280, 180], 3, 'IS 1200 Pt-2 / IS 456', 'concrete_m20', (p) => ({
    length: 4.5, width: 1.1, height: 0.22, count: Math.max(1, totalFloorsCount(p) - (p.floors === 1 && p.basementFloors === 0 ? 0 : 1)), includedByDefault: p.floors >= 2 || p.basementFloors > 0,
  }), { requiresEngineeringVerification: true }),
  item('03.05', '03', 'Shear Walls', 'RCC M25/M30 structural shear/lift core walls', 'Cum', 'volume', [6150, 1180, 360, 200], 3, 'IS 1200 Pt-2 / IS 13920', 'concrete_m25', (p) => ({
    length: 6.0, width: 0.23, height: floorHeightM(p), count: totalFloorsCount(p), includedByDefault: p.structuralSystem === 'rcc_shear_wall' || p.floors >= 4,
  }), { requiresEngineeringVerification: true }),
  item('03.06', '03', 'Lintels', 'RCC M20 precast/cast-in-situ lintel bands over door and window openings', 'Cum', 'volume', [5400, 980, 220, 160], 3, 'IS 1200 Pt-2 / IS 456', 'concrete_m20', (p) => ({
    length: Number((perimeterM(p) * 0.65).toFixed(1)), width: 0.23, height: 0.15, count: totalFloorsCount(p), includedByDefault: true,
  })),
  item('03.07', '03', 'Chajjas', 'RCC M20 weather-shade sunbreakers (600mm projection over external openings)', 'Sqm', 'area', [780, 420, 60, 40], 3, 'IS 1200 Pt-2 Cl.5', 'concrete_m20', (p) => ({
    length: Number((perimeterM(p) * 0.45).toFixed(1)), width: 0.6, height: 0, count: totalFloorsCount(p), includedByDefault: true,
  })),
  item('03.08', '03', 'Parapets', 'RCC M20 / coping parapet beam along terrace edge', 'Rmt', 'length', [420, 240, 40, 30], 3, 'IS 1200 Pt-2', 'concrete_m20', (p) => ({
    length: perimeterM(p), width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('03.09', '03', 'Reinforcement Steel', 'TMT Fe-500D / Fe-550D rebar cutting, bending, placing (D²/162.28 kg/m)', 'Kg', 'steel_bar', [68, 9.5, 1.5, 1.5], 4, 'IS 1200 Pt-8 / IS 1786', 'steel_rebar', (p) => {
    const targetKg = p.builtUpAreaSqFt * p.steelKgPerSqFt;
    const dia = p.spec === 'heavy' ? 16 : 12;
    const unitWt = (dia * dia) / 162.28;
    const barsCount = Math.max(1, Math.round(targetKg / (unitWt * 12)));
    return { length: 12, width: 0, height: 0, count: barsCount, barDiameterMm: dia, includedByDefault: true };
  }, { defaultBarDiaMm: 12, requiresEngineeringVerification: true }),
  item('03.10', '03', 'Binding Wire', '18-gauge annealed GI binding wire (@ ~9 kg per MT of reinforcement)', 'Kg', 'count', [88, 12, 0, 2], 5, 'IS 1200 Pt-8 / IS 280', 'binding_wire', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(10, Math.round((p.builtUpAreaSqFt * p.steelKgPerSqFt * 9) / 1000)), includedByDefault: true,
  })),
  item('03.11', '03', 'Shuttering', 'Waterproof plywood formwork for columns, beams & slab sides', 'Sqm', 'area', [180, 260, 55, 25], 5, 'IS 1200 Pt-5', 'none', (p) => ({
    length: Number((footprintSqm(p) * 1.45).toFixed(1)), width: 1, height: 0, count: totalFloorsCount(p), includedByDefault: true,
  })),
  item('03.12', '03', 'Centering', 'Steel props, spans, jacks and staging under RCC slabs and beams', 'Sqm', 'area', [95, 185, 65, 20], 3, 'IS 1200 Pt-5 / IS 14687', 'none', (p) => ({
    length: footprintSqm(p), width: 1, height: 0, count: totalFloorsCount(p), includedByDefault: p.roofType !== 'peb_metal_sheet',
  })),
  item('03.13', '03', 'Scaffolding', 'Double-leg MS tubular external & internal working scaffolding', 'Sqm', 'area', [65, 140, 45, 20], 2, 'IS 1200 Pt-5 / IS 2750', 'none', (p) => ({
    length: perimeterM(p), width: floorHeightM(p), height: 0, count: totalFloorsCount(p), includedByDefault: true,
  })),

  // ── CATEGORY 04 – MASONRY (8 items) ─────────────────────────────────────────
  item('04.01', '04', 'Red Clay Brickwork', 'First-class clay brickwork in CM 1:6 (with configurable opening deductions)', 'Cum', 'brickwork', [4050, 1150, 40, 140], 5, 'IS 1200 Pt-3 / IS 2212', 'brickwork_clay', (p) => ({
    length: perimeterM(p), width: Number((p.externalWallThicknessIn * 0.0254).toFixed(3)), height: floorHeightM(p), count: totalFloorsCount(p), deductionAreaOrVol: Number((perimeterM(p) * floorHeightM(p) * 0.23 * 0.15 * totalFloorsCount(p)).toFixed(2)), includedByDefault: true,
  }), { mortarRatio: '1_6' }),
  item('04.02', '04', 'Fly Ash Brickwork', 'Fly ash lime brick masonry in CM 1:6 (IS 12894)', 'Cum', 'brickwork', [3550, 1080, 35, 120], 5, 'IS 1200 Pt-3 / IS 12894', 'brickwork_flyash', (p) => ({
    length: Number((perimeterM(p) * 0.5).toFixed(1)), width: 0.23, height: floorHeightM(p), count: totalFloorsCount(p), deductionAreaOrVol: 0, includedByDefault: false,
  }), { mortarRatio: '1_6' }),
  item('04.03', '04', 'AAC Blockwork', 'Autoclaved Aerated Concrete (AAC) 600x200x150mm blockwork in polymer adhesive', 'Cum', 'brickwork', [3850, 860, 30, 150], 4, 'IS 2185 Pt-3 / IS 1200 Pt-3', 'blockwork_aac', (p) => ({
    length: Number((perimeterM(p) * 0.8).toFixed(1)), width: 0.15, height: floorHeightM(p), count: totalFloorsCount(p), deductionAreaOrVol: 0, includedByDefault: p.floors >= 3,
  }), { mortarRatio: '1_6' }),
  item('04.04', '04', 'Concrete Blockwork', 'Solid/hollow concrete block masonry 400x200x150mm in CM 1:6', 'Cum', 'brickwork', [3400, 920, 35, 140], 4, 'IS 2185 Pt-1 / IS 1200 Pt-3', 'blockwork_concrete', (p) => ({
    length: Number((perimeterM(p) * 0.5).toFixed(1)), width: 0.15, height: floorHeightM(p), count: totalFloorsCount(p), deductionAreaOrVol: 0, includedByDefault: p.buildingConfig === 'industrial_shed_peb',
  }), { mortarRatio: '1_6' }),
  item('04.05', '04', 'Partition Walls', 'Half-brick (115mm) internal partition walls in CM 1:4 with hoop iron', 'Sqm', 'area_deduction', [480, 210, 15, 25], 5, 'IS 1200 Pt-3 Cl.3.2', 'brickwork_clay', (p) => ({
    length: Number((perimeterM(p) * 1.1).toFixed(1)), width: 0, height: floorHeightM(p), count: totalFloorsCount(p), deductionAreaOrVol: Number((perimeterM(p) * 1.1 * floorHeightM(p) * 0.18 * totalFloorsCount(p)).toFixed(1)), includedByDefault: true,
  }), { mortarRatio: '1_4' }),
  item('04.06', '04', 'External Walls', 'Weather-shielded 230mm perimeter masonry infill walls', 'Cum', 'brickwork', [4050, 1150, 40, 140], 5, 'IS 1200 Pt-3', 'none', (p) => ({
    length: perimeterM(p), width: Number((p.externalWallThicknessIn * 0.0254).toFixed(3)), height: floorHeightM(p), count: totalFloorsCount(p), deductionAreaOrVol: Number((perimeterM(p) * floorHeightM(p) * 0.23 * 0.18 * totalFloorsCount(p)).toFixed(2)), includedByDefault: false,
  })),
  item('04.07', '04', 'Parapet Walls', '115mm/230mm terrace parapet wall 1.05m high in CM 1:5', 'Sqm', 'area_deduction', [490, 220, 15, 25], 5, 'IS 1200 Pt-3', 'brickwork_clay', (p) => ({
    length: perimeterM(p), width: 0, height: 1.05, count: 1, deductionAreaOrVol: 0, includedByDefault: true,
  }), { mortarRatio: '1_5' }),
  item('04.08', '04', 'Mortar', 'Supplementary rich CM 1:3 / 1:4 mortar for chasing, bedding & coping (excludes brick mortar)', 'Cum', 'volume', [3400, 620, 40, 120], 3, 'IS 1200 Pt-3 / IS 2250', 'none', (p) => ({
    length: Number((footprintSqm(p) * 0.015).toFixed(2)), width: 1, height: 1, count: totalFloorsCount(p), includedByDefault: false,
  })),

  // ── CATEGORY 05 – PLASTERING (7 items) ──────────────────────────────────────
  item('05.01', '05', 'Internal Plaster', '12mm cement plaster CM 1:4 smooth sponge finish on internal walls', 'Sqm', 'area_deduction', [95, 145, 10, 12], 8, 'IS 1200 Pt-12 Cl.3', 'plaster_cement', (p) => ({
    length: Number((perimeterM(p) * 2.8).toFixed(1)), width: 0, height: floorHeightM(p), count: totalFloorsCount(p), deductionAreaOrVol: Number((perimeterM(p) * floorHeightM(p) * 0.35 * totalFloorsCount(p)).toFixed(1)), includedByDefault: true,
  }), { plasterThicknessMm: 12, mortarRatio: '1_4' }),
  item('05.02', '05', 'External Plaster', '15mm/20mm double-coat sand-face waterproof cement plaster CM 1:4', 'Sqm', 'area_deduction', [135, 180, 15, 15], 8, 'IS 1200 Pt-12 Cl.3', 'plaster_cement', (p) => ({
    length: perimeterM(p), width: 0, height: floorHeightM(p), count: totalFloorsCount(p), deductionAreaOrVol: Number((perimeterM(p) * floorHeightM(p) * 0.18 * totalFloorsCount(p)).toFixed(1)), includedByDefault: true,
  }), { plasterThicknessMm: 15, mortarRatio: '1_4' }),
  item('05.03', '05', 'Ceiling Plaster', '6mm neat cement plaster CM 1:3 on RCC slab soffits and beams', 'Sqm', 'area', [82, 155, 12, 10], 6, 'IS 1200 Pt-12 Cl.4', 'plaster_cement', (p) => {
    const side = Number(Math.sqrt(footprintSqm(p)).toFixed(2));
    return { length: side, width: side, height: 0, count: totalFloorsCount(p), includedByDefault: true };
  }, { plasterThicknessMm: 6, mortarRatio: '1_3' }),
  item('05.04', '05', 'Gypsum Plaster', '12mm single-coat Saint-Gobain/equivalent gypsum wall punning', 'Sqm', 'area', [145, 165, 10, 15], 5, 'IS 1200 Pt-12', 'none', (p) => ({
    length: Number((perimeterM(p) * 2.2).toFixed(1)), width: floorHeightM(p), height: 0, count: totalFloorsCount(p), includedByDefault: false,
  })),
  item('05.05', '05', 'POP Punning', 'Plaster of Paris level punning 6-8mm thick over plastered walls', 'Sqm', 'area', [90, 125, 8, 10], 5, 'IS 1200 Pt-12', 'none', (p) => ({
    length: Number((perimeterM(p) * 2.2).toFixed(1)), width: floorHeightM(p), height: 0, count: totalFloorsCount(p), includedByDefault: p.spec === 'heavy',
  })),
  item('05.06', '05', 'Wall Putty', '2 coats white cement acrylic wall putty skim coat prior to primer', 'Sqm', 'area', [34, 48, 4, 4], 5, 'IS 1200 Pt-13', 'putty', (p) => ({
    length: Number((perimeterM(p) * 2.5).toFixed(1)), width: floorHeightM(p), height: 0, count: totalFloorsCount(p), includedByDefault: true,
  })),
  item('05.07', '05', 'Texture Finish', 'Exterior/feature wall weatherproof rustic texture coating', 'Sqm', 'area', [165, 130, 15, 10], 5, 'IS 1200 Pt-13', 'none', (p) => ({
    length: Number((perimeterM(p) * 0.35).toFixed(1)), width: floorHeightM(p), height: 0, count: totalFloorsCount(p), includedByDefault: p.spec === 'heavy',
  })),

  // ── CATEGORY 06 – WATERPROOFING (7 items) ───────────────────────────────────
  item('06.01', '06', 'Terrace Waterproofing', 'Brick-bat coba / elastomeric membrane waterproofing with IPS finish', 'Sqm', 'area', [420, 240, 25, 25], 5, 'IS 1200 Pt-21 / IS 3067', 'none', (p) => {
    const side = Number(Math.sqrt(footprintSqm(p)).toFixed(2));
    return { length: side, width: side, height: 0, count: 1, includedByDefault: true };
  }),
  item('06.02', '06', 'Bathroom Waterproofing', '2-coat polymer modified cementitious waterproofing with fillet treatment', 'Sqm', 'area', [280, 150, 15, 15], 5, 'IS 1200 Pt-21', 'none', (p) => ({
    length: 3.0, width: 2.4, height: 0, count: Math.max(1, totalFloorsCount(p) * 2), includedByDefault: true,
  })),
  item('06.03', '06', 'Toilet Waterproofing', 'Sunken slab & dado up to 1.2m polymer waterproofing', 'Sqm', 'area', [265, 145, 15, 12], 5, 'IS 1200 Pt-21', 'none', (p) => ({
    length: 2.2, width: 1.8, height: 0, count: Math.max(1, totalFloorsCount(p) * 2), includedByDefault: true,
  })),
  item('06.04', '06', 'Basement Waterproofing', 'Box-type / crystalline integral & membrane basement waterproofing', 'Sqm', 'area', [540, 280, 35, 30], 5, 'IS 1200 Pt-21', 'none', (p) => {
    const side = Number(Math.sqrt(footprintSqm(p)).toFixed(2));
    return { length: side, width: side, height: 0, count: Math.max(1, p.basementFloors), includedByDefault: p.basementFloors > 0 };
  }),
  item('06.05', '06', 'Balcony Waterproofing', 'Elastomeric flexible waterproof coating on open balconies & sit-outs', 'Sqm', 'area', [250, 130, 15, 12], 5, 'IS 1200 Pt-21', 'none', (p) => ({
    length: 4.0, width: 1.5, height: 0, count: Math.max(1, p.floors), includedByDefault: p.floors >= 2,
  })),
  item('06.06', '06', 'Water Tank Waterproofing', 'Food-grade epoxy/cementitious waterproofing inside OH/UG water tanks', 'Sqm', 'area', [390, 210, 20, 15], 5, 'IS 1200 Pt-21 / IS 3370', 'none', () => ({
    length: 4.0, width: 2.5, height: 0, count: 2, includedByDefault: true,
  })),
  item('06.07', '06', 'Expansion Joint Treatment', 'Polysulphide sealant & compressible filler board in structural expansion joints', 'Rmt', 'length', [480, 220, 25, 15], 5, 'IS 1200 Pt-21', 'none', (p) => ({
    length: Number(Math.sqrt(footprintSqm(p)).toFixed(1)), width: 0, height: 0, count: totalFloorsCount(p), includedByDefault: footprintSqm(p) > 400,
  })),

  // ── CATEGORY 07 – FLOORING (11 items) ───────────────────────────────────────
  item('07.01', '07', 'Vitrified Tiles', '600x600mm double-charged vitrified tiles laid in polymer adhesive & grout', 'Sqm', 'area', [620, 270, 20, 30], 8, 'IS 1200 Pt-11 / IS 15622', 'tiles_floor', (p) => ({
    length: Number(Math.sqrt(footprintSqm(p) * 0.78).toFixed(2)), width: Number(Math.sqrt(footprintSqm(p) * 0.78).toFixed(2)), height: 0, count: totalFloorsCount(p), includedByDefault: true,
  })),
  item('07.02', '07', 'Ceramic Tiles', 'Anti-skid ceramic floor & wall dado tiles in toilets and utility', 'Sqm', 'area', [440, 240, 15, 25], 8, 'IS 1200 Pt-11', 'tiles_floor', (p) => ({
    length: 4.5, width: 3.5, height: 0, count: totalFloorsCount(p), includedByDefault: true,
  })),
  item('07.03', '07', 'Marble Flooring', '18mm thick polished Makrana/Italian marble slab flooring with mirror polish', 'Sqm', 'area', [2200, 680, 80, 60], 8, 'IS 1200 Pt-11', 'none', (p) => ({
    length: 6.0, width: 5.0, height: 0, count: totalFloorsCount(p), includedByDefault: p.spec === 'heavy' && p.buildingConfig === 'duplex_villa',
  })),
  item('07.04', '07', 'Granite Flooring', '18mm thick polished granite flooring in lobbies, corridors & foyers', 'Sqm', 'area', [1650, 560, 65, 50], 7, 'IS 1200 Pt-11', 'none', (p) => ({
    length: 4.0, width: 3.0, height: 0, count: totalFloorsCount(p), includedByDefault: isHeavyConfig(p),
  })),
  item('07.05', '07', 'Kota Stone', '25mm thick rough/polished Kota stone paving in utility, parking & staircases', 'Sqm', 'area', [420, 260, 35, 35], 7, 'IS 1200 Pt-11', 'none', (p) => ({
    length: 4.5, width: 3.0, height: 0, count: totalFloorsCount(p), includedByDefault: p.buildingConfig === 'institutional_campus' || p.spec === 'economic',
  })),
  item('07.06', '07', 'Wooden Flooring', 'AC4 grade 8-12mm laminated wooden flooring in master bedrooms/cabins', 'Sqm', 'area', [1250, 320, 25, 25], 6, 'IS 1200 Pt-11', 'none', (p) => ({
    length: 4.0, width: 3.5, height: 0, count: 1, includedByDefault: p.spec === 'heavy',
  })),
  item('07.07', '07', 'Vinyl Flooring', '2mm homogeneous antistatic/medical vinyl sheet flooring', 'Sqm', 'area', [720, 240, 20, 20], 6, 'IS 1200 Pt-11', 'none', (p) => ({
    length: 5.0, width: 4.0, height: 0, count: totalFloorsCount(p), includedByDefault: p.buildingConfig === 'hospital_healthcare',
  })),
  item('07.08', '07', 'IPS Flooring', '40mm thick Indian Patent Stone (1:2:4) vacuum-dewatered industrial flooring', 'Sqm', 'area', [280, 180, 45, 25], 5, 'IS 1200 Pt-11', 'none', (p) => ({
    length: Number(Math.sqrt(footprintSqm(p)).toFixed(2)), width: Number(Math.sqrt(footprintSqm(p)).toFixed(2)), height: 0, count: 1, includedByDefault: p.buildingConfig === 'industrial_shed_peb' || p.basementFloors > 0,
  })),
  item('07.09', '07', 'Epoxy Flooring', '2mm self-leveling industrial/hospital epoxy resin floor topping', 'Sqm', 'area', [680, 260, 40, 20], 5, 'IS 1200 Pt-11', 'none', (p) => ({
    length: 8.0, width: 6.0, height: 0, count: 1, includedByDefault: p.buildingConfig === 'industrial_shed_peb' || p.buildingConfig === 'hospital_healthcare',
  })),
  item('07.10', '07', 'Tile Skirting', '100mm high flush vitrified/granite wall skirting along floor perimeter', 'Rmt', 'length', [125, 85, 5, 8], 8, 'IS 1200 Pt-11', 'none', (p) => ({
    length: Number((perimeterM(p) * 1.8).toFixed(1)), width: 0, height: 0, count: totalFloorsCount(p), includedByDefault: true,
  })),
  item('07.11', '07', 'Staircase Flooring', '18mm granite/Kota treads & risers with anti-slip nosing grooves', 'Sqm', 'area', [1450, 620, 45, 40], 8, 'IS 1200 Pt-11', 'none', (p) => ({
    length: 4.5, width: 1.2, height: 0, count: Math.max(1, totalFloorsCount(p)), includedByDefault: totalFloorsCount(p) >= 2,
  })),

  // ── CATEGORY 08 – DOORS & WINDOWS (10 items) ────────────────────────────────
  item('08.01', '08', 'Main Doors', 'Teak/hardwood panelled entrance door 1050x2100mm with frame & fittings', 'Nos.', 'count', [24000, 4500, 350, 500], 2, 'IS 1200 Pt-14 / IS 4021', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, p.floors), includedByDefault: true,
  })),
  item('08.02', '08', 'Internal Doors', '35mm laminated/veneered bedroom & room doors 900x2100mm', 'Nos.', 'count', [11500, 2800, 200, 300], 2, 'IS 1200 Pt-14 / IS 2202', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, Math.round(areaSqm(p) / 28)), includedByDefault: true,
  })),
  item('08.03', '08', 'Flush Doors', '30mm waterproof BWP flush doors 750x2100mm for toilets & utility', 'Nos.', 'count', [6800, 1900, 150, 250], 2, 'IS 2202 / IS 1200 Pt-14', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, Math.round(areaSqm(p) / 55)), includedByDefault: true,
  })),
  item('08.04', '08', 'Fire-Rated Doors', '120-minute fire-rated galvanized steel door with panic bar & closer', 'Nos.', 'count', [34000, 5500, 600, 800], 0, 'IS 3614 / NBC Pt-4', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, totalFloorsCount(p) * 2), includedByDefault: p.floors >= 3 || p.buildingConfig === 'commercial_complex' || p.buildingConfig === 'hospital_healthcare',
  })),
  item('08.05', '08', 'Aluminium Windows', 'Powder-coated 3-track sliding aluminium windows with 5mm toughened glass', 'Sqm', 'area', [3800, 950, 120, 150], 3, 'IS 1200 Pt-14 / IS 1948', 'none', (p) => ({
    length: 1.5, width: 1.2, height: 0, count: Math.max(3, Math.round(areaSqm(p) / 24)), includedByDefault: true,
  })),
  item('08.06', '08', 'UPVC Windows', 'Multi-chambered UPVC sliding/casement windows with DGU/toughened glass', 'Sqm', 'area', [4900, 1100, 150, 180], 3, 'IS 1200 Pt-14', 'none', (p) => ({
    length: 1.5, width: 1.2, height: 0, count: Math.max(2, Math.round(areaSqm(p) / 30)), includedByDefault: p.spec === 'heavy',
  })),
  item('08.07', '08', 'Glass Windows', 'Fixed structural glazing / spider glazing curtain wall with 12mm glass', 'Sqm', 'area', [6200, 1450, 280, 220], 3, 'IS 1200 Pt-21', 'none', (p) => ({
    length: 3.0, width: 2.4, height: 0, count: Math.max(2, p.floors), includedByDefault: p.buildingConfig === 'commercial_complex',
  })),
  item('08.08', '08', 'Door Frames', 'Seasoned hardwood / WPC / pressed steel door chaukhat frames', 'Rmt', 'length', [720, 240, 30, 40], 3, 'IS 1200 Pt-14 / IS 4021', 'none', (p) => ({
    length: 5.1, width: 0, height: 0, count: Math.max(3, Math.round(areaSqm(p) / 20)), includedByDefault: true,
  })),
  item('08.09', '08', 'Door Hardware', 'SS 304 mortise locks, tower bolts, hinges, stoppers & hydraulic closers', 'Set', 'count', [2400, 450, 0, 50], 2, 'IS 1200 Pt-14', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(3, Math.round(areaSqm(p) / 20)), includedByDefault: true,
  })),
  item('08.10', '08', 'Ventilators', 'Toilet & utility exhaust louvered ventilators 600x450mm with glass', 'Nos.', 'count', [1650, 480, 40, 60], 2, 'IS 1200 Pt-14', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, Math.round(areaSqm(p) / 50)), includedByDefault: true,
  })),

  // ── CATEGORY 09 – PAINTING (9 items) ────────────────────────────────────────
  item('09.01', '09', 'Interior Primer', '1 coat water-thinnable cement primer on plastered interior surfaces', 'Sqm', 'area', [28, 32, 4, 4], 5, 'IS 1200 Pt-13', 'primer', (p) => ({
    length: Number((perimeterM(p) * 2.6).toFixed(1)), width: floorHeightM(p), height: 0, count: totalFloorsCount(p), includedByDefault: true,
  })),
  item('09.02', '09', 'Exterior Primer', '1 coat alkali-resistant exterior primer on weather-exposed masonry', 'Sqm', 'area', [34, 38, 6, 4], 5, 'IS 1200 Pt-13', 'primer', (p) => ({
    length: perimeterM(p), width: floorHeightM(p), height: 0, count: totalFloorsCount(p), includedByDefault: true,
  })),
  item('09.03', '09', 'Wall Putty', 'Finish coat acrylic putty touch-up & sanding (if not covered in Cat 05)', 'Sqm', 'area', [28, 42, 4, 4], 5, 'IS 1200 Pt-13', 'putty', (p) => ({
    length: Number((perimeterM(p) * 1.2).toFixed(1)), width: floorHeightM(p), height: 0, count: totalFloorsCount(p), includedByDefault: false,
  })),
  item('09.04', '09', 'Interior Emulsion', '2+ coats washable acrylic interior plastic emulsion paint', 'Sqm', 'area', [68, 62, 8, 5], 5, 'IS 1200 Pt-13 / IS 15489', 'paint', (p) => ({
    length: Number((perimeterM(p) * 2.6).toFixed(1)), width: floorHeightM(p), height: 0, count: totalFloorsCount(p), includedByDefault: true,
  })),
  item('09.05', '09', 'Exterior Paint', '2 coats 100% acrylic anti-algal exterior weatherproof emulsion', 'Sqm', 'area', [88, 68, 12, 6], 5, 'IS 1200 Pt-13', 'paint', (p) => ({
    length: perimeterM(p), width: floorHeightM(p), height: 0, count: totalFloorsCount(p), includedByDefault: true,
  })),
  item('09.06', '09', 'Enamel Paint', '2 coats synthetic enamel paint over 1 coat primer on wood/MS grilles', 'Sqm', 'area', [75, 85, 8, 5], 5, 'IS 1200 Pt-13', 'paint', (p) => ({
    length: Number((areaSqm(p) * 0.14).toFixed(1)), width: 1, height: 0, count: 1, includedByDefault: true,
  })),
  item('09.07', '09', 'Wood Polish', 'Melamine / PU matte wood polish on main doors and timber frames', 'Sqm', 'area', [260, 290, 15, 10], 5, 'IS 1200 Pt-15', 'none', (p) => ({
    length: 4.5, width: 2.1, height: 0, count: Math.max(1, p.floors), includedByDefault: p.spec !== 'economic',
  })),
  item('09.08', '09', 'Metal Painting', '2 coats epoxy/synthetic enamel over zinc-chromate primer on trusses & gates', 'Sqm', 'area', [95, 90, 12, 8], 5, 'IS 1200 Pt-13', 'paint', (p) => ({
    length: Number((areaSqm(p) * (p.structuralSystem === 'peb_steel_frame' ? 0.85 : 0.08)).toFixed(1)), width: 1, height: 0, count: 1, includedByDefault: p.structuralSystem === 'peb_steel_frame' || isHeavyConfig(p),
  })),
  item('09.09', '09', 'Texture Paint', 'Architectural exterior/accent roller texture coating', 'Sqm', 'area', [185, 145, 15, 10], 5, 'IS 1200 Pt-13', 'none', (p) => ({
    length: Number((perimeterM(p) * 0.3).toFixed(1)), width: floorHeightM(p), height: 0, count: totalFloorsCount(p), includedByDefault: false,
  })),

  // ── CATEGORY 10 – FALSE CEILING & INTERIOR (9 items) ────────────────────────
  item('10.01', '10', 'Gypsum Ceiling', '12.5mm gypsum board false ceiling on GI perimeter & intermediate channels', 'Sqm', 'area', [590, 290, 30, 30], 5, 'IS 2095 / IS 1200 Pt-12', 'gypsum_board', (p) => ({
    length: Number(Math.sqrt(footprintSqm(p) * 0.55).toFixed(2)), width: Number(Math.sqrt(footprintSqm(p) * 0.55).toFixed(2)), height: 0, count: p.floors, includedByDefault: p.spec !== 'economic',
  })),
  item('10.02', '10', 'POP Ceiling', '12mm Plaster of Paris false ceiling on GI chicken mesh & framing', 'Sqm', 'area', [540, 340, 25, 25], 5, 'IS 1200 Pt-12', 'none', (p) => ({
    length: 5.0, width: 4.0, height: 0, count: p.floors, includedByDefault: false,
  })),
  item('10.03', '10', 'Grid Ceiling', '600x600mm modular T-grid Armstrong/equivalent office ceiling', 'Sqm', 'area', [620, 220, 20, 25], 5, 'IS 1200 Pt-21', 'none', (p) => ({
    length: Number(Math.sqrt(footprintSqm(p) * 0.65).toFixed(2)), width: Number(Math.sqrt(footprintSqm(p) * 0.65).toFixed(2)), height: 0, count: p.floors, includedByDefault: p.buildingConfig === 'commercial_complex' || p.buildingConfig === 'institutional_campus',
  })),
  item('10.04', '10', 'Mineral Fibre Ceiling', '15mm acoustic mineral fibre board ceiling in offices/hospitals', 'Sqm', 'area', [780, 240, 20, 25], 5, 'IS 1200 Pt-21', 'none', (p) => ({
    length: 6.0, width: 5.0, height: 0, count: p.floors, includedByDefault: p.buildingConfig === 'hospital_healthcare',
  })),
  item('10.05', '10', 'PVC Ceiling', 'Moisture-resistant 8mm PVC panel ceiling for balconies, toilets & canopies', 'Sqm', 'area', [420, 190, 15, 20], 5, 'IS 1200 Pt-21', 'none', (p) => ({
    length: 3.0, width: 2.0, height: 0, count: Math.max(1, p.floors), includedByDefault: false,
  })),
  item('10.06', '10', 'Wooden Ceiling', 'Veneered/WPC slatted acoustic ceiling in lobbies and feature rooms', 'Sqm', 'area', [2400, 650, 40, 50], 5, 'IS 1200 Pt-21', 'none', (p) => ({
    length: 4.0, width: 3.0, height: 0, count: 1, includedByDefault: p.spec === 'heavy' && p.buildingConfig === 'hospitality_public',
  })),
  item('10.07', '10', 'Wall Panelling', 'Fluted WPC / laminated MDF decorative wall panelling on framing', 'Sqm', 'area', [1850, 520, 35, 40], 5, 'IS 1200 Pt-21', 'none', (p) => ({
    length: 4.0, width: 2.8, height: 0, count: 1, includedByDefault: p.spec === 'heavy',
  })),
  item('10.08', '10', 'Glass Partitions', '12mm toughened frameless office glass partitions with patch fittings', 'Sqm', 'area', [3900, 850, 80, 120], 3, 'IS 1200 Pt-21', 'none', (p) => ({
    length: 8.0, width: 2.8, height: 0, count: p.floors, includedByDefault: p.buildingConfig === 'commercial_complex',
  })),
  item('10.09', '10', 'Acoustic Panels', 'Fabric-wrapped mineral wool acoustic wall panels (NRC 0.85)', 'Sqm', 'area', [2100, 580, 35, 45], 5, 'IS 1200 Pt-21', 'none', (p) => ({
    length: 10.0, width: 2.8, height: 0, count: 1, includedByDefault: p.structuralSystem === 'composite_steel_rcc' && p.floorHeightFt >= 18,
  })),

  // ── CATEGORY 11 – PLUMBING (15 items) ───────────────────────────────────────
  item('11.01', '11', 'CPVC Pipes', 'Concealed/exposed SDR-11 CPVC hot & cold water pipes (20-40mm)', 'Rmt', 'length', [195, 115, 15, 12], 5, 'IS 15778 / IS 1200 Pt-16', 'cpvc_pipe', (p) => ({
    length: Math.max(25, Math.round(areaSqm(p) * 0.45)), width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('11.02', '11', 'UPVC Pipes', 'Schedule 40/80 UPVC cold water distribution & riser pipes', 'Rmt', 'length', [165, 95, 12, 12], 5, 'IS 4985 / IS 1200 Pt-16', 'upvc_pipe', (p) => ({
    length: Math.max(20, Math.round(areaSqm(p) * 0.3)), width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('11.03', '11', 'PPR Pipes', 'PN-16/20 fusion-welded PPR chilled/hot water header pipes', 'Rmt', 'length', [280, 140, 25, 15], 5, 'IS 15801 / IS 1200 Pt-16', 'none', (p) => ({
    length: Math.max(15, Math.round(areaSqm(p) * 0.15)), width: 0, height: 0, count: 1, includedByDefault: p.buildingConfig === 'hospital_healthcare' || p.buildingConfig === 'hospitality_public',
  })),
  item('11.04', '11', 'HDPE Pipes', 'PN-10 PE-100 HDPE underground water main supply line', 'Rmt', 'length', [310, 130, 30, 20], 4, 'IS 4984 / IS 1200 Pt-16', 'none', (p) => ({
    length: Math.max(15, Math.round(perimeterM(p) * 0.6)), width: 0, height: 0, count: 1, includedByDefault: plotSqm(p) > 300,
  })),
  item('11.05', '11', 'Pipe Fittings', 'Elbows, tees, reducers, brass MTA/FTA & solvent cement', 'Nos.', 'count', [120, 45, 0, 5], 5, 'IS 1200 Pt-16', 'plumbing_fitting', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(25, Math.round(areaSqm(p) * 0.65)), includedByDefault: true,
  })),
  item('11.06', '11', 'Valves', 'Brass/gunmetal ball valves, NRVs & pressure reducing valves (PRV)', 'Nos.', 'count', [950, 220, 0, 20], 2, 'IS 1200 Pt-16', 'plumbing_valve', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(4, totalFloorsCount(p) * 3), includedByDefault: true,
  })),
  item('11.07', '11', 'Water Pumps', 'Centrifugal/hydro-pneumatic booster & transfer pump sets with panel', 'Nos.', 'count', [18500, 3500, 500, 400], 0, 'IS 1200 Pt-16', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: p.floors >= 3 ? 2 : 1, includedByDefault: true,
  })),
  item('11.08', '11', 'Water Tanks', 'Triple-layer UV-stabilized LLDPE overhead storage tanks (1000L unit)', 'Nos.', 'count', [9500, 1500, 200, 350], 0, 'IS 12701 / IS 1200 Pt-16', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, Math.ceil(areaSqm(p) / 140)), includedByDefault: true,
  })),
  item('11.09', '11', 'Wash Basins', 'Vitreous china counter/pedestal wash basin with bottle trap & waste', 'Nos.', 'count', [4200, 950, 50, 120], 2, 'IS 2556 / IS 1200 Pt-19', 'sanitary_fixture', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, Math.round(areaSqm(p) / 55)), includedByDefault: true,
  })),
  item('11.10', '11', 'Water Closets', 'Wall-hung/floor-mounted EWC with concealed/dual-flush cistern', 'Nos.', 'count', [7800, 1350, 100, 200], 2, 'IS 2556 / IS 1200 Pt-19', 'sanitary_fixture', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, Math.round(areaSqm(p) / 55)), includedByDefault: true,
  })),
  item('11.11', '11', 'Urinals', 'Sensor/manual ceramic urinal with spreader and partition', 'Nos.', 'count', [5400, 1100, 50, 150], 2, 'IS 2556 / IS 1200 Pt-19', 'sanitary_fixture', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, totalFloorsCount(p) * 2), includedByDefault: p.buildingConfig === 'commercial_complex' || p.buildingConfig === 'institutional_campus' || p.buildingConfig === 'hospitality_public',
  })),
  item('11.12', '11', 'Faucets', 'CP brass bib cocks, pillar cocks, angle valves & health faucets', 'Nos.', 'count', [1650, 320, 0, 30], 2, 'IS 1200 Pt-19', 'sanitary_fixture', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(4, Math.round(areaSqm(p) / 18)), includedByDefault: true,
  })),
  item('11.13', '11', 'Shower Systems', 'Concealed single-lever diverter with overhead rain shower & spout', 'Set', 'count', [6200, 1200, 50, 100], 2, 'IS 1200 Pt-19', 'sanitary_fixture', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, Math.round(areaSqm(p) / 65)), includedByDefault: p.buildingConfig === 'independent_house' || p.buildingConfig === 'duplex_villa' || p.buildingConfig === 'multi_storey_apartment' || p.buildingConfig === 'hospitality_public',
  })),
  item('11.14', '11', 'Kitchen Sinks', 'SS 304 single/double bowl sound-deadened sink with coupling', 'Nos.', 'count', [4800, 950, 50, 120], 2, 'IS 13983 / IS 1200 Pt-19', 'sanitary_fixture', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, p.floors), includedByDefault: p.buildingConfig === 'independent_house' || p.buildingConfig === 'duplex_villa' || p.buildingConfig === 'multi_storey_apartment',
  })),
  item('11.15', '11', 'Geysers', '25L BEE 5-star electric storage water heater with safety valve', 'Nos.', 'count', [8500, 850, 50, 150], 0, 'IS 2082', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, Math.round(areaSqm(p) / 70)), includedByDefault: p.spec !== 'economic',
  })),

  // ── CATEGORY 12 – DRAINAGE & SEWERAGE (11 items) ────────────────────────────
  item('12.01', '12', 'Soil Pipes', '110mm SWR Type-B uPVC soil stack pipes with rubber ring joints', 'Rmt', 'length', [380, 165, 15, 20], 5, 'IS 13592 / IS 1200 Pt-16', 'upvc_pipe', (p) => ({
    length: Math.max(15, Math.round(totalFloorsCount(p) * 14)), width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('12.02', '12', 'Waste Pipes', '75mm SWR Type-B uPVC greywater/sullage vertical & horizontal lines', 'Rmt', 'length', [270, 145, 15, 15], 5, 'IS 13592 / IS 1200 Pt-16', 'upvc_pipe', (p) => ({
    length: Math.max(18, Math.round(totalFloorsCount(p) * 16)), width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('12.03', '12', 'Rainwater Pipes', '110mm UV-stabilized SWR/uPVC terrace rainwater down-take pipes', 'Rmt', 'length', [340, 140, 15, 18], 5, 'IS 13592 / IS 1200 Pt-16', 'upvc_pipe', (p) => ({
    length: Math.max(12, Math.round(totalFloorsCount(p) * floorHeightM(p) * 4)), width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('12.04', '12', 'Manholes', 'Brick/RCC sewer manhole 900x900mm with SFRC heavy-duty cover', 'Nos.', 'count', [8500, 3200, 250, 450], 0, 'IS 1200 Pt-16 / IS 4111', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, Math.round(perimeterM(p) / 14)), includedByDefault: true,
  })),
  item('12.05', '12', 'Inspection Chambers', 'Brick/polypropylene inspection chamber 450x450mm with CI/SFRC cover', 'Nos.', 'count', [3400, 1250, 100, 180], 0, 'IS 1200 Pt-16', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, Math.round(perimeterM(p) / 10)), includedByDefault: true,
  })),
  item('12.06', '12', 'Floor Traps', '110x75mm uPVC nahani/floor traps with SS 304 cockroach-proof grating', 'Nos.', 'count', [480, 190, 0, 15], 3, 'IS 1200 Pt-16', 'plumbing_fitting', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, Math.round(areaSqm(p) / 35)), includedByDefault: true,
  })),
  item('12.07', '12', 'Gully Traps', '150x100mm stoneware/uPVC gully trap with brick masonry chamber', 'Nos.', 'count', [1250, 580, 0, 50], 2, 'IS 1200 Pt-16', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, Math.round(areaSqm(p) / 80)), includedByDefault: true,
  })),
  item('12.08', '12', 'Septic Tank', 'RCC/Brick masonry 2-chamber septic tank with baffle wall & soak pit', 'Nos.', 'count', [48000, 18500, 2500, 3000], 0, 'IS 2470 / IS 1200 Pt-16', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: p.buildingConfig === 'independent_house' || p.buildingConfig === 'civil_infrastructure',
  }), { requiresEngineeringVerification: true }),
  item('12.09', '12', 'STP', 'Packaged/MBBR Sewage Treatment Plant (modular KLD capacity)', 'Nos.', 'count', [380000, 65000, 25000, 15000], 0, 'CPHEEO / NBC', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: areaSqm(p) >= 1200,
  }), { requiresEngineeringVerification: true }),
  item('12.10', '12', 'Stormwater Drainage', 'Peripheral RCC/brick saucer & covered storm drain with gratings', 'Rmt', 'length', [950, 480, 60, 80], 4, 'IS 1200 Pt-16', 'none', (p) => ({
    length: perimeterM(p), width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('12.11', '12', 'Rainwater Harvesting', 'Desilting chamber & percolation recharge borewell pit with filter media', 'Nos.', 'count', [28000, 9500, 3500, 1500], 0, 'CGWB / NBC Pt-9', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, Math.round(plotSqm(p) / 400)), includedByDefault: true,
  })),

  // ── CATEGORY 13 – ELECTRICAL (14 items) ─────────────────────────────────────
  item('13.01', '13', 'Wiring', 'FRLS insulated multi-strand copper wiring (1.5 / 2.5 / 4 sq.mm)', 'Rmt', 'length', [48, 26, 2, 2], 5, 'IS 694 / IS 1200 Pt-20', 'copper_wire', (p) => ({
    length: Math.max(120, Math.round(areaSqm(p) * 3.8)), width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('13.02', '13', 'Conduits', '20mm/25mm heavy-duty FRLS PVC recessed/surface conduits with bends', 'Rmt', 'length', [42, 34, 3, 2], 5, 'IS 9537 / IS 1200 Pt-20', 'pvc_conduit', (p) => ({
    length: Math.max(60, Math.round(areaSqm(p) * 1.6)), width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('13.03', '13', 'Cable Trays', 'Hot-dip galvanized perforated MS cable tray 150-300mm with suspenders', 'Rmt', 'length', [580, 210, 25, 30], 3, 'IS 1200 Pt-20', 'none', (p) => ({
    length: Math.max(15, Math.round(areaSqm(p) * 0.12)), width: 0, height: 0, count: 1, includedByDefault: p.buildingConfig === 'commercial_complex' || p.buildingConfig === 'industrial_shed_peb' || p.buildingConfig === 'hospital_healthcare',
  })),
  item('13.04', '13', 'Distribution Boards', '8/12-way TPN double-door metal-clad distribution board', 'Nos.', 'count', [4800, 1200, 100, 100], 0, 'IS 8623 / IS 1200 Pt-20', 'elec_db', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, totalFloorsCount(p)), includedByDefault: true,
  })),
  item('13.05', '13', 'LT Panels', 'Compartmentalized floor-standing LT main distribution panel (with meters)', 'Nos.', 'count', [65000, 9500, 1500, 2000], 0, 'IS 8623 / IS 1200 Pt-20', 'elec_db', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: areaSqm(p) >= 250 || p.buildingConfig === 'commercial_complex' || p.buildingConfig === 'industrial_shed_peb',
  }), { requiresEngineeringVerification: true }),
  item('13.06', '13', 'MCB', '6A to 32A C-curve SP/DP 10kA Miniature Circuit Breakers', 'Nos.', 'count', [240, 65, 0, 5], 2, 'IS/IEC 60898', 'elec_switch_socket', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(8, totalFloorsCount(p) * 8), includedByDefault: true,
  })),
  item('13.07', '13', 'MCCB', '100A-250A 4-pole 25kA/36kA Moulded Case Circuit Breaker incomer', 'Nos.', 'count', [7200, 650, 50, 100], 0, 'IS/IEC 60947-2', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, Math.ceil(totalFloorsCount(p) / 2)), includedByDefault: areaSqm(p) >= 200,
  })),
  item('13.08', '13', 'RCCB', '40A/63A 30mA sensitivity 4-pole/2-pole earth leakage RCCB', 'Nos.', 'count', [2450, 220, 0, 25], 0, 'IS 12640', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, totalFloorsCount(p)), includedByDefault: true,
  })),
  item('13.09', '13', 'Switches', '6A/16A polycarbonate modular switches with GI concealed box & plate', 'Nos.', 'count', [165, 95, 0, 5], 3, 'IS 3854 / IS 1200 Pt-20', 'elec_switch_socket', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(12, Math.round(areaSqm(p) * 0.35)), includedByDefault: true,
  })),
  item('13.10', '13', 'Sockets', '6A/16A shuttered modular power sockets (AC, geyser, kitchen, UPS)', 'Nos.', 'count', [260, 110, 0, 8], 3, 'IS 1293 / IS 1200 Pt-20', 'elec_switch_socket', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(8, Math.round(areaSqm(p) * 0.25)), includedByDefault: true,
  })),
  item('13.11', '13', 'LED Lights', 'Energy-efficient LED recessed panels, battens & downlighters', 'Nos.', 'count', [580, 145, 0, 15], 2, 'IS 16102', 'elec_light', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(10, Math.round(areaSqm(p) * 0.22)), includedByDefault: true,
  })),
  item('13.12', '13', 'Outdoor Lighting', 'IP65 LED bulkhead, gate pillar & boundary floodlights', 'Nos.', 'count', [1850, 380, 25, 45], 2, 'IS 1200 Pt-20', 'elec_light', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(4, Math.round(perimeterM(p) / 8)), includedByDefault: true,
  })),
  item('13.13', '13', 'Earthing', 'Chemical/GI plate earthing pit with masonry chamber & copper/GI strip', 'Nos.', 'count', [6800, 2200, 350, 250], 0, 'IS 3043 / IS 1200 Pt-20', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: areaSqm(p) >= 250 ? 4 : 2, includedByDefault: true,
  })),
  item('13.14', '13', 'Lightning Protection', 'ESE / Conventional copper lightning arrester with down-conductor', 'Set', 'count', [22000, 5500, 800, 500], 0, 'IS/IEC 62305', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: p.floors >= 3 || isHeavyConfig(p),
  })),

  // ── CATEGORY 14 – ELV SYSTEMS (9 items) ─────────────────────────────────────
  item('14.01', '14', 'CCTV', '4MP IP PoE dome/bullet cameras with NVR, PoE switch & Cat6 cabling', 'Nos.', 'count', [5200, 1200, 150, 100], 0, 'ELV / NBC', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(4, totalFloorsCount(p) * 3), includedByDefault: true,
  })),
  item('14.02', '14', 'LAN Networking', 'Cat6 UTP structured cabling points with I/O box, patch panel & rack', 'Nos.', 'count', [1450, 420, 40, 30], 3, 'TIA-568 / ELV', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(4, Math.round(areaSqm(p) / 35)), includedByDefault: true,
  })),
  item('14.03', '14', 'Wi-Fi', 'Ceiling-mounted enterprise dual-band Wi-Fi access points with cabling', 'Nos.', 'count', [7500, 950, 100, 80], 0, 'ELV', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, totalFloorsCount(p) * 2), includedByDefault: true,
  })),
  item('14.04', '14', 'Intercom', 'EPABX / IP intercom cabling and handset points', 'Nos.', 'count', [1800, 450, 30, 30], 2, 'ELV', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, totalFloorsCount(p) * 2), includedByDefault: p.buildingConfig === 'multi_storey_apartment' || p.buildingConfig === 'commercial_complex',
  })),
  item('14.05', '14', 'Video Door Phone', '7-inch colour IP video door phone kit with outdoor bell camera', 'Set', 'count', [8500, 1500, 100, 100], 0, 'ELV', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, p.floors), includedByDefault: p.buildingConfig === 'independent_house' || p.buildingConfig === 'duplex_villa',
  })),
  item('14.06', '14', 'Access Control', 'RFID/EM lock door access controller with exit push button', 'Nos.', 'count', [11500, 2200, 150, 150], 0, 'ELV', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, totalFloorsCount(p)), includedByDefault: p.buildingConfig === 'commercial_complex' || p.buildingConfig === 'hospital_healthcare',
  })),
  item('14.07', '14', 'Biometric Systems', 'Fingerprint/face-recognition attendance & entry terminal', 'Nos.', 'count', [9800, 1400, 100, 100], 0, 'ELV', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, Math.ceil(totalFloorsCount(p) / 2)), includedByDefault: p.buildingConfig === 'commercial_complex' || p.buildingConfig === 'institutional_campus',
  })),
  item('14.08', '14', 'Public Address System', 'Ceiling speakers, zone amplifier & emergency voice evacuation PA', 'Nos.', 'count', [3200, 650, 80, 60], 0, 'NBC Pt-4 / ELV', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(4, Math.round(areaSqm(p) / 45)), includedByDefault: p.buildingConfig === 'commercial_complex' || p.buildingConfig === 'hospital_healthcare' || p.buildingConfig === 'institutional_campus',
  })),
  item('14.09', '14', 'BMS', 'Building Management System DDC controllers, sensors & workstation', 'Set', 'count', [240000, 45000, 8000, 5000], 0, 'NBC Pt-8 / BMS', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: areaSqm(p) >= 2500,
  }), { requiresEngineeringVerification: true }),

  // ── CATEGORY 15 – HVAC (11 items) ───────────────────────────────────────────
  item('15.01', '15', 'Split AC', '1.5/2.0 TR inverter split AC with copper piping & drain line', 'Nos.', 'count', [44000, 3800, 300, 500], 0, 'ISHRAE / BEE', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, Math.round(areaSqm(p) / 35)), includedByDefault: areaSqm(p) < 500,
  })),
  item('15.02', '15', 'VRF / VRV', 'VRF/VRV outdoor & indoor cassettes/ductable units (per TR)', 'Nos.', 'count', [58000, 9500, 1200, 1200], 0, 'ISHRAE', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(6, Math.round(areaSqm(p) / 18)), includedByDefault: areaSqm(p) >= 500 && areaSqm(p) < 3500,
  }), { requiresEngineeringVerification: true }),
  item('15.03', '15', 'Chillers', 'Water/air-cooled screw/centrifugal HVAC chiller plant (per plant set)', 'Set', 'count', [1250000, 180000, 45000, 35000], 0, 'ASHRAE / ISHRAE', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: areaSqm(p) >= 3500,
  }), { requiresEngineeringVerification: true }),
  item('15.04', '15', 'AHU', 'Double-skin Air Handling Unit with chilled water coil & VFD', 'Nos.', 'count', [195000, 28000, 5000, 4000], 0, 'ISHRAE', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, totalFloorsCount(p)), includedByDefault: areaSqm(p) >= 1500,
  })),
  item('15.05', '15', 'FCU', 'Chilled water Fan Coil Unit with 3-way motorized valve & thermostat', 'Nos.', 'count', [24000, 4500, 400, 400], 0, 'ISHRAE', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(4, Math.round(areaSqm(p) / 45)), includedByDefault: areaSqm(p) >= 3500,
  })),
  item('15.06', '15', 'Ducting', 'GI 20/22/24-gauge fabricated rectangular/spiral HVAC supply & return ducts', 'Sqm', 'area', [890, 360, 45, 45], 8, 'SMACNA / IS 655', 'none', (p) => ({
    length: Math.max(20, Math.round(areaSqm(p) * 0.35)), width: 1, height: 0, count: 1, includedByDefault: areaSqm(p) >= 500,
  })),
  item('15.07', '15', 'Diffusers', 'Powder-coated extruded aluminium 4-way supply & return ceiling diffusers', 'Nos.', 'count', [1450, 280, 0, 30], 2, 'ISHRAE', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(4, Math.round(areaSqm(p) / 25)), includedByDefault: areaSqm(p) >= 500,
  })),
  item('15.08', '15', 'Grilles', 'Extruded aluminium linear bar & double-deflection wall grilles', 'Nos.', 'count', [1150, 240, 0, 25], 2, 'ISHRAE', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(4, Math.round(areaSqm(p) / 35)), includedByDefault: areaSqm(p) >= 500,
  })),
  item('15.09', '15', 'Exhaust Fans', 'Toilet, kitchen & basement axial/inline exhaust ventilation fans', 'Nos.', 'count', [2800, 550, 40, 60], 0, 'NBC Pt-8', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, Math.round(areaSqm(p) / 50)), includedByDefault: true,
  })),
  item('15.10', '15', 'Fresh Air Systems', 'Treated Fresh Air (TFA) unit / ducted fresh air intake with pre-filters', 'Nos.', 'count', [65000, 12000, 1500, 1500], 0, 'ISHRAE / NBC', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, Math.ceil(totalFloorsCount(p) / 2)), includedByDefault: areaSqm(p) >= 800,
  })),
  item('15.11', '15', 'Duct Insulation', '13-19mm closed-cell nitrile rubber / fibreglass thermal acoustic insulation', 'Sqm', 'area', [380, 145, 10, 15], 8, 'ISHRAE / ECBC', 'none', (p) => ({
    length: Math.max(20, Math.round(areaSqm(p) * 0.35)), width: 1, height: 0, count: 1, includedByDefault: areaSqm(p) >= 500,
  })),

  // ── CATEGORY 16 – FIRE FIGHTING (12 items) ──────────────────────────────────
  item('16.01', '16', 'Fire Hydrant', '100/150mm MS Class-C wet riser & external yard hydrant valves with hose box', 'Nos.', 'count', [16500, 4200, 500, 400], 0, 'NBC Pt-4 / IS 3844', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, totalFloorsCount(p) * 2), includedByDefault: true,
  }), { requiresEngineeringVerification: true }),
  item('16.02', '16', 'Sprinkler System', 'Automatic pendant/upright 68°C sprinkler heads with MS branch piping', 'Nos.', 'count', [1350, 620, 80, 45], 3, 'IS 15105 / NBC Pt-4', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(12, Math.round(areaSqm(p) / 10)), includedByDefault: areaSqm(p) >= 500 || p.basementFloors > 0,
  }), { requiresEngineeringVerification: true }),
  item('16.03', '16', 'Fire Pumps', 'Main electric, diesel standby & jockey fire pump skid with NFPA panel', 'Set', 'count', [340000, 45000, 12000, 8000], 0, 'IS 15301 / NBC Pt-4', 'none', () => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: true,
  }), { requiresEngineeringVerification: true }),
  item('16.04', '16', 'Fire Water Tank', 'Dedicated static fire water storage tank / terrace booster allocation', 'Litre', 'count', [12, 5, 1, 0.5], 0, 'NBC Pt-4', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: areaSqm(p) >= 1000 ? 50000 : 20000, includedByDefault: true,
  })),
  item('16.05', '16', 'Hose Reel', 'Swinging-type 30m x 20mm rubber first-aid fire hose reel drum', 'Nos.', 'count', [9800, 1800, 150, 200], 0, 'IS 884 / NBC Pt-4', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, totalFloorsCount(p)), includedByDefault: true,
  })),
  item('16.06', '16', 'Fire Extinguishers', 'ABC 6kg & CO2 4.5kg ISI-marked portable fire extinguishers', 'Nos.', 'count', [3200, 250, 0, 50], 0, 'IS 15683 / IS 2190', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(4, totalFloorsCount(p) * 3), includedByDefault: true,
  })),
  item('16.07', '16', 'Smoke Detectors', 'Addressable optical photoelectric smoke detectors with FRLS armoured cable', 'Nos.', 'count', [2100, 550, 40, 30], 2, 'IS 2189 / NBC Pt-4', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(6, Math.round(areaSqm(p) / 25)), includedByDefault: true,
  })),
  item('16.08', '16', 'Heat Detectors', 'Rate-of-rise / fixed-temp heat detectors for kitchens, basements & DG rooms', 'Nos.', 'count', [1950, 520, 40, 30], 2, 'IS 2189', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, totalFloorsCount(p) * 2), includedByDefault: true,
  })),
  item('16.09', '16', 'Fire Alarm Panel', '2-loop/4-loop microprocessor addressable fire alarm control panel (FACP)', 'Nos.', 'count', [58000, 9500, 1000, 800], 0, 'IS 2189 / UL/EN54', 'none', () => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('16.10', '16', 'Manual Call Points', 'Break-glass manual call points & hooters at staircase exits', 'Nos.', 'count', [1850, 450, 30, 25], 0, 'IS 2189', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, totalFloorsCount(p) * 2), includedByDefault: true,
  })),
  item('16.11', '16', 'Fire Doors', 'Fire-check staircase shaft doors & smoke seals (additional to Cat 08)', 'Nos.', 'count', [32000, 5200, 500, 750], 0, 'IS 3614 / NBC Pt-4', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, totalFloorsCount(p)), includedByDefault: false,
  })),
  item('16.12', '16', 'Emergency Lighting', '3-hour battery-backed LED exit signage & escape route emergency luminaires', 'Nos.', 'count', [1650, 320, 0, 25], 0, 'NBC Pt-4', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(4, totalFloorsCount(p) * 3), includedByDefault: true,
  })),

  // ── CATEGORY 17 – LIFTS (7 items) ───────────────────────────────────────────
  item('17.01', '17', 'Passenger Lift', '8/10-passenger MRL gearless VVVF elevator with ARD', 'Nos.', 'count', [950000, 145000, 25000, 20000], 0, 'IS 14665 / NBC Pt-8', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: areaSqm(p) >= 1500 ? 2 : 1, includedByDefault: true,
  }), { requiresEngineeringVerification: true }),
  item('17.02', '17', 'Service Lift', '13-passenger / 884 kg service & utility elevator', 'Nos.', 'count', [1150000, 165000, 30000, 25000], 0, 'IS 14665', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: areaSqm(p) >= 1500,
  }), { requiresEngineeringVerification: true }),
  item('17.03', '17', 'Fire Lift', 'Fireman-mode compliant elevator with 2-hr fire-rated landing doors', 'Nos.', 'count', [1350000, 185000, 35000, 25000], 0, 'NBC Pt-4 / IS 14665', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: p.floors >= 5,
  }), { requiresEngineeringVerification: true }),
  item('17.04', '17', 'Hospital Lift', '20/26-passenger stretcher-compliant hospital bed elevator', 'Nos.', 'count', [1550000, 210000, 40000, 30000], 0, 'IS 14665 / NBC', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: p.buildingConfig === 'hospital_healthcare',
  }), { requiresEngineeringVerification: true }),
  item('17.05', '17', 'Goods Lift', '2000 kg heavy-duty industrial/warehouse freight elevator', 'Nos.', 'count', [1400000, 195000, 38000, 30000], 0, 'IS 14665', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: p.buildingConfig === 'industrial_shed_peb' && p.floors >= 2,
  }), { requiresEngineeringVerification: true }),
  item('17.06', '17', 'Lift Cabin', 'SS 304 hairline/designer cabin interior upgrade, handrail & mirror', 'Nos.', 'count', [85000, 18000, 2000, 2000], 0, 'IS 14665', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: p.spec === 'heavy',
  })),
  item('17.07', '17', 'Lift Installation', 'Shaft scaffolding, commissioning, load testing & statutory lift license', 'Set', 'count', [15000, 45000, 12000, 3000], 0, 'IS 14665', 'none', () => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: true,
  })),

  // ── CATEGORY 18 – EXTERNAL DEVELOPMENT (10 items) ───────────────────────────
  item('18.01', '18', 'Boundary Wall', '2.1m high perimeter compound wall with RCC pillars, brickwork & coping', 'Rmt', 'length', [3800, 1650, 120, 180], 4, 'IS 1200 Pt-3', 'none', (p) => ({
    length: Number((4 * Math.sqrt(plotSqm(p))).toFixed(1)), width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('18.02', '18', 'Gates', 'Fabricated MS structural steel sliding/swing main entrance & wicket gates', 'Nos.', 'count', [42000, 9500, 1200, 1500], 0, 'IS 1200 Pt-8', 'none', () => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('18.03', '18', 'Internal Roads', 'M25/WMM internal driveway pavement with GSB sub-base', 'Sqm', 'area', [950, 340, 140, 90], 3, 'MORTH / IRC', 'none', (p) => ({
    length: Math.max(10, Number(((plotSqm(p) - footprintSqm(p)) * 0.4).toFixed(1))), width: 1, height: 0, count: 1, includedByDefault: plotSqm(p) > footprintSqm(p) * 1.15,
  })),
  item('18.04', '18', 'Interlocking Pavers', '60/80mm M35/M40 factory-made interlocking concrete paver blocks on sand bed', 'Sqm', 'area', [540, 210, 30, 45], 5, 'IS 15658 / IS 1200 Pt-17', 'none', (p) => ({
    length: Math.max(12, Number(((plotSqm(p) - footprintSqm(p)) * 0.35).toFixed(1))), width: 1, height: 0, count: 1, includedByDefault: true,
  })),
  item('18.05', '18', 'Kerb Stones', 'Precast M25 concrete kerb stones along driveways and planters', 'Rmt', 'length', [280, 120, 15, 25], 3, 'IRC / IS 1200 Pt-17', 'none', (p) => ({
    length: Number((perimeterM(p) * 0.8).toFixed(1)), width: 0, height: 0, count: 1, includedByDefault: plotSqm(p) > 250,
  })),
  item('18.06', '18', 'Parking', 'Covered/open parking bay marking, wheel stoppers & epoxy/paver surfacing', 'Sqm', 'area', [480, 180, 25, 30], 3, 'NBC / IS 1200', 'none', (p) => ({
    length: 5.0, width: 2.5, height: 0, count: Math.max(1, Math.round(areaSqm(p) / 90)), includedByDefault: true,
  })),
  item('18.07', '18', 'Landscaping', 'Good earth dressing, grass turfing, shrubs & planter beds', 'Sqm', 'area', [240, 145, 15, 25], 5, 'Horticulture / IS 1200', 'none', (p) => ({
    length: Math.max(8, Number(((plotSqm(p) - footprintSqm(p)) * 0.25).toFixed(1))), width: 1, height: 0, count: 1, includedByDefault: plotSqm(p) > footprintSqm(p) * 1.2,
  })),
  item('18.08', '18', 'Street Lighting', '4-6m GI octagonal poles with 30-60W LED street luminaires & armoured cable', 'Nos.', 'count', [14500, 3200, 600, 450], 0, 'IS 1200 Pt-20', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, Math.round(perimeterM(p) / 18)), includedByDefault: plotSqm(p) > 400,
  })),
  item('18.09', '18', 'External Drainage', 'Site peripheral storm drain & municipal sewer connection', 'Rmt', 'length', [780, 380, 50, 60], 3, 'IS 1200 Pt-16', 'none', (p) => ({
    length: Number((perimeterM(p) * 0.7).toFixed(1)), width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('18.10', '18', 'External Water Supply', 'Municipal/borewell external supply ring main with chamber & meter', 'Rmt', 'length', [340, 160, 25, 25], 4, 'IS 1200 Pt-16', 'none', (p) => ({
    length: Number((perimeterM(p) * 0.5).toFixed(1)), width: 0, height: 0, count: 1, includedByDefault: true,
  })),

  // ── CATEGORY 19 – KITCHEN & UTILITY (7 items) ───────────────────────────────
  item('19.01', '19', 'Kitchen Platform', 'RCC/Kadappa vertical supports & platform slab (75mm thick)', 'Rmt', 'length', [1450, 950, 60, 80], 4, 'IS 1200 Pt-2 & 11', 'none', (p) => ({
    length: 4.5, width: 0, height: 0, count: Math.max(1, p.floors), includedByDefault: true,
  })),
  item('19.02', '19', 'Granite Countertop', '18mm Jet Black / Quartz countertop with half-round edge moulding', 'Sqm', 'area', [2450, 780, 65, 70], 7, 'IS 1200 Pt-11', 'none', (p) => ({
    length: 4.5, width: 0.65, height: 0, count: Math.max(1, p.floors), includedByDefault: true,
  })),
  item('19.03', '19', 'Kitchen Sink', 'Heavy-duty SS 304 sink installation with pull-out faucet & trap', 'Nos.', 'count', [5500, 950, 0, 100], 0, 'IS 13983', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, p.floors), includedByDefault: true,
  })),
  item('19.04', '19', 'Kitchen Cabinets', '18mm BWP marine ply base & wall modular cabinets with soft-close hardware', 'Sqft', 'area', [1350, 420, 45, 55], 5, 'IS 710 / IS 1200 Pt-21', 'none', (p) => ({
    length: 14, width: 4.5, height: 0, count: Math.max(1, p.floors), includedByDefault: p.spec !== 'economic',
  })),
  item('19.05', '19', 'Chimney', '1200 m³/hr auto-clean kitchen exhaust hood with ducting to exterior wall', 'Nos.', 'count', [16500, 1800, 100, 200], 0, 'Utility', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, p.floors), includedByDefault: p.spec !== 'economic',
  })),
  item('19.06', '19', 'Utility Sink', 'Utility washing/dishwashing sink with granite shelf & washing machine point', 'Nos.', 'count', [3800, 850, 0, 80], 0, 'IS 1200 Pt-19', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, p.floors), includedByDefault: true,
  })),
  item('19.07', '19', 'Gas Pipeline', 'Copper/GI concealed LPG/PNG manifold piping with isolation valves', 'Rmt', 'length', [420, 220, 20, 15], 3, 'PNGRB / IS 1200', 'none', (p) => ({
    length: 8.0, width: 0, height: 0, count: Math.max(1, p.floors), includedByDefault: p.spec !== 'economic',
  })),

  // ── CATEGORY 20 – TESTING & COMMISSIONING (11 items) ────────────────────────
  item('20.01', '20', 'Concrete Cube Testing', '7-day & 28-day compressive strength testing of 150mm cubes (IS 516)', 'Set', 'count', [0, 650, 1200, 150], 0, 'IS 456 Cl.15 / IS 516', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(3, totalFloorsCount(p) * 3), includedByDefault: true,
  })),
  item('20.02', '20', 'Steel Testing', 'Tensile, bend & rebend lab testing of TMT bar lots per IS 1786', 'Set', 'count', [0, 800, 1800, 200], 0, 'IS 1786 / IS 1608', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, totalFloorsCount(p)), includedByDefault: true,
  })),
  item('20.03', '20', 'Soil Testing', 'Geotechnical borehole SPT & Safe Bearing Capacity (SBC) lab report', 'Nos.', 'count', [0, 4500, 12000, 1500], 0, 'IS 1892 / IS 6403', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: areaSqm(p) >= 300 ? 2 : 1, includedByDefault: true,
  })),
  item('20.04', '20', 'Waterproofing Testing', '48-72 hr ponding flood test on sunken slabs, balconies & terraces', 'Nos.', 'count', [0, 1500, 300, 0], 0, 'IS 1200 Pt-21', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(2, totalFloorsCount(p) * 2), includedByDefault: true,
  })),
  item('20.05', '20', 'Plumbing Testing', 'Hydrostatic pressure test (10 kg/cm²) & smoke/mirror sewer line test', 'Nos.', 'count', [0, 1800, 600, 0], 0, 'IS 1200 Pt-16', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, totalFloorsCount(p)), includedByDefault: true,
  })),
  item('20.06', '20', 'Electrical Testing', 'Megger insulation resistance, earth pit resistance & polarity testing', 'Nos.', 'count', [0, 2200, 900, 0], 0, 'IS 732 / CEA Regs', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: Math.max(1, totalFloorsCount(p)), includedByDefault: true,
  })),
  item('20.07', '20', 'HVAC Testing', 'CFM air balancing, pressure drop & thermal performance testing', 'Set', 'count', [0, 6500, 2500, 0], 0, 'ISHRAE / TAB', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: areaSqm(p) >= 500,
  })),
  item('20.08', '20', 'Fire System Testing', 'Hydro-test at 1.5x working pressure, pump auto-cut-in & alarm drill', 'Set', 'count', [0, 8500, 2500, 0], 0, 'NBC Pt-4', 'none', (p) => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: p.floors >= 3 || areaSqm(p) >= 500,
  })),
  item('20.09', '20', 'Equipment Commissioning', 'Integrated MEP commissioning of pumps, panels, lifts & backup systems', 'Set', 'count', [0, 9500, 2500, 0], 0, 'NBC', 'none', () => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: true,
  })),
  item('20.10', '20', 'Final Cleaning', 'Post-construction acid/steam tile wash, window glass & site debris clearance', 'Sqm', 'area', [12, 26, 6, 4], 0, 'Handover', 'none', (p) => ({
    length: Number(Math.sqrt(footprintSqm(p)).toFixed(2)), width: Number(Math.sqrt(footprintSqm(p)).toFixed(2)), height: 0, count: totalFloorsCount(p), includedByDefault: true,
  })),
  item('20.11', '20', 'Handover Documentation', 'As-built architectural/MEP drawings, test certificates & warranty manuals', 'Set', 'count', [2500, 6500, 500, 0], 0, 'IS / NBC', 'none', () => ({
    length: 0, width: 0, height: 0, count: 1, includedByDefault: true,
  })),
];
