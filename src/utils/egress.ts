/**
 * Shared egress / occupant-load tables and helpers.
 *
 * Every value carries an explicit code reference. Only values that can be
 * traced to the cited clause are included; anything else is left to the user
 * with a "verify with the local fire authority" note.
 *
 *  - IBC 2021 Table 1004.5  (Maximum floor area allowances per occupant, ft²)
 *  - IBC 2021 §1005.3.1 / §1005.3.2 (egress capacity factors, in/occupant)
 *  - IBC 2021 §1006.3.2  (minimum number of exits by occupant load)
 *  - IBC 2021 §1005.5    (loss of one means of egress: remaining ≥ 50 %)
 *  - IBC 2021 §1010.1.1 (32 in min clear door width), §1011.2 (stair 44 in / 36 in < 50),
 *    Table 1020.3 (corridor 44 in / 36 in < 50, E > 100 occ 72 in, I-2 bed movement 96 in)
 *  - NBC 2016 Part 4 Table 3 (occupant load, m² per person)
 *  - NBC 2016 Part 4 Table 4 (occupants per 500 mm unit exit width)
 *
 * Results are indicative design aids, not an approval — the authority having
 * jurisdiction (local fire service / development authority) governs.
 */

import { SQFT_PER_SQM } from './civilMath';

export type EgressCode = 'IBC2021' | 'NBC2016';

export type NbcGroup =
  | 'residential'
  | 'educational'
  | 'institutional'
  | 'assembly'
  | 'business'
  | 'mercantile'
  | 'industrial'
  | 'storage'
  | 'hazardous';

export interface OccupantLoadFactor {
  id: string;
  code: EgressCode;
  label: string;
  /** Floor area per occupant, in `factorUnit` */
  factor: number;
  factorUnit: 'sqft' | 'sqm';
  /** IBC distinguishes net vs gross floor area */
  basis?: 'net' | 'gross';
  /** Clause reference shown to the user */
  ref: string;
  /** NBC occupancy group used for unit-exit-width lookups */
  nbcGroup?: NbcGroup;
}

/** IBC 2021 Table 1004.5 — subset of rows (ft² per occupant). */
export const IBC_2021_LOAD_FACTORS: OccupantLoadFactor[] = [
  { id: 'ibc_assembly_concentrated', code: 'IBC2021', label: 'Assembly – concentrated (chairs only, not fixed)', factor: 7, factorUnit: 'sqft', basis: 'net', ref: 'IBC 2021 Table 1004.5' },
  { id: 'ibc_assembly_standing', code: 'IBC2021', label: 'Assembly – standing space', factor: 5, factorUnit: 'sqft', basis: 'net', ref: 'IBC 2021 Table 1004.5' },
  { id: 'ibc_assembly_unconcentrated', code: 'IBC2021', label: 'Assembly – unconcentrated (tables and chairs)', factor: 15, factorUnit: 'sqft', basis: 'net', ref: 'IBC 2021 Table 1004.5' },
  { id: 'ibc_business', code: 'IBC2021', label: 'Business areas (offices)', factor: 150, factorUnit: 'sqft', basis: 'gross', ref: 'IBC 2021 Table 1004.5' },
  { id: 'ibc_classroom', code: 'IBC2021', label: 'Educational – classroom area', factor: 20, factorUnit: 'sqft', basis: 'net', ref: 'IBC 2021 Table 1004.5' },
  { id: 'ibc_exercise', code: 'IBC2021', label: 'Exercise rooms', factor: 50, factorUnit: 'sqft', basis: 'gross', ref: 'IBC 2021 Table 1004.5' },
  { id: 'ibc_industrial', code: 'IBC2021', label: 'Industrial areas', factor: 100, factorUnit: 'sqft', basis: 'gross', ref: 'IBC 2021 Table 1004.5' },
  { id: 'ibc_mercantile', code: 'IBC2021', label: 'Mercantile (sales areas)', factor: 60, factorUnit: 'sqft', basis: 'gross', ref: 'IBC 2021 Table 1004.5' },
  { id: 'ibc_residential', code: 'IBC2021', label: 'Residential', factor: 200, factorUnit: 'sqft', basis: 'gross', ref: 'IBC 2021 Table 1004.5' },
  { id: 'ibc_storage', code: 'IBC2021', label: 'Storage areas, mechanical equipment rooms', factor: 300, factorUnit: 'sqft', basis: 'gross', ref: 'IBC 2021 Table 1004.5' },
  { id: 'ibc_warehouse', code: 'IBC2021', label: 'Warehouses', factor: 500, factorUnit: 'sqft', basis: 'gross', ref: 'IBC 2021 Table 1004.5' },
];

