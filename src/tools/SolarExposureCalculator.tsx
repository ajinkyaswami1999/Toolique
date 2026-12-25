import { useMemo, useState } from 'react';
import { Sun } from 'lucide-react';
import { ToolLayout, Card, NumField, TextField, CopyButton, BigResult, ResultRow, ErrorBox, HowItWorks, Notice, DataTable } from './architecture/ArchUI';
import LocationFields from './architecture/LocationFields';
import { DEFAULT_LOCATION, type LocationState } from './architecture/locations';
import { fmt, parseNum } from '../utils/architectureCalc';
import {
  compassPoint,
  facadeSunSummary,
  formatClock,
  formatDuration,
  isValidSolarInput,
  parseIsoDate,
  solarDay,
  solarPosition,
  verticalFacadeIncidence,
} from '../utils/solarPosition';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function SolarExposureCalculator() {
  const [loc, setLoc] = useState<LocationState>(DEFAULT_LOCATION);
  const [date, setDate] = useState('2026-06-21');
  const [facade, setFacade] = useState('180');

  const calc = useMemo(() => {
    const d = parseIsoDate(date);
    if (!d) return { error: 'Enter a valid date.' };
    const base = { ...d, latitude: parseNum(loc.lat), longitude: parseNum(loc.lon), tzOffsetHours: parseNum(loc.tz) };
    if (!isValidSolarInput({ ...base, minutes: 720 })) return { error: 'Latitude must be −90…90, longitude −180…180, UTC offset −14…14, year 1901–2099.' };
    const fa = parseNum(facade);
    const facadeOk = Number.isFinite(fa) && fa >= 0 && fa < 360;
    const day = solarDay(base);
    const hourly: (string | number)[][] = [];
    for (let hr = 5; hr <= 20; hr++) {
      const p = solarPosition({ ...base, minutes: hr * 60 });
      if (p.elevation <= 0) continue;
      const inc = facadeOk ? verticalFacadeIncidence(p.elevation, p.azimuth, fa) : 0;
      hourly.push([
        `${String(hr).padStart(2, '0')}:00`,
        `${fmt(p.elevation, 1)}°`,
        `${fmt(p.azimuth, 0)}° ${compassPoint(p.azimuth)}`,
        facadeOk ? (inc > 0 ? `${fmt(inc, 2)}` : 'shade') : '—',
      ]);
    }
    const monthly = MONTHS.map((m, i) => {
      const md = solarDay({ ...base, month: i + 1, day: 21 });
      const fs = facadeOk ? facadeSunSummary({ ...base, month: i + 1, day: 21 }, fa, 10) : null;
      return [
        `${m} 21`,
        formatClock(md.sunrise),
        formatClock(md.sunset),
        formatDuration(md.daylightMinutes),
        `${fmt(md.noonElevation, 1)}°`,
        fs ? formatDuration(fs.sunMinutes) : '—',
      ];
    });
    const facadeSum = facadeOk ? facadeSunSummary(base, fa) : null;
    return { day, hourly, monthly, facadeSum, facadeOk, fa };
  }, [loc, date, facade]);

  const errors: string[] = [];
  if ('error' in calc && calc.error) errors.push(calc.error);
  if (!('error' in calc) && !calc.facadeOk) errors.push('Facade orientation must be between 0° and 359.9° (0 = facing north, 90 = east, 180 = south).');
  const ok = !('error' in calc);

  const report = ok
    ? [
        'Solar Exposure (Toolique)',
        `Location        : ${loc.lat}, ${loc.lon} (UTC${Number(loc.tz) >= 0 ? '+' : ''}${loc.tz})`,
        `Date            : ${date}`,
        `Sunrise/sunset  : ${formatClock(calc.day.sunrise)} / ${formatClock(calc.day.sunset)}`,
        `Solar noon      : ${formatClock(calc.day.solarNoon)}`,
        `Daylight        : ${formatDuration(calc.day.daylightMinutes)}`,
        `Noon elevation  : ${fmt(calc.day.noonElevation, 1)}°`,
        calc.facadeSum ? `Facade ${fmt(calc.fa, 0)}° (${compassPoint(calc.fa)}) direct sun : ${formatDuration(calc.facadeSum.sunMinutes)}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Location & date" icon={<Sun className="w-4 h-4" />}>
            <LocationFields value={loc} onChange={setLoc} />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Date" type="date" value={date} onChange={setDate} />
              <NumField label="Facade faces (azimuth)" unit="° from N" value={facade} onChange={setFacade} hint="0 N · 90 E · 180 S · 270 W" />
            </div>
            <ErrorBox messages={errors} />
          </Card>
          <HowItWorks
            items={[
              'Sun position uses the NOAA Solar Calculator equations (after Meeus): solar declination, equation of time, hour angle, then elevation and azimuth, with NOAA’s refraction correction.',
              'Sunrise/sunset use the standard 90.833° zenith (refraction + solar disc). Daylight = sunset − sunrise.',
              'A vertical facade receives direct sun when the sun is above the horizon and within 90° of the facade’s outward normal. The incidence factor is cos(elevation) × cos(sun azimuth − facade azimuth).',
              'Direct-sun hours ignore clouds, neighbouring buildings, overhangs and terrain — treat them as an upper bound for a clear sky.',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!ok} />}>
          {ok ? (
            <div className="space-y-4">
              <BigResult label="Daylight hours" value={formatDuration(calc.day.daylightMinutes)} sub={`Sunrise ${formatClock(calc.day.sunrise)} · Sunset ${formatClock(calc.day.sunset)}`} />
              <div>
                <ResultRow label="Solar noon" value={formatClock(calc.day.solarNoon)} />
                <ResultRow label="Max sun elevation (noon)" value={`${fmt(calc.day.noonElevation, 1)}°`} />
                <ResultRow label="Solar declination" value={`${fmt(calc.day.declination, 2)}°`} />
                <ResultRow label="Equation of time" value={`${fmt(calc.day.equationOfTime, 1)} min`} />
                {calc.facadeSum && (
                  <>
                    <ResultRow label={`Direct sun on ${compassPoint(calc.fa)} facade`} value={formatDuration(calc.facadeSum.sunMinutes)} strong />
                    <ResultRow label="Facade exposure index" value={`${fmt(calc.facadeSum.exposureIndexHours, 2)} h-equiv.`} />
                  </>
                )}
              </div>
              {calc.facadeSum && (
                <p className="text-[10px] text-zinc-400 leading-relaxed">
                  Exposure index = time-integrated incidence factor (hours of equivalent perpendicular sun). It is a relative comparison between
                  orientations, not a measure of energy.
                </p>
              )}
            </div>
          ) : (
            <Notice>Enter a valid location and date.</Notice>
          )}
        </Card>
      }
      below={
        ok ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card title={`Hourly sun path on ${date}`}>
              <DataTable head={['Time', 'Elevation', 'Azimuth', 'Facade incidence']} rows={calc.hourly} />
            </Card>
            <Card title="Through the year (21st of each month)">
              <DataTable head={['Date', 'Sunrise', 'Sunset', 'Daylight', 'Noon elev.', 'Facade sun']} rows={calc.monthly} />
            </Card>
          </div>
        ) : undefined
      }
    />
  );
}
