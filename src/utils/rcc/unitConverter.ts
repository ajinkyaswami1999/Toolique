// Centralized Unit Conversions, Physical Constants & Validation Guards for RCC Engine
// Reuses Single Source of Truth constants from ../civilMath.

import {
  AGGREGATE_10MM_SPLIT,
  AGGREGATE_20MM_SPLIT,
  AGGREGATE_DENSITY_KG_M3,
  CEMENT_BAG_VOLUME_M3,
  CEMENT_BAG_WEIGHT_KG,
  CEMENT_DENSITY_KG_M3,
  CFT_PER_BRASS,
  CFT_PER_CUM,
  FEET_PER_METER,
  METERS_PER_FOOT,
  MM_PER_INCH,
  SAND_DENSITY_KG_M3,
  SQFT_PER_SQM,
  SQM_PER_SQFT,
  STEEL_DENSITY_KG_M3,
  STEEL_REBAR_DIVISOR,
  STEEL_REBAR_FACTOR,
  cftToBrass,
  cftToCum,
  cumToBrass,
  cumToCft,
  sqftToSqm,
  sqmToSqft,
} from '../civilMath';

export type UnitMode = 'metric' | 'feet';

export const RCC_CONSTANTS = {
  DRY_VOLUME_FACTOR_CONCRETE: 1.54,
  CEMENT_DENSITY_KG_M3,
  CEMENT_BAG_WEIGHT_KG,
  CEMENT_BAG_VOLUME_M3,
  STEEL_DENSITY_KG_M3,
  STEEL_REBAR_DIVISOR, // 162 per D^2 / 162 standard BBS formula
  STEEL_REBAR_FACTOR,  // 162.28 exact geometric factor
  SAND_DENSITY_KG_M3,
  AGGREGATE_DENSITY_KG_M3,
  AGGREGATE_20MM_SPLIT,
  AGGREGATE_10MM_SPLIT,
  PLYWOOD_SHEET_AREA_SQFT: 32, // 8ft x 4ft sheet
  DEFAULT_WATER_DENSITY_KG_L: 1.0,
  DEFAULT_ADMIXTURE_DENSITY_KG_L: 1.08,
  SQFT_PER_SQM,
  SQM_PER_SQFT,
  CFT_PER_CUM,
  CFT_PER_BRASS,
  FEET_PER_METER,
  METERS_PER_FOOT,
  MM_PER_INCH,
} as const;

export function sanitizeNonNegative(value: number, fallback = 0): number {
  if (!Number.isFinite(value) || value < 0) return fallback;
  return value;
}

export function sanitizePositive(value: number, fallback = 1): number {
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return value;
}

export function assertPositiveValue(value: number, fieldName: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${fieldName} must be greater than zero.`);
  }
}

export function assertNonNegativeValue(value: number, fieldName: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${fieldName} cannot be negative.`);
  }
}

/**
 * Converts a primary length dimension (meters in metric mode, feet in imperial mode) to meters.
 */
export function primaryToMeters(value: number, mode: UnitMode): number {
  const clean = sanitizeNonNegative(value, 0);
  return mode === 'feet' ? clean * METERS_PER_FOOT : clean;
}

/**
 * Converts a cross-section dimension (mm in metric mode, inches in imperial mode) to meters.
 */
export function sectionToMeters(value: number, mode: UnitMode): number {
  const clean = sanitizeNonNegative(value, 0);
  return mode === 'feet' ? (clean * MM_PER_INCH) / 1000 : clean / 1000;
}

/**
 * Converts a cross-section dimension (mm in metric mode, inches in imperial mode) to millimeters.
 */
export function sectionToMm(value: number, mode: UnitMode): number {
  const clean = sanitizeNonNegative(value, 0);
  return mode === 'feet' ? clean * MM_PER_INCH : clean;
}

/**
 * Converts a direct concrete volume (m3 in metric mode, cft in imperial mode) to m3.
 */
export function volumeToCum(value: number, mode: UnitMode): number {
  const clean = sanitizeNonNegative(value, 0);
  return mode === 'feet' ? cftToCum(clean) : clean;
}

export function roundTo(value: number, decimals = 3): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export {
  cumToCft,
  cftToCum,
  cftToBrass,
  cumToBrass,
  sqmToSqft,
  sqftToSqm,
};
