import { describe, it, expect } from 'vitest';
import {
  parseNum,
  convertLength,
  feetInches,
  angleToDegrees,
  angleFromDegrees,
  degreesToDms,
  circleFrom,
  radiusFromChordSagitta,
  arcFrom,
  SCALE_PRESETS,
  drawingToReal,
  realToDrawing,
  cadViewport,
  calibrateScale,
  effectiveScale,
  shapeArea,
  totalShapeArea,
  superBuiltUpFromCarpet,
  carpetFromSuperBuiltUp,
  wallArea,
  paintLitres,
  plasterQuantities,
  nbcExitUnits,
  nbcExitCapacity,
  ibcExitCapacity,
  ibcRequiredWidthMm,
  nbcRequiredWidthMm,
  travelDistanceCheck,
  TRAVEL_LIMITS,
  type ArcResult,
  type SuperBuiltUpResult,
  type TravelCheck,
} from './architectureCalc';

describe('parsing & units', () => {
  it('parseNum never turns empty/garbage into 0', () => {
    expect(parseNum('')).toBeNaN();
    expect(parseNum('abc')).toBeNaN();
    expect(parseNum(' 12.5 ')).toBe(12.5);
    expect(parseNum('Infinity')).toBeNaN();
  });
  it('converts lengths', () => {
    expect(convertLength(1, 'ft', 'mm')).toBeCloseTo(304.8, 6);
    expect(convertLength(1, 'in', 'cm')).toBeCloseTo(2.54, 6);
    expect(convertLength(2500, 'mm', 'm')).toBeCloseTo(2.5, 9);
  });
  it('formats feet-inches', () => {
    expect(feetInches(12.5)).toBe(`12'-6"`);
    expect(feetInches(1 + 1 / 48)).toBe(`1'-0 1/4"`);
    expect(feetInches(0.99999)).toBe(`1'-0"`);
  });
});

describe('angles', () => {
  it('converts radians, gradians and DMS', () => {
    expect(angleToDegrees('rad', Math.PI)).toBeCloseTo(180, 9);
    expect(angleToDegrees('grad', 100)).toBeCloseTo(90, 9);
    expect(angleToDegrees('dms', 0, { d: 30, m: 30, s: 0 })).toBeCloseTo(30.5, 9);
    expect(angleToDegrees('dms', 0, { d: 30, m: 61, s: 0 })).toBeNaN();
    expect(degreesToDms(30.5125)).toEqual({ d: 30, m: 30, s: 45, negative: false });
  });
  it('converts slopes and pitches', () => {
    expect(angleToDegrees('slopePct', 100)).toBeCloseTo(45, 9);
    expect(angleToDegrees('ratio', 12)).toBeCloseTo(4.7636, 3); // 1:12 ramp
    expect(angleToDegrees('pitch', 12)).toBeCloseTo(45, 9);
    expect(angleToDegrees('slopePct', -5)).toBeNaN();
    expect(angleToDegrees('ratio', 0)).toBeNaN();
  });
  it('derives slope outputs only where defined', () => {
    const r = angleFromDegrees(45);
    expect(r.slopePercent).toBeCloseTo(100, 9);
    expect(r.ratioN).toBeCloseTo(1, 9);
    expect(r.pitchIn12).toBeCloseTo(12, 9);
    expect(r.complement).toBe(45);
    expect(r.supplement).toBe(135);
    const v = angleFromDegrees(90);
    expect(v.slopePercent).toBeNull();
    expect(v.tan).toBeNull();
    expect(angleFromDegrees(200).supplement).toBeNull();
  });
});