/** NBC 2016 Part 4 Table 3 — occupant load (m² per person). */
export const NBC_2016_LOAD_FACTORS: OccupantLoadFactor[] = [
  { id: 'nbc_residential', code: 'NBC2016', label: 'Residential (Group A)', factor: 12.5, factorUnit: 'sqm', ref: 'NBC 2016 Part 4 Table 3', nbcGroup: 'residential' },
  { id: 'nbc_educational', code: 'NBC2016', label: 'Educational (Group B)', factor: 4, factorUnit: 'sqm', ref: 'NBC 2016 Part 4 Table 3', nbcGroup: 'educational' },
  { id: 'nbc_institutional', code: 'NBC2016', label: 'Institutional (Group C)', factor: 15, factorUnit: 'sqm', ref: 'NBC 2016 Part 4 Table 3', nbcGroup: 'institutional' },
  { id: 'nbc_assembly_seats', code: 'NBC2016', label: 'Assembly – with fixed or loose seats and dance floors (Group D)', factor: 0.6, factorUnit: 'sqm', ref: 'NBC 2016 Part 4 Table 3', nbcGroup: 'assembly' },
  { id: 'nbc_assembly_noseats', code: 'NBC2016', label: 'Assembly – without seating facilities, incl. dining rooms (Group D)', factor: 1.5, factorUnit: 'sqm', ref: 'NBC 2016 Part 4 Table 3', nbcGroup: 'assembly' },
  { id: 'nbc_business', code: 'NBC2016', label: 'Business (Group E)', factor: 10, factorUnit: 'sqm', ref: 'NBC 2016 Part 4 Table 3', nbcGroup: 'business' },
  { id: 'nbc_mercantile_street', code: 'NBC2016', label: 'Mercantile – street floor and sales basement (Group F)', factor: 3, factorUnit: 'sqm', ref: 'NBC 2016 Part 4 Table 3', nbcGroup: 'mercantile' },
  { id: 'nbc_mercantile_upper', code: 'NBC2016', label: 'Mercantile – upper sale floors (Group F)', factor: 6, factorUnit: 'sqm', ref: 'NBC 2016 Part 4 Table 3', nbcGroup: 'mercantile' },
  { id: 'nbc_industrial', code: 'NBC2016', label: 'Industrial (Group G)', factor: 10, factorUnit: 'sqm', ref: 'NBC 2016 Part 4 Table 3', nbcGroup: 'industrial' },
  { id: 'nbc_storage', code: 'NBC2016', label: 'Storage (Group H)', factor: 30, factorUnit: 'sqm', ref: 'NBC 2016 Part 4 Table 3', nbcGroup: 'storage' },
  { id: 'nbc_hazardous', code: 'NBC2016', label: 'Hazardous (Group J)', factor: 10, factorUnit: 'sqm', ref: 'NBC 2016 Part 4 Table 3', nbcGroup: 'hazardous' },
];

export const LOAD_FACTORS_BY_CODE: Record<EgressCode, OccupantLoadFactor[]> = {
  IBC2021: IBC_2021_LOAD_FACTORS,
  NBC2016: NBC_2016_LOAD_FACTORS,
};

export const EGRESS_CODE_LABELS: Record<EgressCode, string> = {
  IBC2021: 'IBC 2021 (International Building Code, USA)',
  NBC2016: 'NBC 2016 Part 4 (National Building Code of India)',
};

const isPositive = (n: number) => Number.isFinite(n) && n > 0;

/**
 * Occupant load = floor area ÷ load factor, rounded UP to a whole person
 * (a fractional occupant counts as one — IBC §1004.5 / NBC practice).
 * @param areaSqm floor area in m² (converted to the table's unit internally)
 */
export function calculateOccupantLoad(areaSqm: number, entry: OccupantLoadFactor): number {
  if (!isPositive(areaSqm) || !isPositive(entry.factor)) return 0;
  const area = entry.factorUnit === 'sqft' ? areaSqm * SQFT_PER_SQM : areaSqm;
  // Guard against float noise such as 300.0000001 → 301
  return Math.ceil(area / entry.factor - 1e-9);
}

/** IBC 2021 §1006.3.2 — minimum exits from a storey by occupant load. */
export function ibcMinimumExits(occupantLoad: number): { exits: number; note: string } {
  if (occupantLoad > 1000) return { exits: 4, note: 'IBC 2021 §1006.3.2: more than 1,000 occupants → 4 exits' };
  if (occupantLoad > 500) return { exits: 3, note: 'IBC 2021 §1006.3.2: 501–1,000 occupants → 3 exits' };
  if (occupantLoad >= 50) return { exits: 2, note: 'IBC 2021 §1006.3.2: 50–500 occupants → 2 exits' };
  return {
    exits: occupantLoad > 0 ? 1 : 0,
    note: 'A single exit may be permitted below 50 occupants only when IBC 2021 §1006.2.1 / Table 1006.2.1 conditions (occupancy, travel distance) are met; otherwise 2 are required.',
  };
}

export interface IbcEgressWidths {
  /** in/occupant used for stairways */
  stairFactorIn: number;
  /** in/occupant used for other egress components (doors, corridors, ramps) */
  otherFactorIn: number;
  /** Capacity-based required stair width (in), not less than the stair minimum */
  stairWidthIn: number;
  /** Capacity-based required width of other components (in) */
  otherWidthIn: number;
  /** IBC §1011.2 minimum stair width */
  minStairIn: number;
  /** IBC Table 1020.3 minimum corridor width (general case) */
  minCorridorIn: number;
  /** IBC §1010.1.1 minimum door clear width */
  minDoorClearIn: number;
}

