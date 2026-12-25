/**
 * Solar position helpers based on the NOAA Solar Calculator equations
 * (NOAA Global Monitoring Laboratory spreadsheet, after Jean Meeus,
 * "Astronomical Algorithms"). Accuracy is roughly ±1 minute for sunrise/sunset
 * and a fraction of a degree for sun angles between ±72° latitude — adequate
 * for architectural shading/orientation studies, not for surveying.
 *
 * Conventions:
 * - latitude: degrees, north positive (-90..90)
 * - longitude: degrees, east positive (-180..180)
 * - tzOffsetHours: civil time zone offset from UTC (India = +5.5)
 * - azimuth: degrees clockwise from true north (0 = N, 90 = E, 180 = S, 270 = W)
 */

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

export interface SolarInput {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  /** Local clock time in minutes after midnight (0-1440) */
  minutes: number;
  latitude: number;
  longitude: number;
  tzOffsetHours: number;
}

export interface SolarPosition {
  /** Geometric elevation (no refraction), degrees */
  elevationGeometric: number;
  /** Elevation including NOAA atmospheric refraction correction, degrees */
  elevation: number;
  /** Azimuth clockwise from true north, degrees */
  azimuth: number;
  /** Solar declination, degrees */
  declination: number;
  /** Equation of time, minutes */
  equationOfTime: number;
  /** Hour angle, degrees (negative before solar noon) */
  hourAngle: number;
}

export interface SolarDay {
  /** Local clock minutes; null when the sun does not rise/set that day */
  sunrise: number | null;
  sunset: number | null;
  solarNoon: number;
  /** Daylight duration in minutes (0 for polar night, 1440 for midnight sun) */
  daylightMinutes: number;
  /** Elevation at solar noon (with refraction), degrees */
  noonElevation: number;
  declination: number;
  equationOfTime: number;
}

export function isValidSolarInput(i: SolarInput): boolean {
  return (
    Number.isFinite(i.latitude) && i.latitude >= -90 && i.latitude <= 90 &&
    Number.isFinite(i.longitude) && i.longitude >= -180 && i.longitude <= 180 &&
    Number.isFinite(i.tzOffsetHours) && i.tzOffsetHours >= -14 && i.tzOffsetHours <= 14 &&
    Number.isInteger(i.year) && i.year >= 1901 && i.year <= 2099 &&
    Number.isInteger(i.month) && i.month >= 1 && i.month <= 12 &&
    Number.isInteger(i.day) && i.day >= 1 && i.day <= 31 &&
    Number.isFinite(i.minutes) && i.minutes >= 0 && i.minutes <= 1440
  );
}

/** Julian Day at 0h UTC for a Gregorian calendar date. */
export function julianDay(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

interface SunCore {
  declination: number; // deg
  equationOfTime: number; // minutes
}

function sunCore(julianCentury: number): SunCore {
  const t = julianCentury;
  const l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const c =
    Math.sin(m * RAD) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * m * RAD) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * m * RAD) * 0.000289;
  const trueLong = l0 + c;
  const omega = 125.04 - 1934.136 * t;
  const appLong = trueLong - 0.00569 - 0.00478 * Math.sin(omega * RAD);
  const meanObliq = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const obliq = meanObliq + 0.00256 * Math.cos(omega * RAD);
  const declination = Math.asin(Math.sin(obliq * RAD) * Math.sin(appLong * RAD)) * DEG;
  const y = Math.tan((obliq / 2) * RAD) ** 2;
  const eot =
    4 *
    DEG *
    (y * Math.sin(2 * l0 * RAD) -
      2 * e * Math.sin(m * RAD) +
      4 * e * y * Math.sin(m * RAD) * Math.cos(2 * l0 * RAD) -
      0.5 * y * y * Math.sin(4 * l0 * RAD) -
      1.25 * e * e * Math.sin(2 * m * RAD));
  return { declination, equationOfTime: eot };
}

function julianCenturyFor(i: SolarInput): number {
  const jd = julianDay(i.year, i.month, i.day) + (i.minutes - i.tzOffsetHours * 60) / 1440;
  return (jd - 2451545) / 36525;
}

/** NOAA approximation of atmospheric refraction (degrees) for a geometric elevation. */
export function refractionCorrection(elevationDeg: number): number {
  const h = elevationDeg;
  if (h > 85) return 0;
  const te = Math.tan(h * RAD);
  let arcsec: number;
  if (h > 5) arcsec = 58.1 / te - 0.07 / te ** 3 + 0.000086 / te ** 5;
  else if (h > -0.575) arcsec = 1735 + h * (-518.2 + h * (103.4 + h * (-12.79 + h * 0.711)));
  else arcsec = -20.772 / te;
  return arcsec / 3600;
}

