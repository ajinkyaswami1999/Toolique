/**
 * Pure calculation helpers for the architecture geometry / scale / area /
 * egress tools. No React, no DOM — unit tested in architectureCalc.test.ts.
 */
import {
  CEMENT_BAG_VOLUME_M3,
  CFT_PER_CUM,
  DRY_VOLUME_FACTOR_PLASTER,
  METERS_PER_FOOT,
  MM_PER_INCH,
  SQFT_PER_SQM,
} from './civilMath';

// -------------------------------------------------------------
// Generic helpers
// -------------------------------------------------------------

/** Parse a user-entered number. Empty / invalid input → NaN (never 0). */
export function parseNum(s: string): number {
  const t = s.trim();
  if (t === '') return NaN;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

export function isPos(n: number): boolean {
  return Number.isFinite(n) && n > 0;
}

export function isNonNeg(n: number): boolean {
  return Number.isFinite(n) && n >= 0;
}

/** Round to `dp` decimals and format with thousands separators (en-IN). */
export function fmt(n: number, dp = 2): string {
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-IN', { maximumFractionDigits: dp, minimumFractionDigits: 0 });
}

// -------------------------------------------------------------
// Length units
// -------------------------------------------------------------

export type LengthUnit = 'mm' | 'cm' | 'm' | 'in' | 'ft';

export const LENGTH_UNITS: LengthUnit[] = ['mm', 'cm', 'm', 'in', 'ft'];

export const LENGTH_UNIT_LABELS: Record<LengthUnit, string> = {
  mm: 'Millimetres (mm)',
  cm: 'Centimetres (cm)',
  m: 'Metres (m)',
  in: 'Inches (in)',
  ft: 'Feet (ft)',
};

/** Metres per unit. */
export const METERS_PER_UNIT: Record<LengthUnit, number> = {
  mm: 0.001,
  cm: 0.01,
  m: 1,
  in: MM_PER_INCH / 1000,
  ft: METERS_PER_FOOT,
};

export function convertLength(value: number, from: LengthUnit, to: LengthUnit): number {
  return (value * METERS_PER_UNIT[from]) / METERS_PER_UNIT[to];
}

/** Square metres → square feet, using the civilMath constant. */
export function sqmToSqftExact(sqm: number): number {
  return sqm * SQFT_PER_SQM;
}

/** Format a length in feet as feet-inches, e.g. 12.5 → 12'-6". */
export function feetInches(feet: number, fractionDenominator = 16): string {
  if (!Number.isFinite(feet)) return '—';
  const sign = feet < 0 ? '-' : '';
  const totalIn = Math.abs(feet) * 12;
  let ft = Math.floor(totalIn / 12);
  let inches = totalIn - ft * 12;
  let num = Math.round(inches * fractionDenominator);
  if (num >= 12 * fractionDenominator) {
    ft += 1;
    num = 0;
  }
  const whole = Math.floor(num / fractionDenominator);
  let rem = num % fractionDenominator;
  let den = fractionDenominator;
  while (rem > 0 && rem % 2 === 0 && den % 2 === 0) {
    rem /= 2;
    den /= 2;
  }
  inches = whole;
  const frac = rem > 0 ? ` ${rem}/${den}` : '';
  return `${sign}${ft}'-${inches}${frac}"`;
}

// -------------------------------------------------------------
// Angle conversion
// -------------------------------------------------------------

export type AngleInputMode = 'deg' | 'rad' | 'grad' | 'dms' | 'slopePct' | 'ratio' | 'pitch';

export interface AngleResult {
  degrees: number;
  radians: number;
  gradians: number;
  turns: number;
  dms: { d: number; m: number; s: number; negative: boolean };
  /** tan(θ)×100 — only defined for 0 ≤ θ < 90° */
  slopePercent: number | null;
  /** run per unit rise, i.e. 1 : N — only defined for 0 < θ < 90° */
  ratioN: number | null;
  /** rise per 12 units of run (roof pitch "x in 12") */
  pitchIn12: number | null;
  complement: number | null;
  supplement: number | null;
  sin: number;
  cos: number;
  tan: number | null;
}

export function degreesToDms(deg: number): { d: number; m: number; s: number; negative: boolean } {
  const negative = deg < 0;
  const a = Math.abs(deg);
  let d = Math.floor(a);
  let m = Math.floor((a - d) * 60);
  let s = Math.round(((a - d) * 60 - m) * 60 * 100) / 100;
  if (s >= 60) {
    s -= 60;
    m += 1;
  }
  if (m >= 60) {
    m -= 60;
    d += 1;
  }
  return { d, m, s, negative };
}

export function dmsToDegrees(d: number, m: number, s: number, negative = false): number {
  const v = Math.abs(d) + m / 60 + s / 3600;
  return negative ? -v : v;
}

/**
 * Convert an angle given in any supported mode to degrees.
 * Returns NaN for invalid input (e.g. negative slope, 1:0 ratio).
 */
export function angleToDegrees(mode: AngleInputMode, value: number, dms?: { d: number; m: number; s: number }): number {
  switch (mode) {
    case 'deg':
      return Number.isFinite(value) ? value : NaN;
    case 'rad':
      return Number.isFinite(value) ? (value * 180) / Math.PI : NaN;
    case 'grad':
      return Number.isFinite(value) ? value * 0.9 : NaN;
    case 'dms': {
      if (!dms) return NaN;
      const { d, m, s } = dms;
      if (![d, m, s].every(Number.isFinite) || m < 0 || m >= 60 || s < 0 || s >= 60) return NaN;
      return dmsToDegrees(d, m, s, d < 0);
    }
    case 'slopePct':
      return isNonNeg(value) ? (Math.atan(value / 100) * 180) / Math.PI : NaN;
    case 'ratio':
      // 1 : N  (1 rise in N run)
      return isPos(value) ? (Math.atan(1 / value) * 180) / Math.PI : NaN;
    case 'pitch':
      // x in 12
      return isNonNeg(value) ? (Math.atan(value / 12) * 180) / Math.PI : NaN;
  }
}

export function angleFromDegrees(deg: number): AngleResult {
  const rad = (deg * Math.PI) / 180;
  const inSlopeRange = deg >= 0 && deg < 90;
  const t = Math.tan(rad);
  const cosV = Math.cos(rad);
  return {
    degrees: deg,
    radians: rad,
    gradians: deg / 0.9,
    turns: deg / 360,
    dms: degreesToDms(deg),
    slopePercent: inSlopeRange ? t * 100 : null,
    ratioN: inSlopeRange && deg > 0 ? 1 / t : null,
    pitchIn12: inSlopeRange ? t * 12 : null,
    complement: deg >= 0 && deg <= 90 ? 90 - deg : null,
    supplement: deg >= 0 && deg <= 180 ? 180 - deg : null,
    sin: Math.sin(rad),
    cos: cosV,
    tan: Math.abs(cosV) < 1e-12 ? null : t,
  };
}

// -------------------------------------------------------------
// Circle / arc geometry
// -------------------------------------------------------------

export type CircleInput = 'radius' | 'diameter' | 'circumference' | 'area';

export interface CircleResult {
  radius: number;
  diameter: number;
  circumference: number;
  area: number;
}

/** All circle properties from any one known value (value must be > 0). Area is in unit². */
export function circleFrom(kind: CircleInput, value: number): CircleResult | null {
  if (!isPos(value)) return null;
  let r: number;
  switch (kind) {
    case 'radius':
      r = value;
      break;
    case 'diameter':
      r = value / 2;
      break;
    case 'circumference':
      r = value / (2 * Math.PI);
      break;
    case 'area':
      r = Math.sqrt(value / Math.PI);
      break;
  }
  return { radius: r, diameter: 2 * r, circumference: 2 * Math.PI * r, area: Math.PI * r * r };
}

/** Radius of a circle through the ends of a chord of length c with rise (sagitta) s. */
export function radiusFromChordSagitta(chord: number, sagitta: number): number {
  if (!isPos(chord) || !isPos(sagitta)) return NaN;
  return (chord * chord) / (8 * sagitta) + sagitta / 2;
}

export type ArcMode = 'radiusAngle' | 'chordRise' | 'radiusChord' | 'radiusArc';

export interface ArcResult {
  radius: number;
  /** Central angle, degrees */
  angleDeg: number;
  arcLength: number;
  chord: number;
  sagitta: number;
  sectorArea: number;
  segmentArea: number;
  /** Perimeter of the segment (arc + chord) */
  segmentPerimeter: number;
}

export interface ArcInputs {
  radius?: number;
  angleDeg?: number;
  chord?: number;
  rise?: number;
  arcLength?: number;
}

/** Arc properties from two known values. Returns an error string when invalid. */
export function arcFrom(mode: ArcMode, i: ArcInputs): ArcResult | string {
  let r: number;
  let theta: number; // radians
  if (mode === 'radiusAngle') {
    r = i.radius ?? NaN;
    const a = i.angleDeg ?? NaN;
    if (!isPos(r)) return 'Radius must be greater than 0.';
    if (!(Number.isFinite(a) && a > 0 && a < 360)) return 'Central angle must be between 0° and 360°.';
    theta = (a * Math.PI) / 180;
  } else if (mode === 'chordRise') {
    const c = i.chord ?? NaN;
    const s = i.rise ?? NaN;
    if (!isPos(c)) return 'Chord must be greater than 0.';
    if (!isPos(s)) return 'Rise (sagitta) must be greater than 0.';
    r = radiusFromChordSagitta(c, s);
    // acos((r - s)/r) gives half-angle; works for minor (s < r) and major (s > r) arcs
    theta = 2 * Math.acos(Math.min(1, Math.max(-1, (r - s) / r)));
  } else if (mode === 'radiusChord') {
    r = i.radius ?? NaN;
    const c = i.chord ?? NaN;
    if (!isPos(r)) return 'Radius must be greater than 0.';
    if (!isPos(c)) return 'Chord must be greater than 0.';
    if (c > 2 * r) return 'Chord cannot be longer than the diameter (2 × radius).';
    theta = 2 * Math.asin(c / (2 * r)); // minor arc
  } else {
    r = i.radius ?? NaN;
    const L = i.arcLength ?? NaN;
    if (!isPos(r)) return 'Radius must be greater than 0.';
    if (!isPos(L)) return 'Arc length must be greater than 0.';
    if (L >= 2 * Math.PI * r) return 'Arc length must be less than the full circumference (2πr).';
    theta = L / r;
  }
  const arcLength = r * theta;
  const chord = 2 * r * Math.sin(theta / 2);
  const sagitta = r * (1 - Math.cos(theta / 2));
  const sectorArea = (r * r * theta) / 2;
  const segmentArea = (r * r * (theta - Math.sin(theta))) / 2;
  return {
    radius: r,
    angleDeg: (theta * 180) / Math.PI,
    arcLength,
    chord,
    sagitta,
    sectorArea,
    segmentArea,
    segmentPerimeter: arcLength + chord,
  };
}

// -------------------------------------------------------------
// Drawing scales
// -------------------------------------------------------------

export interface ScalePreset {
  id: string;
  label: string;
  /** Real-world units per drawing unit (the N in 1:N) */
  n: number;
  group: 'Metric' | 'Architectural (imperial)' | 'Engineering (imperial)';
}

export const SCALE_PRESETS: ScalePreset[] = [
  ...[1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 1250, 2500, 5000].map((n) => ({
    id: `1:${n}`,
    label: `1:${n}`,
    n,
    group: 'Metric' as const,
  })),
  // Architectural: x inch on paper = 1 foot real → N = 12 / x
  ...([
    ['1/16"', 1 / 16],
    ['3/32"', 3 / 32],
    ['1/8"', 1 / 8],
    ['3/16"', 3 / 16],
    ['1/4"', 1 / 4],
    ['3/8"', 3 / 8],
    ['1/2"', 1 / 2],
    ['3/4"', 3 / 4],
    ['1"', 1],
    ['1-1/2"', 1.5],
    ['3"', 3],
  ] as const).map(([lbl, x]) => ({
    id: `arch-${lbl}`,
    label: `${lbl} = 1'-0" (1:${fmt(12 / x, 0)})`,
    n: 12 / x,
    group: 'Architectural (imperial)' as const,
  })),
  // Engineering: 1 inch on paper = F feet real → N = 12F
  ...[10, 20, 30, 40, 50, 60, 100].map((f) => ({
    id: `eng-${f}`,
    label: `1" = ${f}'-0" (1:${12 * f})`,
    n: 12 * f,
    group: 'Engineering (imperial)' as const,
  })),
];

/** Drawing length → real length (both expressed in their own units). */
export function drawingToReal(drawing: number, drawingUnit: LengthUnit, n: number, realUnit: LengthUnit): number {
  return convertLength(drawing * n, drawingUnit, realUnit);
}

/** Real length → drawing length. */
export function realToDrawing(real: number, realUnit: LengthUnit, n: number, drawingUnit: LengthUnit): number {
  return convertLength(real / n, realUnit, drawingUnit);
}

export interface CadViewportResult {
  /** AutoCAD-style ZOOM nXP factor: paper units per model unit */
  zoomXp: number;
  /** Model-space text/dimension height for a desired plotted height */
  modelTextHeight: number;
  /** Dimension / linetype scale factor (model units per paper unit) */
  dimScale: number;
}

/**
 * Viewport scale for a 1:N plot where model space is drawn in `modelUnit` and the
 * sheet (paper space) is measured in `paperUnit`.
 */
export function cadViewport(n: number, modelUnit: LengthUnit, paperUnit: LengthUnit, plottedTextHeight: number): CadViewportResult {
  const dimScale = (n * METERS_PER_UNIT[paperUnit]) / METERS_PER_UNIT[modelUnit];
  return {
    zoomXp: 1 / dimScale,
    modelTextHeight: plottedTextHeight * dimScale,
    dimScale,
  };
}

/**
 * Scale calibration: a reference line measured as `measured` (in measureUnit) on a
 * drawing/PDF represents `real` (in realUnit). Returns N (real ÷ drawing, same units).
 */
export function calibrateScale(measured: number, measureUnit: LengthUnit | 'pt' | 'px', real: number, realUnit: LengthUnit, pxPerInch = 96): number {
  if (!isPos(measured) || !isPos(real)) return NaN;
  const measuredM = lengthToMeters(measured, measureUnit, pxPerInch);
  return (real * METERS_PER_UNIT[realUnit]) / measuredM;
}

/** Length in mm/cm/m/in/ft, PDF points (1/72 in) or screen pixels (1/pxPerInch in) → metres. */
export function lengthToMeters(v: number, unit: LengthUnit | 'pt' | 'px', pxPerInch = 96): number {
  if (unit === 'pt') return (v / 72) * METERS_PER_UNIT.in;
  if (unit === 'px') return (v / pxPerInch) * METERS_PER_UNIT.in;
  return v * METERS_PER_UNIT[unit];
}

/**
 * Effective scale when a sheet drawn at 1:N is printed/viewed at `printPercent` %.
 * e.g. 1:100 printed at 50% → 1:200.
 */
export function effectiveScale(n: number, printPercent: number): number {
  if (!isPos(n) || !isPos(printPercent)) return NaN;
  return n / (printPercent / 100);
}

// -------------------------------------------------------------
// Area shapes (floor area estimator)
// -------------------------------------------------------------

export type ShapeKind = 'rectangle' | 'lshape' | 'triangle' | 'trapezoid' | 'circle' | 'semicircle';

export interface AreaShape {
  kind: ShapeKind;
  /** a: length / base / parallel side a / radius */
  a: number;
  /** b: width / height / parallel side b */
  b: number;
  /** c: L-shape cut-out length / trapezoid height */
  c: number;
  /** d: L-shape cut-out width */
  d: number;
  count: number;
  subtract: boolean;
}

/** Area of one shape (unit²). Returns NaN for invalid dimensions. */
export function shapeArea(s: AreaShape): number {
  const { kind, a, b, c, d } = s;
  switch (kind) {
    case 'rectangle':
      return isPos(a) && isPos(b) ? a * b : NaN;
    case 'lshape':
      // Overall bounding rectangle a × b minus a rectangular notch c × d
      if (!isPos(a) || !isPos(b) || !isPos(c) || !isPos(d)) return NaN;
      if (c >= a || d >= b) return NaN;
      return a * b - c * d;
    case 'triangle':
      return isPos(a) && isPos(b) ? (a * b) / 2 : NaN;
    case 'trapezoid':
      return isPos(a) && isNonNeg(b) && isPos(c) ? ((a + b) / 2) * c : NaN;
    case 'circle':
      return isPos(a) ? Math.PI * a * a : NaN;
    case 'semicircle':
      return isPos(a) ? (Math.PI * a * a) / 2 : NaN;
  }
}

export interface AreaTotal {
  gross: number;
  deducted: number;
  net: number;
  invalidRows: number[];
}

export function totalShapeArea(shapes: AreaShape[]): AreaTotal {
  let gross = 0;
  let deducted = 0;
  const invalidRows: number[] = [];
  shapes.forEach((s, idx) => {
    const a = shapeArea(s);
    const count = Number.isInteger(s.count) && s.count > 0 ? s.count : NaN;
    if (!Number.isFinite(a) || !Number.isFinite(count)) {
      invalidRows.push(idx);
      return;
    }
    if (s.subtract) deducted += a * count;
    else gross += a * count;
  });
  return { gross, deducted, net: gross - deducted, invalidRows };
}

// -------------------------------------------------------------
// Super built-up area
// -------------------------------------------------------------

export interface SuperBuiltUpInput {
  /** RERA carpet area */
  carpet: number;
  /** Exclusive balcony / verandah / open terrace (excluded from RERA carpet) */
  balcony: number;
  /** External / shared wall allowance as % of carpet (assumption) */
  wallPercent: number;
  /** Common-area loading as % of built-up area */
  loadingPercent: number;
}

export interface SuperBuiltUpResult {
  carpet: number;
  wallArea: number;
  builtUp: number;
  commonShare: number;
  superBuiltUp: number;
  /** Super built-up ÷ carpet − 1, in % */
  loadingOnCarpetPercent: number;
  /** Carpet ÷ super built-up, in % (efficiency) */
  efficiencyPercent: number;
}

export function superBuiltUpFromCarpet(i: SuperBuiltUpInput): SuperBuiltUpResult | string {
  if (!isPos(i.carpet)) return 'Carpet area must be greater than 0.';
  if (!isNonNeg(i.balcony)) return 'Balcony / terrace area cannot be negative.';
  if (!(isNonNeg(i.wallPercent) && i.wallPercent <= 50)) return 'Wall allowance must be between 0% and 50%.';
  if (!(isNonNeg(i.loadingPercent) && i.loadingPercent <= 100)) return 'Loading must be between 0% and 100%.';
  const wallArea = (i.carpet * i.wallPercent) / 100;
  const builtUp = i.carpet + i.balcony + wallArea;
  const commonShare = (builtUp * i.loadingPercent) / 100;
  const superBuiltUp = builtUp + commonShare;
  return {
    carpet: i.carpet,
    wallArea,
    builtUp,
    commonShare,
    superBuiltUp,
    loadingOnCarpetPercent: (superBuiltUp / i.carpet - 1) * 100,
    efficiencyPercent: (i.carpet / superBuiltUp) * 100,
  };
}

/** Reverse: super built-up → built-up → estimated carpet, using the same assumptions. */
export function carpetFromSuperBuiltUp(sba: number, balcony: number, wallPercent: number, loadingPercent: number): SuperBuiltUpResult | string {
  if (!isPos(sba)) return 'Super built-up area must be greater than 0.';
  if (!isNonNeg(balcony)) return 'Balcony / terrace area cannot be negative.';
  if (!(isNonNeg(wallPercent) && wallPercent <= 50)) return 'Wall allowance must be between 0% and 50%.';
  if (!(isNonNeg(loadingPercent) && loadingPercent <= 100)) return 'Loading must be between 0% and 100%.';
  const builtUp = sba / (1 + loadingPercent / 100);
  const carpet = (builtUp - balcony) / (1 + wallPercent / 100);
  if (!(carpet > 0)) return 'Balcony area is too large for the given super built-up area and loading.';
  return superBuiltUpFromCarpet({ carpet, balcony, wallPercent, loadingPercent });
}

// -------------------------------------------------------------
// Wall area, paint and plaster
// -------------------------------------------------------------

export interface WallRow {
  length: number;
  height: number;
  count: number;
}

export interface OpeningRow {
  width: number;
  height: number;
  count: number;
}

export interface WallAreaResult {
  gross: number;
  openings: number;
  net: number;
  invalidWalls: number[];
  invalidOpenings: number[];
}

export function wallArea(walls: WallRow[], openings: OpeningRow[]): WallAreaResult {
  let gross = 0;
  let open = 0;
  const invalidWalls: number[] = [];
  const invalidOpenings: number[] = [];
  walls.forEach((w, i) => {
    if (isPos(w.length) && isPos(w.height) && Number.isInteger(w.count) && w.count > 0) gross += w.length * w.height * w.count;
    else invalidWalls.push(i);
  });
  openings.forEach((o, i) => {
    if (isPos(o.width) && isPos(o.height) && Number.isInteger(o.count) && o.count > 0) open += o.width * o.height * o.count;
    else invalidOpenings.push(i);
  });
  return { gross, openings: open, net: Math.max(0, gross - open), invalidWalls, invalidOpenings };
}

/** Litres of paint: area (m²) × coats ÷ coverage (m² per litre per coat). */
export function paintLitres(areaM2: number, coats: number, coverageM2PerLitre: number): number {
  if (!isNonNeg(areaM2) || !isPos(coats) || !isPos(coverageM2PerLitre)) return NaN;
  return (areaM2 * coats) / coverageM2PerLitre;
}

export interface PlasterResult {
  wetVolumeM3: number;
  dryVolumeM3: number;
  cementBags: number;
  sandM3: number;
  sandCft: number;
}

/**
 * Cement–sand plaster quantities.
 * wet = area × thickness; dry = wet × DRY_VOLUME_FACTOR_PLASTER (civilMath);
 * cement = dry × c/(c+s) ÷ bag volume; sand = dry × s/(c+s).
 */
export function plasterQuantities(areaM2: number, thicknessMm: number, cementPart: number, sandPart: number): PlasterResult | null {
  if (!isNonNeg(areaM2) || !isPos(thicknessMm) || !isPos(cementPart) || !isPos(sandPart)) return null;
  const wet = areaM2 * (thicknessMm / 1000);
  const dry = wet * DRY_VOLUME_FACTOR_PLASTER;
  const parts = cementPart + sandPart;
  const cementM3 = (dry * cementPart) / parts;
  const sandM3 = (dry * sandPart) / parts;
  return {
    wetVolumeM3: wet,
    dryVolumeM3: dry,
    cementBags: cementM3 / CEMENT_BAG_VOLUME_M3,
    sandM3,
    sandCft: sandM3 * CFT_PER_CUM,
  };
}

// -------------------------------------------------------------
// Egress: exit capacity (NBC 2016 Part 4 unit-exit-width method & IBC 2021 §1005.3)
// -------------------------------------------------------------

export type ExitComponent = 'stair' | 'ramp' | 'door';

export type NbcOccupancy =
  | 'residential'
  | 'educational'
  | 'institutional'
  | 'assembly'
  | 'business'
  | 'mercantile'
  | 'industrial'
  | 'storage'
  | 'hazardous';

export const NBC_OCCUPANCY_LABELS: Record<NbcOccupancy, string> = {
  residential: 'Residential (Group A)',
  educational: 'Educational (Group B)',
  institutional: 'Institutional (Group C)',
  assembly: 'Assembly (Group D)',
  business: 'Business (Group E)',
  mercantile: 'Mercantile (Group F)',
  industrial: 'Industrial (Group G)',
  storage: 'Storage (Group H)',
  hazardous: 'Hazardous (Group J)',
};

/**
 * Occupants per unit exit width (500 mm) — values as commonly tabulated from
 * NBC 2016 Part 4 (Fire and Life Safety). Indicative: verify against the current
 * code text and the local fire authority.
 */
export const NBC_OCCUPANTS_PER_UNIT: Record<NbcOccupancy, Record<ExitComponent, number>> = {
  residential: { stair: 25, ramp: 50, door: 75 },
  educational: { stair: 25, ramp: 50, door: 75 },
  institutional: { stair: 25, ramp: 50, door: 75 },
  assembly: { stair: 40, ramp: 50, door: 60 },
  business: { stair: 50, ramp: 60, door: 75 },
  mercantile: { stair: 50, ramp: 60, door: 75 },
  industrial: { stair: 50, ramp: 60, door: 75 },
  storage: { stair: 50, ramp: 60, door: 75 },
  hazardous: { stair: 25, ramp: 30, door: 40 },
};

export const NBC_UNIT_EXIT_WIDTH_MM = 500;

/**
 * Number of NBC units of exit width in a clear width (mm): full 500 mm units, plus
 * a half unit when the remainder is at least 250 mm; remainders under 250 mm are ignored.
 */
export function nbcExitUnits(clearWidthMm: number): number {
  if (!isNonNeg(clearWidthMm)) return NaN;
  const full = Math.floor(clearWidthMm / NBC_UNIT_EXIT_WIDTH_MM);
  const rem = clearWidthMm - full * NBC_UNIT_EXIT_WIDTH_MM;
  return full + (rem >= 250 ? 0.5 : 0);
}

export function nbcExitCapacity(clearWidthMm: number, occupancy: NbcOccupancy, component: ExitComponent): number {
  const units = nbcExitUnits(clearWidthMm);
  if (!Number.isFinite(units)) return NaN;
  return Math.floor(units * NBC_OCCUPANTS_PER_UNIT[occupancy][component]);
}

/** IBC 2021 §1005.3.1 (stairways 0.3 in/occupant) and §1005.3.2 (other components 0.2 in/occupant), base factors without exceptions. */
export const IBC_INCHES_PER_OCCUPANT: Record<ExitComponent, number> = {
  stair: 0.3,
  ramp: 0.2,
  door: 0.2,
};

export function ibcExitCapacity(clearWidthMm: number, component: ExitComponent): number {
  if (!isNonNeg(clearWidthMm)) return NaN;
  const inches = clearWidthMm / MM_PER_INCH;
  // Small epsilon guards against floating-point error at exact multiples
  return Math.floor(inches / IBC_INCHES_PER_OCCUPANT[component] + 1e-9);
}

/** Minimum width (mm) needed for an occupant load under the IBC factor. */
export function ibcRequiredWidthMm(occupants: number, component: ExitComponent): number {
  if (!isNonNeg(occupants)) return NaN;
  return occupants * IBC_INCHES_PER_OCCUPANT[component] * MM_PER_INCH;
}

/** Minimum width (mm) for an occupant load under the NBC unit-exit-width method (rounded up to half units). */
export function nbcRequiredWidthMm(occupants: number, occupancy: NbcOccupancy, component: ExitComponent): number {
  if (!isNonNeg(occupants)) return NaN;
  const units = occupants / NBC_OCCUPANTS_PER_UNIT[occupancy][component];
  const halfUnits = Math.ceil(units * 2 - 1e-9) / 2;
  return halfUnits * NBC_UNIT_EXIT_WIDTH_MM;
}

// -------------------------------------------------------------
// Egress: travel distance
// -------------------------------------------------------------

export interface TravelLimit {
  id: string;
  code: 'NBC 2016' | 'IBC 2021';
  label: string;
  /** Limit without sprinklers (null = not permitted / not tabulated) */
  unsprinkleredM: number | null;
  sprinkleredM: number | null;
  note: string;
}

const FT = METERS_PER_FOOT;

/**
 * Maximum travel distance limits. Indicative values only — verify against the
 * current code edition, its footnotes/exceptions and the local authority.
 * NBC 2016 Part 4: values as commonly tabulated; NBC permits an increase (commonly
 * cited as 50%) for fully sprinklered buildings — shown here as an indicative figure.
 * IBC 2021 Table 1017.2 (exit access travel distance) for common occupancy groups.
 */
export const TRAVEL_LIMITS: TravelLimit[] = [
  { id: 'nbc-res', code: 'NBC 2016', label: 'Residential (A)', unsprinkleredM: 30, sprinkleredM: 45, note: 'Sprinklered value assumes the commonly cited +50% increase.' },
  { id: 'nbc-edu', code: 'NBC 2016', label: 'Educational (B)', unsprinkleredM: 30, sprinkleredM: 45, note: 'Sprinklered value assumes the commonly cited +50% increase.' },
  { id: 'nbc-inst', code: 'NBC 2016', label: 'Institutional (C)', unsprinkleredM: 30, sprinkleredM: 45, note: 'Sprinklered value assumes the commonly cited +50% increase.' },
  { id: 'nbc-asm', code: 'NBC 2016', label: 'Assembly (D)', unsprinkleredM: 30, sprinkleredM: 45, note: 'Sprinklered value assumes the commonly cited +50% increase.' },
  { id: 'nbc-bus', code: 'NBC 2016', label: 'Business (E)', unsprinkleredM: 30, sprinkleredM: 45, note: 'Sprinklered value assumes the commonly cited +50% increase.' },
  { id: 'nbc-mer', code: 'NBC 2016', label: 'Mercantile (F)', unsprinkleredM: 30, sprinkleredM: 45, note: 'Sprinklered value assumes the commonly cited +50% increase.' },
  { id: 'nbc-ind', code: 'NBC 2016', label: 'Industrial (G)', unsprinkleredM: 45, sprinkleredM: 67.5, note: 'Sprinklered value assumes the commonly cited +50% increase.' },
  { id: 'nbc-sto', code: 'NBC 2016', label: 'Storage (H)', unsprinkleredM: 30, sprinkleredM: 45, note: 'Sprinklered value assumes the commonly cited +50% increase.' },
  { id: 'nbc-haz', code: 'NBC 2016', label: 'Hazardous (J)', unsprinkleredM: 22.5, sprinkleredM: 33.75, note: 'Sprinklered value assumes the commonly cited +50% increase.' },
  { id: 'ibc-a', code: 'IBC 2021', label: 'A, E, F-1, M, R, S-1', unsprinkleredM: 200 * FT, sprinkleredM: 250 * FT, note: '200 ft / 250 ft. Many R occupancies require sprinklers; see Table 1017.2 footnotes.' },
  { id: 'ibc-b', code: 'IBC 2021', label: 'B', unsprinkleredM: 200 * FT, sprinkleredM: 300 * FT, note: '200 ft / 300 ft.' },
  { id: 'ibc-f2', code: 'IBC 2021', label: 'F-2, S-2, U', unsprinkleredM: 300 * FT, sprinkleredM: 400 * FT, note: '300 ft / 400 ft.' },
];

export interface TravelCheck {
  totalM: number;
  limitM: number | null;
  /** totalM / limitM × 100 */
  utilisationPercent: number | null;
  withinLimit: boolean | null;
  marginM: number | null;
}

export function travelDistanceCheck(segmentsM: number[], limitM: number | null): TravelCheck | string {
  if (segmentsM.length === 0) return 'Add at least one path segment.';
  if (!segmentsM.every(isPos)) return 'Every path segment must be a positive length.';
  const totalM = segmentsM.reduce((s, v) => s + v, 0);
  if (limitM === null || !isPos(limitM)) {
    return { totalM, limitM: null, utilisationPercent: null, withinLimit: null, marginM: null };
  }
  return {
    totalM,
    limitM,
    utilisationPercent: (totalM / limitM) * 100,
    withinLimit: totalM <= limitM,
    marginM: limitM - totalM,
  };
}