/**
 * IBC 2021 §1005.3.1 (stairways 0.3 in/occ) and §1005.3.2 (other components 0.2 in/occ).
 * The exception (0.2 / 0.15) applies only to buildings — other than Group H and I-2 —
 * fully sprinklered (NFPA 13/13R) AND equipped with an emergency voice/alarm communication system.
 */
export function ibcEgressWidths(occupantLoad: number, sprinkleredWithVoiceAlarm: boolean): IbcEgressWidths {
  const load = isPositive(occupantLoad) ? occupantLoad : 0;
  const stairFactorIn = sprinkleredWithVoiceAlarm ? 0.2 : 0.3;
  const otherFactorIn = sprinkleredWithVoiceAlarm ? 0.15 : 0.2;
  const minStairIn = load < 50 ? 36 : 44;
  const minCorridorIn = load < 50 ? 36 : 44;
  return {
    stairFactorIn,
    otherFactorIn,
    stairWidthIn: Math.max(minStairIn, load * stairFactorIn),
    otherWidthIn: load * otherFactorIn,
    minStairIn,
    minCorridorIn,
    minDoorClearIn: 32,
  };
}

/**
 * Width per exit when `exits` equal exits share `totalRequired`:
 * each must carry its share, and per IBC 2021 §1005.5 losing any one exit must
 * leave at least 50 % of the required capacity.
 */
export function widthPerExit(totalRequired: number, exits: number, minimumEach: number): number {
  const n = Math.max(1, Math.floor(isPositive(exits) ? exits : 1));
  const total = isPositive(totalRequired) ? totalRequired : 0;
  const share = total / n;
  const lossOfOne = n > 1 ? (0.5 * total) / (n - 1) : total;
  return Math.max(minimumEach, share, lossOfOne);
}

/** NBC 2016 Part 4 Table 4 — occupants per unit exit width (500 mm). */
export const NBC_2016_OCCUPANTS_PER_UNIT_WIDTH: Record<NbcGroup, { stairs: number; ramps: number; doors: number }> = {
  residential: { stairs: 25, ramps: 50, doors: 75 },
  educational: { stairs: 25, ramps: 50, doors: 75 },
  institutional: { stairs: 25, ramps: 50, doors: 75 },
  assembly: { stairs: 40, ramps: 50, doors: 60 },
  business: { stairs: 50, ramps: 60, doors: 75 },
  mercantile: { stairs: 50, ramps: 60, doors: 75 },
  industrial: { stairs: 50, ramps: 60, doors: 75 },
  storage: { stairs: 50, ramps: 60, doors: 75 },
  hazardous: { stairs: 25, ramps: 30, doors: 40 },
};

/** NBC unit exit width (mm). A clear 250 mm counts as half a unit; less is not counted. */
export const NBC_UNIT_EXIT_WIDTH_MM = 500;

/**
 * Total clear exit width (mm) per NBC 2016 Part 4 Table 4, rounded up to half units (250 mm).
 * Minimum stair / corridor / door widths by occupancy are separate (NBC 2016 Part 4 cl. 4.4.2.4)
 * and must be checked against the code text.
 */
export function nbcEgressWidthsMm(occupantLoad: number, group: NbcGroup): { stairsMm: number; rampsMm: number; doorsMm: number } {
  const load = isPositive(occupantLoad) ? occupantLoad : 0;
  const per = NBC_2016_OCCUPANTS_PER_UNIT_WIDTH[group];
  const width = (perUnit: number) => (Math.ceil((load / perUnit) * 2 - 1e-9) / 2) * NBC_UNIT_EXIT_WIDTH_MM;
  return { stairsMm: width(per.stairs), rampsMm: width(per.ramps), doorsMm: width(per.doors) };
}

/** IBC 2021 Table 1020.3 — minimum corridor width (inches). */
export type IbcCorridorUse = 'general' | 'dwelling_unit' | 'educational' | 'i2_bed_movement' | 'ambulatory_care';

export function ibcMinimumCorridorWidthIn(use: IbcCorridorUse, occupantLoad: number): { widthIn: number; ref: string } {
  const ref = 'IBC 2021 Table 1020.3';
  switch (use) {
    case 'dwelling_unit':
      return { widthIn: 36, ref };
    case 'educational':
      // Group E corridors serving more than 100 occupants: 72 in
      if (occupantLoad > 100) return { widthIn: 72, ref };
      return { widthIn: occupantLoad < 50 ? 36 : 44, ref };
    case 'i2_bed_movement':
      return { widthIn: 96, ref };
    case 'ambulatory_care':
      return { widthIn: 72, ref };
    case 'general':
    default:
      return { widthIn: occupantLoad < 50 ? 36 : 44, ref };
  }
}