describe('circle & arc', () => {
  it('circle from any one value', () => {
    const c = circleFrom('area', Math.PI * 4);
    expect(c?.radius).toBeCloseTo(2, 9);
    expect(c?.circumference).toBeCloseTo(4 * Math.PI, 9);
    expect(circleFrom('diameter', 10)?.area).toBeCloseTo(25 * Math.PI, 9);
    expect(circleFrom('radius', 0)).toBeNull();
    expect(circleFrom('radius', -1)).toBeNull();
  });
  it('radius from chord and sagitta', () => {
    // semicircle: chord = 2r, rise = r
    expect(radiusFromChordSagitta(10, 5)).toBeCloseTo(5, 9);
    expect(radiusFromChordSagitta(8, 2)).toBeCloseTo(5, 9);
    expect(radiusFromChordSagitta(8, 0)).toBeNaN();
  });
  it('arc from radius + angle', () => {
    const a = arcFrom('radiusAngle', { radius: 10, angleDeg: 90 }) as ArcResult;
    expect(a.arcLength).toBeCloseTo(5 * Math.PI, 9);
    expect(a.chord).toBeCloseTo(10 * Math.SQRT2, 9);
    expect(a.sectorArea).toBeCloseTo(25 * Math.PI, 9);
    expect(a.segmentArea).toBeCloseTo(25 * Math.PI - 50, 9);
  });
  it('arc from chord + rise handles minor and major arcs', () => {
    const minor = arcFrom('chordRise', { chord: 8, rise: 2 }) as ArcResult;
    expect(minor.radius).toBeCloseTo(5, 9);
    expect(minor.angleDeg).toBeLessThan(180);
    const major = arcFrom('chordRise', { chord: 8, rise: 8 }) as ArcResult;
    expect(major.radius).toBeCloseTo(5, 9);
    expect(major.angleDeg).toBeGreaterThan(180);
    expect(major.chord).toBeCloseTo(8, 9);
  });
  it('rejects impossible arcs', () => {
    expect(typeof arcFrom('radiusChord', { radius: 2, chord: 5 })).toBe('string');
    expect(typeof arcFrom('radiusAngle', { radius: 2, angleDeg: 360 })).toBe('string');
    expect(typeof arcFrom('radiusArc', { radius: 1, arcLength: 7 })).toBe('string');
  });
});

describe('scales', () => {
  it('has architectural presets with correct ratios', () => {
    expect(SCALE_PRESETS.find((p) => p.id === 'arch-1/4"')?.n).toBe(48);
    expect(SCALE_PRESETS.find((p) => p.id === 'arch-1/8"')?.n).toBe(96);
    expect(SCALE_PRESETS.find((p) => p.id === 'eng-20')?.n).toBe(240);
  });
  it('drawing ↔ real', () => {
    expect(drawingToReal(20, 'mm', 100, 'm')).toBeCloseTo(2, 9);
    expect(drawingToReal(1, 'in', 48, 'ft')).toBeCloseTo(4, 9);
    expect(realToDrawing(5, 'm', 50, 'mm')).toBeCloseTo(100, 9);
  });
  it('CAD viewport factors', () => {
    expect(cadViewport(50, 'mm', 'mm', 2.5).zoomXp).toBeCloseTo(0.02, 9);
    expect(cadViewport(100, 'm', 'mm', 2.5).zoomXp).toBeCloseTo(10, 9);
    expect(cadViewport(100, 'mm', 'mm', 2.5).modelTextHeight).toBeCloseTo(250, 9);
  });
  it('calibration and print scaling', () => {
    expect(calibrateScale(50, 'mm', 5, 'm')).toBeCloseTo(100, 9);
    // 72 pt = 1 in = 25.4 mm on paper representing 2.54 m → 1:100
    expect(calibrateScale(72, 'pt', 2.54, 'm')).toBeCloseTo(100, 9);
    expect(calibrateScale(0, 'mm', 5, 'm')).toBeNaN();
    expect(effectiveScale(100, 50)).toBe(200);
  });
});

describe('area shapes', () => {
  it('computes each shape', () => {
    const base = { a: 0, b: 0, c: 0, d: 0, count: 1, subtract: false };
    expect(shapeArea({ ...base, kind: 'rectangle', a: 4, b: 3 })).toBe(12);
    expect(shapeArea({ ...base, kind: 'lshape', a: 10, b: 8, c: 4, d: 3 })).toBe(68);
    expect(shapeArea({ ...base, kind: 'lshape', a: 10, b: 8, c: 10, d: 3 })).toBeNaN();
    expect(shapeArea({ ...base, kind: 'triangle', a: 6, b: 4 })).toBe(12);
    expect(shapeArea({ ...base, kind: 'trapezoid', a: 6, b: 4, c: 2 })).toBe(10);
    expect(shapeArea({ ...base, kind: 'circle', a: 1 })).toBeCloseTo(Math.PI, 9);
    expect(shapeArea({ ...base, kind: 'semicircle', a: 2 })).toBeCloseTo(2 * Math.PI, 9);
  });
  it('totals with subtraction, counts and invalid rows', () => {
    const t = totalShapeArea([
      { kind: 'rectangle', a: 4, b: 3, c: 0, d: 0, count: 2, subtract: false },
      { kind: 'rectangle', a: 1, b: 1, c: 0, d: 0, count: 1, subtract: true },
      { kind: 'rectangle', a: -1, b: 1, c: 0, d: 0, count: 1, subtract: false },
    ]);
    expect(t.gross).toBe(24);
    expect(t.deducted).toBe(1);
    expect(t.net).toBe(23);
    expect(t.invalidRows).toEqual([2]);
  });
});

