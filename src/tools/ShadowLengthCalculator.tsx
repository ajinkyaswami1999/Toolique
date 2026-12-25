import { useMemo, useState } from 'react';
import { Sun } from 'lucide-react';
import { ToolLayout, Card, NumField, SelectField, Segmented, TextField, CopyButton, BigResult, ResultRow, ErrorBox, HowItWorks, Notice, DataTable } from './architecture/ArchUI';
import LocationFields from './architecture/LocationFields';
import { DEFAULT_LOCATION, type LocationState } from './architecture/locations';
import { fmt, isPos, parseNum, LENGTH_UNITS, LENGTH_UNIT_LABELS, type LengthUnit } from '../utils/architectureCalc';
import { compassPoint, formatClock, isValidSolarInput, parseClock, parseIsoDate, solarDay, solarPosition, type SolarInput } from '../utils/solarPosition';

type Mode = 'location' | 'manual';

/** Shadow length on level ground for an object of height h at sun elevation e (degrees). */
function shadowOf(h: number, elevation: number): number | null {
  if (elevation <= 0) return null;
  return h / Math.tan((elevation * Math.PI) / 180);
}

export default function ShadowLengthCalculator() {
  const [mode, setMode] = useState<Mode>('location');
  const [height, setHeight] = useState('15');
  const [unit, setUnit] = useState<LengthUnit>('m');
  const [loc, setLoc] = useState<LocationState>(DEFAULT_LOCATION);
  const [date, setDate] = useState('2026-12-21');
  const [time, setTime] = useState('09:00');
  const [manualElev, setManualElev] = useState('35');

  const h = parseNum(height);
  const errors: string[] = [];
  if (!isPos(h)) errors.push('Object height must be greater than 0.');

  const calc = useMemo(() => {
    if (mode === 'manual') {
      const e = parseNum(manualElev);
      if (!(Number.isFinite(e) && e > 0 && e <= 90)) return { error: 'Sun elevation must be greater than 0° and at most 90°.' } as const;
      return { elevation: e, azimuth: null, day: null, input: null } as const;
    }
    const d = parseIsoDate(date);
    const minutes = parseClock(time);
    if (!d) return { error: 'Enter a valid date.' } as const;
    if (!Number.isFinite(minutes)) return { error: 'Enter a valid time (HH:MM).' } as const;
    const input: SolarInput = { ...d, minutes, latitude: parseNum(loc.lat), longitude: parseNum(loc.lon), tzOffsetHours: parseNum(loc.tz) };
    if (!isValidSolarInput(input)) return { error: 'Latitude must be −90…90, longitude −180…180, UTC offset −14…14, year 1901–2099.' } as const;
    const p = solarPosition(input);
    return { elevation: p.elevation, azimuth: p.azimuth, day: solarDay(input), input } as const;
  }, [mode, manualElev, date, time, loc]);

  if ('error' in calc && calc.error) errors.push(calc.error);
  const ok = errors.length === 0 && !('error' in calc);
  const elevation = ok && 'elevation' in calc ? calc.elevation : NaN;
  const shadow = ok ? shadowOf(h, elevation) : null;
  const azimuth = ok && 'azimuth' in calc ? calc.azimuth : null;
  const shadowDir = azimuth === null ? null : (azimuth + 180) % 360;

  const hourly: (string | number)[][] = [];
  if (ok && 'input' in calc && calc.input) {
    for (let hr = 6; hr <= 19; hr++) {
      const p = solarPosition({ ...calc.input, minutes: hr * 60 });
      const s = shadowOf(h, p.elevation);
      if (p.elevation <= 0) continue;
      hourly.push([`${String(hr).padStart(2, '0')}:00`, `${fmt(p.elevation, 1)}°`, `${fmt(p.azimuth, 0)}° ${compassPoint(p.azimuth)}`, s === null ? '—' : `${fmt(s, 2)} ${unit}`, s === null ? '—' : `${fmt(s / h, 2)}×`]);
    }
  }

  const report = ok
    ? [
        'Shadow Length (Toolique)',
        `Object height   : ${fmt(h, 3)} ${unit}`,
        mode === 'location' ? `Location / time : ${loc.lat}, ${loc.lon} (UTC${Number(loc.tz) >= 0 ? '+' : ''}${loc.tz}) on ${date} ${time}` : 'Sun elevation entered manually',
        `Sun elevation   : ${fmt(elevation, 2)}°`,
        azimuth !== null ? `Sun azimuth     : ${fmt(azimuth, 1)}° (${compassPoint(azimuth)})` : '',
        `Shadow length   : ${shadow === null ? 'sun below horizon' : `${fmt(shadow, 3)} ${unit}`}`,
        shadowDir !== null && shadow !== null ? `Shadow points   : ${fmt(shadowDir, 1)}° (${compassPoint(shadowDir)})` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Object & sun" icon={<Sun className="w-4 h-4" />}>
            <div className="grid grid-cols-2 gap-3">
              <NumField label="Object / building height" unit={unit} value={height} onChange={setHeight} />
              <SelectField label="Unit" value={unit} onChange={setUnit} options={LENGTH_UNITS.map((x) => ({ value: x, label: LENGTH_UNIT_LABELS[x] }))} />
            </div>
            <Segmented
              label="Sun angle from"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'location', label: 'Location, date & time' },
                { value: 'manual', label: 'Enter elevation angle' },
              ]}
            />
            {mode === 'location' ? (
              <>
                <LocationFields value={loc} onChange={setLoc} />
                <div className="grid grid-cols-2 gap-3">
                  <TextField label="Date" type="date" value={date} onChange={setDate} />
                  <TextField label="Local clock time" type="time" value={time} onChange={setTime} />
                </div>
              </>
            ) : (
              <NumField label="Sun elevation (altitude) angle" unit="°" value={manualElev} onChange={setManualElev} />
            )}
            <ErrorBox messages={errors} />
          </Card>
          <HowItWorks
            items={[
              'Shadow length on flat, level ground L = H ÷ tan(elevation). At 45° the shadow equals the height; it grows rapidly as the sun gets low.',
              'Sun elevation and azimuth come from the NOAA Solar Calculator equations (declination, equation of time, hour angle) with NOAA’s atmospheric refraction correction.',
              'The shadow points directly away from the sun: shadow bearing = sun azimuth + 180°.',
              'Ignores terrain slope, neighbouring obstructions and the sun’s disc size (penumbra). Use for indicative shading studies, not legal shadow analysis.',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!ok} />}>
          {ok ? (
            <div className="space-y-4">
              <BigResult
                label="Shadow length"
                value={shadow === null ? 'Sun below horizon' : `${fmt(shadow, 3)} ${unit}`}
                sub={shadow === null ? 'No direct-sun shadow at this time' : `${fmt(shadow / h, 3)} × object height`}
              />
              <div>
                <ResultRow label="Sun elevation" value={`${fmt(elevation, 2)}°`} />
                {azimuth !== null && <ResultRow label="Sun azimuth (from true N)" value={`${fmt(azimuth, 1)}° ${compassPoint(azimuth)}`} />}
                {shadowDir !== null && shadow !== null && <ResultRow label="Shadow points towards" value={`${fmt(shadowDir, 1)}° ${compassPoint(shadowDir)}`} />}
                {'day' in calc && calc.day && (
                  <>
                    <ResultRow label="Sunrise / sunset" value={`${formatClock(calc.day.sunrise)} / ${formatClock(calc.day.sunset)}`} />
                    <ResultRow label="Solar noon" value={formatClock(calc.day.solarNoon)} />
                    <ResultRow label="Shortest shadow (solar noon)" value={(() => { const s = shadowOf(h, calc.day.noonElevation); return s === null ? '—' : `${fmt(s, 3)} ${unit}`; })()} />
                  </>
                )}
              </div>
            </div>
          ) : (
            <Notice>Enter valid inputs to see the shadow length.</Notice>
          )}
        </Card>
      }
      below={
        hourly.length > 0 ? (
          <Card title={`Hourly shadows on ${date}`}>
            <DataTable head={['Time', 'Elevation', 'Sun azimuth', 'Shadow', 'Shadow / height']} rows={hourly} />
          </Card>
        ) : undefined
      }
    />
  );
}