export function solarPosition(i: SolarInput): SolarPosition {
  const { declination, equationOfTime } = sunCore(julianCenturyFor(i));
  let tst = (i.minutes + equationOfTime + 4 * i.longitude - 60 * i.tzOffsetHours) % 1440;
  if (tst < 0) tst += 1440;
  const hourAngle = tst / 4 - 180;
  const lat = i.latitude * RAD;
  const dec = declination * RAD;
  const cosZen = Math.min(
    1,
    Math.max(-1, Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hourAngle * RAD)),
  );
  const zenith = Math.acos(cosZen) * DEG;
  const elevationGeometric = 90 - zenith;

  let azimuth: number;
  const denom = Math.cos(lat) * Math.sin(zenith * RAD);
  if (Math.abs(denom) < 1e-9) {
    // Sun at zenith or observer at a pole: azimuth is undefined; use 180 (south) by convention
    azimuth = 180;
  } else {
    const cosAz = Math.min(1, Math.max(-1, (Math.sin(lat) * Math.cos(zenith * RAD) - Math.sin(dec)) / denom));
    const a = Math.acos(cosAz) * DEG;
    azimuth = hourAngle > 0 ? (a + 180) % 360 : (540 - a) % 360;
  }

  return {
    elevationGeometric,
    elevation: elevationGeometric + refractionCorrection(elevationGeometric),
    azimuth,
    declination,
    equationOfTime,
    hourAngle,
  };
}

/** Sunrise / sunset / solar noon for a date (uses the official 90.833° zenith incl. refraction & disc radius). */
export function solarDay(i: Omit<SolarInput, 'minutes'>): SolarDay {
  // Evaluate the sun's position near local solar noon for best accuracy.
  const base: SolarInput = { ...i, minutes: 720 };
  const first = sunCore(julianCenturyFor(base));
  const solarNoon = 720 - 4 * i.longitude - first.equationOfTime + i.tzOffsetHours * 60;
  const core = sunCore(julianCenturyFor({ ...base, minutes: Math.min(1440, Math.max(0, solarNoon)) }));
  const noon = 720 - 4 * i.longitude - core.equationOfTime + i.tzOffsetHours * 60;

  const lat = i.latitude * RAD;
  const dec = core.declination * RAD;
  const cosHa =
    Math.cos(90.833 * RAD) / (Math.cos(lat) * Math.cos(dec)) - Math.tan(lat) * Math.tan(dec);

  const noonGeo = 90 - Math.abs(i.latitude - core.declination);
  const noonElevation = noonGeo + refractionCorrection(noonGeo);

  if (!Number.isFinite(cosHa) || cosHa > 1) {
    return { sunrise: null, sunset: null, solarNoon: noon, daylightMinutes: 0, noonElevation, declination: core.declination, equationOfTime: core.equationOfTime };
  }
  if (cosHa < -1) {
    return { sunrise: null, sunset: null, solarNoon: noon, daylightMinutes: 1440, noonElevation, declination: core.declination, equationOfTime: core.equationOfTime };
  }
  const ha = Math.acos(cosHa) * DEG;
  return {
    sunrise: noon - 4 * ha,
    sunset: noon + 4 * ha,
    solarNoon: noon,
    daylightMinutes: 8 * ha,
    noonElevation,
    declination: core.declination,
    equationOfTime: core.equationOfTime,
  };
}

/** Format local clock minutes as HH:MM (wraps around midnight). */
export function formatClock(minutes: number | null): string {
  if (minutes === null || !Number.isFinite(minutes)) return '—';
  let m = Math.round(minutes) % 1440;
  if (m < 0) m += 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatDuration(minutes: number): string {
  const m = Math.round(minutes);
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
}

/** Parse "HH:MM" into minutes after midnight, or NaN. */
export function parseClock(s: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  if (!m) return NaN;
  const h = Number(m[1]);
  const mm = Number(m[2]);
  if (h > 23 || mm > 59) return NaN;
  return h * 60 + mm;
}

/** Parse "YYYY-MM-DD" into parts, or null. Validates day-of-month. */
export function parseIsoDate(s: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1) return null;
  const dim = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day > dim) return null;
  return { year, month, day };
}

/** Compass label (16-point) for an azimuth in degrees. */
export function compassPoint(azimuth: number): string {
  const pts = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const a = ((azimuth % 360) + 360) % 360;
  return pts[Math.round(a / 22.5) % 16];
}

/**
 * Angle of incidence factor of direct sun on a vertical facade.
 * Returns cos(incidence) (0 when the sun is behind the facade or below the horizon).
 * facadeAzimuth = direction the facade faces (outward normal), degrees from north.
 */
export function verticalFacadeIncidence(sunElevation: number, sunAzimuth: number, facadeAzimuth: number): number {
  if (sunElevation <= 0) return 0;
  const v = Math.cos(sunElevation * RAD) * Math.cos((sunAzimuth - facadeAzimuth) * RAD);
  return v > 0 ? v : 0;
}

export interface FacadeSunSummary {
  /** Minutes of direct sun on the facade (sun above horizon and in front of facade) */
  sunMinutes: number;
  /** Time-integrated cos(incidence) in "equivalent normal-incidence hours" — a relative exposure index, not energy */
  exposureIndexHours: number;
}

/** Sample a day at `stepMinutes` intervals and summarise direct-sun exposure on a vertical facade. */
export function facadeSunSummary(
  day: Omit<SolarInput, 'minutes'>,
  facadeAzimuth: number,
  stepMinutes = 5,
): FacadeSunSummary {
  let sunMinutes = 0;
  let index = 0;
  for (let t = stepMinutes / 2; t < 1440; t += stepMinutes) {
    const p = solarPosition({ ...day, minutes: t });
    const f = verticalFacadeIncidence(p.elevation, p.azimuth, facadeAzimuth);
    if (f > 0) {
      sunMinutes += stepMinutes;
      index += (f * stepMinutes) / 60;
    }
  }
  return { sunMinutes, exposureIndexHours: index };
}
