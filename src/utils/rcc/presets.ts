// Categorized RCC Project Presets (Residential, Commercial, Institutional, Industrial, Infrastructure, Special)
// IMPORTANT: Presets generate editable preliminary sample configurations ONLY — NOT verified structural designs.

import type { ConcreteGradeCode } from './concreteCalculator';
import type { RCCElementType, SteelGradeCode } from './steelCalculator';
import type { MemberDimensionsPayload, ProjectFloor } from './boqCalculator';

export type RCCPresetCategory =
  | 'residential'
  | 'commercial'
  | 'institutional'
  | 'industrial'
  | 'infrastructure'
  | 'special';

export interface PresetMemberBlueprint {
  floorName: string;
  elementType: RCCElementType;
  description: string;
  quantity: number;
  mixGrade: ConcreteGradeCode;
  steelPercent: number;
  dimensions: MemberDimensionsPayload;
}

export interface RCCProjectPreset {
  id: string;
  name: string;
  category: RCCPresetCategory;
  projectTypeLabel: string;
  tag: string;
  defaultMixGrade: ConcreteGradeCode;
  defaultSteelGrade: SteelGradeCode;
  floors: ProjectFloor[];
  members: PresetMemberBlueprint[];
  disclaimerNote: string;
}

export const RCC_PRESET_CATEGORIES: Array<{ id: RCCPresetCategory; label: string }> = [
  { id: 'residential', label: 'Residential' },
  { id: 'commercial', label: 'Commercial' },
  { id: 'institutional', label: 'Institutional' },
  { id: 'industrial', label: 'Industrial' },
  { id: 'infrastructure', label: 'Infrastructure' },
  { id: 'special', label: 'Special Structures' },
];

function makeFloors(names: string[]): ProjectFloor[] {
  return names.map((name, i) => ({
    id: `fl_${i + 1}`,
    name,
    order: i + 1,
  }));
}

function emptyDims(overrides: Partial<MemberDimensionsPayload>): MemberDimensionsPayload {
  return {
    length: 4,
    width: 3,
    depthOrThick: 125,
    height: 3.0,
    diameter: 350,
    ...overrides,
  };
}

function buildingPreset(seed: {
  id: string;
  name: string;
  category: RCCPresetCategory;
  tag: string;
  floorNames: string[];
  footprintL: number;
  footprintW: number;
  colsPerFloor: number;
  colSizeMm: number;
  slabThickMm: number;
  mix: ConcreteGradeCode;
  steelGrade: SteelGradeCode;
  footingL?: number;
  footingD?: number;
  beamDepthMm?: number;
}): RCCProjectPreset {
  const fNames = seed.floorNames;
  const fBase = fNames[0];
  const fTop = fNames[fNames.length - 1];
  const members: PresetMemberBlueprint[] = [
    {
      floorName: fBase,
      elementType: seed.floorNames.length >= 4 ? 'raft_foundation' : 'footing',
      description: seed.floorNames.length >= 4 ? 'Sample Raft / Mat Pad (Editable)' : 'Sample Isolated Column Footings (Editable)',
      quantity: seed.floorNames.length >= 4 ? 1 : seed.colsPerFloor,
      mixGrade: seed.mix,
      steelPercent: seed.floorNames.length >= 4 ? 1.1 : 0.8,
      dimensions:
        seed.floorNames.length >= 4
          ? emptyDims({ length: seed.footprintL, width: seed.footprintW, depthOrThick: 450 })
          : emptyDims({ length: seed.footingL || 1.5, width: seed.footingL || 1.5, depthOrThick: seed.footingD || 400 }),
    },
  ];

  for (const fl of fNames) {
    members.push(
      {
        floorName: fl,
        elementType: 'column_rect',
        description: `${fl} RCC Columns (Sample)`,
        quantity: seed.colsPerFloor,
        mixGrade: seed.mix,
        steelPercent: 2.5,
        dimensions: emptyDims({ width: seed.colSizeMm, depthOrThick: seed.colSizeMm, height: 3.1 }),
      },
      {
        floorName: fl,
        elementType: 'beam',
        description: `${fl} Frame Beams (Sample)`,
        quantity: Math.max(4, Math.round(seed.colsPerFloor * 0.7)),
        mixGrade: seed.mix,
        steelPercent: 1.8,
        dimensions: emptyDims({ length: 4.5, width: 230, depthOrThick: seed.beamDepthMm || 380, slabThicknessDeduct: seed.slabThickMm }),
      },
      {
        floorName: fl,
        elementType: 'slab',
        description: `${fl} RCC Slab (Sample)`,
        quantity: 1,
        mixGrade: seed.mix,
        steelPercent: 1.0,
        dimensions: emptyDims({ length: seed.footprintL, width: seed.footprintW, depthOrThick: seed.slabThickMm }),
      }
    );
  }

  if (fNames.length >= 2) {
    members.push({
      floorName: fTop,
      elementType: 'stairs',
      description: 'RCC Staircase Flight (Sample)',
      quantity: fNames.length - 1,
      mixGrade: seed.mix,
      steelPercent: 1.2,
      dimensions: emptyDims({ width: 1.15, stepsCount: 18, tread: 250, riser: 165, waistThick: 140 }),
    });
  }

  return {
    id: seed.id,
    name: seed.name,
    category: seed.category,
    projectTypeLabel: seed.category.toUpperCase(),
    tag: seed.tag,
    defaultMixGrade: seed.mix,
    defaultSteelGrade: seed.steelGrade,
    floors: makeFloors(fNames),
    members,
    disclaimerNote: `Sample ${seed.name} configuration for preliminary budgeting only — member sizes and steel ratios must be replaced with approved structural drawings.`,
  };
}