describe('super built-up area', () => {
  it('carpet → built-up → super built-up', () => {
    const r = superBuiltUpFromCarpet({ carpet: 1000, balcony: 100, wallPercent: 10, loadingPercent: 30 }) as SuperBuiltUpResult;
    expect(r.builtUp).toBe(1200);
    expect(r.superBuiltUp).toBeCloseTo(1560, 9);
    expect(r.loadingOnCarpetPercent).toBeCloseTo(56, 9);
  });
  it('reverse round-trips', () => {
    const r = carpetFromSuperBuiltUp(1560, 100, 10, 30) as SuperBuiltUpResult;
    expect(r.carpet).toBeCloseTo(1000, 9);
  });
  it('validates', () => {
    expect(typeof superBuiltUpFromCarpet({ carpet: 0, balcony: 0, wallPercent: 10, loadingPercent: 30 })).toBe('string');
    expect(typeof superBuiltUpFromCarpet({ carpet: 100, balcony: -1, wallPercent: 10, loadingPercent: 30 })).toBe('string');
    expect(typeof carpetFromSuperBuiltUp(100, 500, 10, 30)).toBe('string');
  });
});

describe('wall area, paint, plaster', () => {
  it('nets out openings', () => {
    const r = wallArea(
      [{ length: 4, height: 3, count: 2 }],
      [{ width: 1, height: 2.1, count: 1 }],
    );
    expect(r.gross).toBe(24);
    expect(r.openings).toBeCloseTo(2.1, 9);
    expect(r.net).toBeCloseTo(21.9, 9);
  });
  it('paint litres', () => {
    expect(paintLitres(100, 2, 10)).toBe(20);
    expect(paintLitres(100, 0, 10)).toBeNaN();
  });
  it('plaster quantities use the 1.60 dry factor and 50 kg bag volume', () => {
    const p = plasterQuantities(100, 12, 1, 4);
    expect(p?.wetVolumeM3).toBeCloseTo(1.2, 9);
    expect(p?.dryVolumeM3).toBeCloseTo(1.92, 9);
    expect(p?.cementBags).toBeCloseTo((1.92 / 5) / 0.03472, 6);
    expect(plasterQuantities(100, 0, 1, 4)).toBeNull();
  });
});

describe('exit capacity', () => {
  it('counts NBC units with half-unit rule', () => {
    expect(nbcExitUnits(1000)).toBe(2);
    expect(nbcExitUnits(1250)).toBe(2.5);
    expect(nbcExitUnits(1249)).toBe(2);
  });
  it('NBC capacity', () => {
    expect(nbcExitCapacity(1500, 'residential', 'stair')).toBe(75);
    expect(nbcExitCapacity(1000, 'assembly', 'door')).toBe(120);
  });
  it('IBC capacity and required width', () => {
    // 44 in stair at 0.3 in/occupant → 146
    expect(ibcExitCapacity(44 * 25.4, 'stair')).toBe(146);
    // 36 in door at 0.2 → 180
    expect(ibcExitCapacity(36 * 25.4, 'door')).toBe(180);
    expect(ibcRequiredWidthMm(100, 'stair')).toBeCloseTo(762, 6);
  });
  it('NBC required width rounds to half units', () => {
    expect(nbcRequiredWidthMm(60, 'residential', 'stair')).toBe(1250); // 2.4 units → 2.5
    expect(nbcRequiredWidthMm(50, 'residential', 'stair')).toBe(1000);
  });
});

describe('travel distance', () => {
  it('sums segments and compares with a limit', () => {
    const r = travelDistanceCheck([10, 12.5, 5], 30) as TravelCheck;
    expect(r.totalM).toBe(27.5);
    expect(r.withinLimit).toBe(true);
    expect(r.marginM).toBeCloseTo(2.5, 9);
    const over = travelDistanceCheck([40], 30) as TravelCheck;
    expect(over.withinLimit).toBe(false);
  });
  it('validates segments', () => {
    expect(typeof travelDistanceCheck([], 30)).toBe('string');
    expect(typeof travelDistanceCheck([5, -1], 30)).toBe('string');
  });
  it('IBC limits convert feet to metres', () => {
    const b = TRAVEL_LIMITS.find((l) => l.id === 'ibc-b');
    expect(b?.sprinkleredM).toBeCloseTo(91.44, 6);
  });
});
