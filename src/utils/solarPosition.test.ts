import { describe, it, expect } from 'vitest';
import {
  julianDay,
  solarPosition,
  solarDay,
  formatClock,
  parseClock,
  parseIsoDate,
  compassPoint,
  verticalFacadeIncidence,
  facadeSunSummary,
} from './solarPosition';

describe('julianDay', () => {
  it('matches the J2000 epoch', () => {
    // 2000-01-01 00:00 UTC = JD 2451544.5
    expect(julianDay(2000, 1, 1)).toBe(2451544.5);
  });
  it('handles January/February year rollover', () => {
    expect(julianDay(2024, 2, 29) - julianDay(2024, 2, 28)).toBe(1);
    expect(julianDay(2024, 3, 1) - julianDay(2024, 2, 29)).toBe(1);
  });
});

describe('solarPosition (NOAA)', () => {
  const delhi = { latitude: 28.6139, longitude: 77.209, tzOffsetHours: 5.5 };

  it('declination is near +23.44° at the June solstice and −23.44° at the December solstice', () => {
    const jun = solarPosition({ year: 2026, month: 6, day: 21, minutes: 720, ...delhi });
    const dec = solarPosition({ year: 2026, month: 12, day: 21, minutes: 720, ...delhi });
    expect(jun.declination).toBeGreaterThan(23.3);
    expect(jun.declination).toBeLessThan(23.5);
    expect(dec.declination).toBeLessThan(-23.3);
    expect(dec.declination).toBeGreaterThan(-23.5);
  });

  it('equation of time has known seasonal extremes (≈ +16.4 min early Nov, ≈ −14.2 min mid Feb)', () => {
    const nov = solarPosition({ year: 2026, month: 11, day: 3, minutes: 720, ...delhi });
    const feb = solarPosition({ year: 2026, month: 2, day: 11, minutes: 720, ...delhi });
    expect(nov.equationOfTime).toBeCloseTo(16.4, 0);
    expect(feb.equationOfTime).toBeCloseTo(-14.2, 0);
  });

  it('Delhi solar noon elevation on the June solstice ≈ 90 − (28.61 − 23.44) ≈ 84.8°', () => {
    const day = solarDay({ year: 2026, month: 6, day: 21, ...delhi });
    const p = solarPosition({ year: 2026, month: 6, day: 21, minutes: day.solarNoon, ...delhi });
    expect(p.elevationGeometric).toBeCloseTo(84.8, 0);
    // At solar noon in Delhi in June the sun is due south (lat > declination)
    expect(Math.abs(p.azimuth - 180)).toBeLessThan(2);
  });

  it('morning sun is in the east, afternoon sun in the west', () => {
    const am = solarPosition({ year: 2026, month: 3, day: 20, minutes: 9 * 60, ...delhi });
    const pm = solarPosition({ year: 2026, month: 3, day: 20, minutes: 16 * 60, ...delhi });
    expect(am.azimuth).toBeGreaterThan(90);
    expect(am.azimuth).toBeLessThan(180);
    expect(pm.azimuth).toBeGreaterThan(180);
    expect(pm.azimuth).toBeLessThan(270);
  });

  it('sun is below the horizon at midnight', () => {
    const p = solarPosition({ year: 2026, month: 6, day: 21, minutes: 0, ...delhi });
    expect(p.elevation).toBeLessThan(0);
  });
});

describe('solarDay', () => {
  it('Delhi sunrise/sunset on the June solstice are about 05:23 / 19:21 IST', () => {
    const d = solarDay({ year: 2026, month: 6, day: 21, latitude: 28.6139, longitude: 77.209, tzOffsetHours: 5.5 });
    expect(d.sunrise).not.toBeNull();
    expect(Math.abs((d.sunrise as number) - (5 * 60 + 23))).toBeLessThan(4);
    expect(Math.abs((d.sunset as number) - (19 * 60 + 21))).toBeLessThan(4);
    expect(d.daylightMinutes / 60).toBeCloseTo(13.97, 0);
  });

  it('equator has roughly 12 h 7 min of daylight at the equinox', () => {
    const d = solarDay({ year: 2026, month: 3, day: 20, latitude: 0, longitude: 0, tzOffsetHours: 0 });
    expect(d.daylightMinutes).toBeGreaterThan(724);
    expect(d.daylightMinutes).toBeLessThan(731);
  });

  it('reports polar night and midnight sun', () => {
    const night = solarDay({ year: 2026, month: 12, day: 21, latitude: 80, longitude: 0, tzOffsetHours: 0 });
    const sun = solarDay({ year: 2026, month: 6, day: 21, latitude: 80, longitude: 0, tzOffsetHours: 0 });
    expect(night.daylightMinutes).toBe(0);
    expect(night.sunrise).toBeNull();
    expect(sun.daylightMinutes).toBe(1440);
  });
});

describe('helpers', () => {
  it('formats and parses clock times', () => {
    expect(formatClock(5 * 60 + 23.4)).toBe('05:23');
    expect(formatClock(-30)).toBe('23:30');
    expect(formatClock(null)).toBe('—');
    expect(parseClock('09:05')).toBe(545);
    expect(parseClock('24:00')).toBeNaN();
    expect(parseClock('abc')).toBeNaN();
  });

  it('parses ISO dates and rejects impossible days', () => {
    expect(parseIsoDate('2026-06-21')).toEqual({ year: 2026, month: 6, day: 21 });
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('')).toBeNull();
  });

  it('compass points', () => {
    expect(compassPoint(0)).toBe('N');
    expect(compassPoint(90)).toBe('E');
    expect(compassPoint(200)).toBe('SSW');
    expect(compassPoint(359)).toBe('N');
  });

  it('vertical facade incidence is zero when the sun is behind the facade', () => {
    expect(verticalFacadeIncidence(30, 90, 270)).toBe(0);
    expect(verticalFacadeIncidence(0, 90, 90)).toBe(0);
    expect(verticalFacadeIncidence(60, 180, 180)).toBeCloseTo(0.5, 6);
  });

  it('in Delhi in June the north facade gets some sun and the south facade gets less than the east', () => {
    const day = { year: 2026, month: 6, day: 21, latitude: 28.6139, longitude: 77.209, tzOffsetHours: 5.5 };
    const north = facadeSunSummary(day, 0);
    const east = facadeSunSummary(day, 90);
    const south = facadeSunSummary(day, 180);
    expect(north.sunMinutes).toBeGreaterThan(0);
    expect(east.exposureIndexHours).toBeGreaterThan(south.exposureIndexHours);
  });
});