export const RCC_PROJECT_PRESETS: RCCProjectPreset[] = [
  // RESIDENTIAL
  buildingPreset({ id: 'res_1bhk', name: '1BHK', category: 'residential', tag: 'G Only', floorNames: ['Ground Floor'], footprintL: 9, footprintW: 6.5, colsPerFloor: 9, colSizeMm: 230, slabThickMm: 125, mix: 'M20', steelGrade: 'Fe 500D' }),
  buildingPreset({ id: 'res_2bhk', name: '2BHK', category: 'residential', tag: 'G Only', floorNames: ['Ground Floor'], footprintL: 11, footprintW: 9, colsPerFloor: 12, colSizeMm: 300, slabThickMm: 125, mix: 'M20', steelGrade: 'Fe 500D' }),
  buildingPreset({ id: 'res_3bhk', name: '3BHK', category: 'residential', tag: 'G+1', floorNames: ['Ground Floor', 'First Floor'], footprintL: 12, footprintW: 10, colsPerFloor: 14, colSizeMm: 300, slabThickMm: 125, mix: 'M20', steelGrade: 'Fe 500D' }),
  buildingPreset({ id: 'res_ind', name: 'Independent House', category: 'residential', tag: 'G+1', floorNames: ['Ground Floor', 'First Floor'], footprintL: 13, footprintW: 9.5, colsPerFloor: 14, colSizeMm: 300, slabThickMm: 130, mix: 'M20', steelGrade: 'Fe 500D' }),
  buildingPreset({ id: 'res_villa', name: 'Villa', category: 'residential', tag: 'G+2', floorNames: ['Ground Floor', 'First Floor', 'Second Floor'], footprintL: 15, footprintW: 11, colsPerFloor: 16, colSizeMm: 350, slabThickMm: 140, mix: 'M25', steelGrade: 'Fe 500D', footingL: 1.8, footingD: 450, beamDepthMm: 450 }),
  buildingPreset({ id: 'res_apt', name: 'Apartment Building', category: 'residential', tag: 'B+G+3', floorNames: ['Basement', 'Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'], footprintL: 24, footprintW: 14, colsPerFloor: 24, colSizeMm: 450, slabThickMm: 150, mix: 'M25', steelGrade: 'Fe 550D', beamDepthMm: 500 }),

  // COMMERCIAL
  buildingPreset({ id: 'com_office', name: 'Office', category: 'commercial', tag: 'G+2', floorNames: ['Ground Floor', 'First Floor', 'Second Floor'], footprintL: 18, footprintW: 12, colsPerFloor: 18, colSizeMm: 400, slabThickMm: 150, mix: 'M25', steelGrade: 'Fe 500D', beamDepthMm: 500 }),
  buildingPreset({ id: 'com_shopping', name: 'Shopping Complex', category: 'commercial', tag: 'B+G+3', floorNames: ['Basement', 'Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'], footprintL: 28, footprintW: 18, colsPerFloor: 28, colSizeMm: 500, slabThickMm: 160, mix: 'M30', steelGrade: 'Fe 550D', beamDepthMm: 550 }),
  buildingPreset({ id: 'com_showroom', name: 'Retail Showroom', category: 'commercial', tag: 'G+1', floorNames: ['Ground Floor', 'First Floor'], footprintL: 16, footprintW: 12, colsPerFloor: 15, colSizeMm: 400, slabThickMm: 150, mix: 'M25', steelGrade: 'Fe 500D', beamDepthMm: 500 }),
  buildingPreset({ id: 'com_hotel', name: 'Hotel', category: 'commercial', tag: 'B+G+3', floorNames: ['Basement', 'Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'], footprintL: 22, footprintW: 15, colsPerFloor: 24, colSizeMm: 450, slabThickMm: 150, mix: 'M25', steelGrade: 'Fe 550D', beamDepthMm: 500 }),
  buildingPreset({ id: 'com_bldg', name: 'Commercial Building', category: 'commercial', tag: 'G+2', floorNames: ['Ground Floor', 'First Floor', 'Second Floor'], footprintL: 20, footprintW: 14, colsPerFloor: 20, colSizeMm: 450, slabThickMm: 150, mix: 'M25', steelGrade: 'Fe 500D', beamDepthMm: 500 }),

  // INSTITUTIONAL
  buildingPreset({ id: 'inst_school', name: 'School', category: 'institutional', tag: 'G+2', floorNames: ['Ground Floor', 'First Floor', 'Second Floor'], footprintL: 30, footprintW: 12, colsPerFloor: 24, colSizeMm: 380, slabThickMm: 150, mix: 'M25', steelGrade: 'Fe 500D', beamDepthMm: 480 }),
  buildingPreset({ id: 'inst_college', name: 'College', category: 'institutional', tag: 'G+3', floorNames: ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'], footprintL: 36, footprintW: 15, colsPerFloor: 30, colSizeMm: 450, slabThickMm: 150, mix: 'M25', steelGrade: 'Fe 550D', beamDepthMm: 520 }),
  buildingPreset({ id: 'inst_hospital', name: 'Hospital', category: 'institutional', tag: 'B+G+3', floorNames: ['Basement', 'Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'], footprintL: 34, footprintW: 18, colsPerFloor: 32, colSizeMm: 500, slabThickMm: 160, mix: 'M30', steelGrade: 'Fe 550D', beamDepthMm: 550 }),
  buildingPreset({ id: 'inst_hostel', name: 'Hostel', category: 'institutional', tag: 'G+3', floorNames: ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'], footprintL: 28, footprintW: 12, colsPerFloor: 24, colSizeMm: 400, slabThickMm: 140, mix: 'M25', steelGrade: 'Fe 500D', beamDepthMm: 450 }),
  buildingPreset({ id: 'inst_auditorium', name: 'Auditorium', category: 'institutional', tag: 'Long Span', floorNames: ['Ground Floor'], footprintL: 26, footprintW: 20, colsPerFloor: 18, colSizeMm: 500, slabThickMm: 175, mix: 'M30', steelGrade: 'Fe 550D', beamDepthMm: 650 }),
  buildingPreset({ id: 'inst_govt', name: 'Government Building', category: 'institutional', tag: 'G+2', floorNames: ['Ground Floor', 'First Floor', 'Second Floor'], footprintL: 26, footprintW: 15, colsPerFloor: 24, colSizeMm: 420, slabThickMm: 150, mix: 'M25', steelGrade: 'Fe 500D', beamDepthMm: 500 }),

  // INDUSTRIAL
  buildingPreset({ id: 'ind_factory', name: 'Factory', category: 'industrial', tag: 'Heavy Slab', floorNames: ['Ground Floor'], footprintL: 35, footprintW: 20, colsPerFloor: 24, colSizeMm: 450, slabThickMm: 200, mix: 'M30', steelGrade: 'Fe 550D', beamDepthMm: 550 }),
  buildingPreset({ id: 'ind_warehouse', name: 'Warehouse', category: 'industrial', tag: 'Grade Slab', floorNames: ['Ground Floor'], footprintL: 40, footprintW: 22, colsPerFloor: 26, colSizeMm: 400, slabThickMm: 180, mix: 'M25', steelGrade: 'Fe 500D', beamDepthMm: 450 }),
  buildingPreset({ id: 'ind_workshop', name: 'Workshop', category: 'industrial', tag: 'G Only', floorNames: ['Ground Floor'], footprintL: 20, footprintW: 12, colsPerFloor: 14, colSizeMm: 350, slabThickMm: 160, mix: 'M25', steelGrade: 'Fe 500D' }),
  buildingPreset({ id: 'ind_bldg', name: 'Industrial Building', category: 'industrial', tag: 'G+1', floorNames: ['Ground Floor', 'First Floor'], footprintL: 30, footprintW: 16, colsPerFloor: 24, colSizeMm: 450, slabThickMm: 175, mix: 'M30', steelGrade: 'Fe 550D', beamDepthMm: 550 }),

  // INFRASTRUCTURE
  {
    id: 'inf_bridge',
    name: 'Bridge',
    category: 'infrastructure',
    projectTypeLabel: 'INFRASTRUCTURE',
    tag: 'M35 Pier+Deck',
    defaultMixGrade: 'M35',
    defaultSteelGrade: 'Fe 550D',
    floors: makeFloors(['Substructure', 'Superstructure']),
    members: [
      { floorName: 'Substructure', elementType: 'pile_cap', description: 'Bridge Pier Pile Caps (Sample)', quantity: 4, mixGrade: 'M35', steelPercent: 1.4, dimensions: emptyDims({ length: 4.5, width: 3.5, depthOrThick: 1000 }) },
      { floorName: 'Substructure', elementType: 'column_round', description: 'Circular Bridge Piers (Sample)', quantity: 8, mixGrade: 'M35', steelPercent: 2.5, dimensions: emptyDims({ diameter: 1200, height: 6.5 }) },
      { floorName: 'Superstructure', elementType: 'beam', description: 'Main RCC Deck Girders (Sample)', quantity: 6, mixGrade: 'M35', steelPercent: 2.2, dimensions: emptyDims({ length: 15, width: 450, depthOrThick: 1200, slabThicknessDeduct: 250 }) },
      { floorName: 'Superstructure', elementType: 'slab', description: 'Bridge Deck Slab (Sample)', quantity: 1, mixGrade: 'M35', steelPercent: 1.4, dimensions: emptyDims({ length: 15, width: 9.5, depthOrThick: 250 }) },
    ],
    disclaimerNote: 'Preliminary bridge quantity template only; IRC / IS 456 / geotechnical design governs actual piers and girders.',
  },
  {
    id: 'inf_culvert',
    name: 'Culvert',
    category: 'infrastructure',
    projectTypeLabel: 'INFRASTRUCTURE',
    tag: 'Box Culvert',
    defaultMixGrade: 'M30',
    defaultSteelGrade: 'Fe 500D',
    floors: makeFloors(['Box Culvert']),
    members: [
      { floorName: 'Box Culvert', elementType: 'raft_foundation', description: 'Culvert Bottom Slab (Sample)', quantity: 1, mixGrade: 'M30', steelPercent: 1.2, dimensions: emptyDims({ length: 8, width: 4, depthOrThick: 300 }) },
      { floorName: 'Box Culvert', elementType: 'rcc_wall', description: 'Culvert Side Walls (Sample)', quantity: 2, mixGrade: 'M30', steelPercent: 1.2, dimensions: emptyDims({ length: 8, height: 2.5, depthOrThick: 300 }) },
      { floorName: 'Box Culvert', elementType: 'slab', description: 'Culvert Top Deck Slab (Sample)', quantity: 1, mixGrade: 'M30', steelPercent: 1.3, dimensions: emptyDims({ length: 8, width: 4, depthOrThick: 300 }) },
    ],
    disclaimerNote: 'Sample box culvert geometry for preliminary budgeting only.',
  },
  {
    id: 'inf_retaining',
    name: 'Retaining Wall',
    category: 'infrastructure',
    projectTypeLabel: 'INFRASTRUCTURE',
    tag: 'Cantilever',
    defaultMixGrade: 'M25',
    defaultSteelGrade: 'Fe 500D',
    floors: makeFloors(['Retaining Structure']),
    members: [
      { floorName: 'Retaining Structure', elementType: 'strip_footing', description: 'Base Heel & Toe Slab (Sample)', quantity: 1, mixGrade: 'M25', steelPercent: 1.0, dimensions: emptyDims({ length: 20, width: 2.4, depthOrThick: 350 }) },
      { floorName: 'Retaining Structure', elementType: 'retaining_wall', description: 'Vertical Stem Wall (Sample)', quantity: 1, mixGrade: 'M25', steelPercent: 1.2, dimensions: emptyDims({ length: 20, height: 3.5, depthOrThick: 300 }) },
    ],
    disclaimerNote: 'Verify earth pressure, sliding, and overturning stability with a geotechnical/structural engineer.',
  },
  {
    id: 'inf_drain',
    name: 'RCC Drain',
    category: 'infrastructure',
    projectTypeLabel: 'INFRASTRUCTURE',
    tag: 'Storm Drain',
    defaultMixGrade: 'M25',
    defaultSteelGrade: 'Fe 500D',
    floors: makeFloors(['Drain Network']),
    members: [
      { floorName: 'Drain Network', elementType: 'strip_footing', description: 'Drain Bed Slab (Sample)', quantity: 1, mixGrade: 'M25', steelPercent: 0.8, dimensions: emptyDims({ length: 30, width: 1.4, depthOrThick: 150 }) },
      { floorName: 'Drain Network', elementType: 'rcc_wall', description: 'Drain Side Walls (Sample)', quantity: 2, mixGrade: 'M25', steelPercent: 0.9, dimensions: emptyDims({ length: 30, height: 1.0, depthOrThick: 150 }) },
    ],
    disclaimerNote: 'Preliminary storm drain RCC estimate; hydraulic section must be verified.',
  },
  {
    id: 'inf_road',
    name: 'RCC Road Components',
    category: 'infrastructure',
    projectTypeLabel: 'INFRASTRUCTURE',
    tag: 'Pavement',
    defaultMixGrade: 'M30',
    defaultSteelGrade: 'Fe 500D',
    floors: makeFloors(['Roadway']),
    members: [
      { floorName: 'Roadway', elementType: 'slab', description: 'RCC Pavement / Rigid Slab (Sample)', quantity: 1, mixGrade: 'M30', steelPercent: 0.7, dimensions: emptyDims({ length: 50, width: 7.0, depthOrThick: 200 }) },
      { floorName: 'Roadway', elementType: 'combined_beam', description: 'Edge Kerb & Shoulder Beams (Sample)', quantity: 2, mixGrade: 'M25', steelPercent: 0.9, dimensions: emptyDims({ length: 50, width: 200, depthOrThick: 300 }) },
    ],
    disclaimerNote: 'Preliminary IRC rigid pavement estimate; verify dowel/tie bar spacing per traffic ESAL.',
  },

  // SPECIAL STRUCTURES
  {
    id: 'spc_tank',
    name: 'Water Tank',
    category: 'special',
    projectTypeLabel: 'SPECIAL STRUCTURES',
    tag: 'IS 3370 M30',
    defaultMixGrade: 'M30',
    defaultSteelGrade: 'Fe 500D',
    floors: makeFloors(['Tank Structure']),
    members: [
      { floorName: 'Tank Structure', elementType: 'water_tank', description: 'RCC Water Retaining Tank (Sample)', quantity: 1, mixGrade: 'M30', steelPercent: 1.3, dimensions: emptyDims({ length: 6, width: 4, depthOrThick: 200, tankHeight: 2.8, tankBaseThick: 225, includeTopSlab: true }) },
    ],
    disclaimerNote: 'Water-retaining tank per IS 3370; requires crack-width check and waterstops.',
  },
  {
    id: 'spc_pool',
    name: 'Swimming Pool',
    category: 'special',
    projectTypeLabel: 'SPECIAL STRUCTURES',
    tag: 'Liquid Tank',
    defaultMixGrade: 'M30',
    defaultSteelGrade: 'Fe 500D',
    floors: makeFloors(['Pool Shell']),
    members: [
      { floorName: 'Pool Shell', elementType: 'water_tank', description: 'Swimming Pool RCC Shell (Sample)', quantity: 1, mixGrade: 'M30', steelPercent: 1.4, dimensions: emptyDims({ length: 12, width: 6, depthOrThick: 225, tankHeight: 1.6, tankBaseThick: 250, includeTopSlab: false }) },
    ],
    disclaimerNote: 'Preliminary pool shell quantity only; verify hydrostatic uplift & waterproofing details.',
  },
  {
    id: 'spc_compound',
    name: 'Compound Wall',
    category: 'special',
    projectTypeLabel: 'SPECIAL STRUCTURES',
    tag: 'Perimeter',
    defaultMixGrade: 'M20',
    defaultSteelGrade: 'Fe 500',
    floors: makeFloors(['Perimeter']),
    members: [
      { floorName: 'Perimeter', elementType: 'strip_footing', description: 'Compound Wall Grade Beam (Sample)', quantity: 1, mixGrade: 'M20', steelPercent: 0.8, dimensions: emptyDims({ length: 40, width: 0.3, depthOrThick: 300 }) },
      { floorName: 'Perimeter', elementType: 'column_rect', description: 'Boundary RCC Posts (Sample)', quantity: 14, mixGrade: 'M20', steelPercent: 1.6, dimensions: emptyDims({ width: 230, depthOrThick: 230, height: 2.2 }) },
      { floorName: 'Perimeter', elementType: 'compound_wall', description: 'RCC Compound Panels (Sample)', quantity: 1, mixGrade: 'M20', steelPercent: 0.8, dimensions: emptyDims({ length: 40, height: 1.8, depthOrThick: 125 }) },
    ],
    disclaimerNote: 'Preliminary compound wall estimate; verify wind/soil lateral stability.',
  },
];
