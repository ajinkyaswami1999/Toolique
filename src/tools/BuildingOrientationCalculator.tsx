import { useMemo, useState } from 'react';
import { Compass } from 'lucide-react';
import { ToolLayout, Card, NumField, SelectField, CopyButton, BigResult, ResultRow, ErrorBox, HowItWorks, Notice, DataTable } from './architecture/ArchUI';
import LocationFields from './architecture/LocationFields';
import { DEFAULT_LOCATION, type LocationState } from './architecture/locations';
import { fmt, isPos, parseNum } from '../utils/architectureCalc';
import { compassPoint, facadeSunSummary, formatDuration, isValidSolarInput } from '../utils/solarPosition';

type Climate = 'hotDry' | 'warmHumid' | 'composite' | 'temperate' | 'cold';

const CLIMATES: { value: Climate; label: string; advice: string }[] = [
  {
    value: 'hotDry',
    label: 'Hot & dry (e.g. Jodhpur, Ahmedabad)',
    advice: 'Minimise east and west exposure; keep openings on E/W small and shaded; deep overhangs on the sun-facing long facade; compact plan.',
  },
  {
    value: 'warmHumid',
    label: 'Warm & humid (e.g. Mumbai, Chennai, Kochi)',
    advice: 'Shade all openings and keep E/W walls short, but give priority to cross-ventilation: orient openings to the prevailing breeze even if that costs a little solar alignment.',
  },
  {
    value: 'composite',
    label: 'Composite (e.g. Delhi, Lucknow, Nagpur)',
    advice: 'Long axis roughly east–west; overhangs sized to cut high summer sun but admit low winter sun on the equator-facing facade; shade E/W glazing.',
  },
  {
    value: 'temperate',
    label: 'Temperate (e.g. Bengaluru, Pune)',
    advice: 'Long axis roughly east–west with moderate shading; orientation is less critical, so ventilation and daylight can drive the layout.',
  },
  {
    value: 'cold',
    label: 'Cold (e.g. Shimla, Srinagar, Leh)',
    advice: 'Maximise winter sun on the equator-facing facade (south in India) with larger glazing there; minimise openings on the polar-facing (north) side.',
  },
];

const KEY_DAYS = [
  { label: 'Jun 21', month: 6, day: 21 },
  { label: 'Mar 20', month: 3, day: 20 },
  { label: 'Dec 21', month: 12, day: 21 },
];

const norm = (a: number) => ((a % 360) + 360) % 360;

export default function BuildingOrientationCalculator() {
  const [loc, setLoc] = useState<LocationState>(DEFAULT_LOCATION);
  const [facade, setFacade] = useState('160');
  const [length, setLength] = useState('20');
  const [depth, setDepth] = useState('10');
  const [climate, setClimate] = useState<Climate>('composite');

  const lat = parseNum(loc.lat);
  const lon = parseNum(loc.lon);
  const tz = parseNum(loc.tz);
  const fa = parseNum(facade);
  const L = parseNum(length);
  const D = parseNum(depth);

  const errors: string[] = [];
  const base = { year: 2026, latitude: lat, longitude: lon, tzOffsetHours: tz };
  if (!isValidSolarInput({ ...base, month: 6, day: 21, minutes: 720 })) errors.push('Latitude must be −90…90, longitude −180…180, UTC offset −14…14.');
  if (!(Number.isFinite(fa) && fa >= 0 && fa < 360)) errors.push('Main facade azimuth must be 0–359.9° (direction the facade faces: 0 N, 90 E, 180 S, 270 W).');
  if (!isPos(L) || !isPos(D)) errors.push('Facade length and depth must be greater than 0.');
  const ok = errors.length === 0;

  const calc = useMemo(() => {
    if (!ok) return null;
    const b = { year: 2026, latitude: lat, longitude: lon, tzOffsetHours: tz };
    // Facades: main (fa, length L), right (fa+90, depth D), rear (fa+180, L), left (fa+270, D)
    const facades = [
      { name: 'Main', az: norm(fa), len: L },
      { name: 'Right side', az: norm(fa + 90), len: D },
      { name: 'Rear', az: norm(fa + 180), len: L },
      { name: 'Left side', az: norm(fa + 270), len: D },
    ];
    const rows = facades.map((f) => {
      const per = KEY_DAYS.map((k) => facadeSunSummary({ ...b, month: k.month, day: k.day }, f.az, 5));
      return { ...f, per };
    });

    // Length-weighted exposure index for a rotation of the same box (step-10-min sampling)
    const weighted = (mainAz: number, month: number, day: number) =>
      [
        [mainAz, L],
        [mainAz + 90, D],
        [mainAz + 180, L],
        [mainAz + 270, D],
      ].reduce((s, [az, len]) => s + facadeSunSummary({ ...b, month, day }, norm(az), 10).exposureIndexHours * len, 0);

    const current = { summer: weighted(fa, 6, 21), winter: weighted(fa, 12, 21) };
    let best = { az: 0, summer: Infinity };
    let worst = { az: 0, summer: -Infinity };
    // A rectangle repeats every 180°, so scan 0–175°
    for (let az = 0; az < 180; az += 5) {
      const s = weighted(az, 6, 21);
      if (s < best.summer) best = { az, summer: s };
      if (s > worst.summer) worst = { az, summer: s };
    }
    const bestWinter = weighted(best.az, 12, 21);
    // Angular deviation of the main facade normal from the N–S axis
    const devFromNS = Math.min(Math.abs(norm(fa) - 180), norm(fa), 360 - norm(fa));
    return { rows, current, best: { ...best, winter: bestWinter }, worst, devFromNS };
  }, [ok, fa, L, D, lat, lon, tz]);

  const advice = CLIMATES.find((c) => c.value === climate)?.advice ?? '';
  const southern = lat < 0;

  const rating = calc
    ? calc.devFromNS <= 15
      ? { tone: 'ok' as const, text: 'Main facades face close to north/south — generally the preferred alignment for limiting low-angle east/west sun in Indian climates.' }
      : calc.devFromNS <= 30
        ? { tone: 'warn' as const, text: 'Moderate rotation from the north–south axis. Extra shading on the more east- or west-facing facade is advisable.' }
        : { tone: 'bad' as const, text: 'Main facades face substantially east or west, which usually means high morning/afternoon solar gain. Consider rotating or adding vertical shading/fins.' }
    : null;

  const report = calc
    ? [
        'Building Orientation (Toolique) — indicative',
        `Location        : ${loc.lat}, ${loc.lon}`,
        `Main facade     : ${fmt(fa, 0)}° (${compassPoint(fa)}), ${fmt(L, 2)} long; depth ${fmt(D, 2)}`,
        `Deviation N–S   : ${fmt(calc.devFromNS, 0)}°`,
        ...calc.rows.map((r) => `${r.name.padEnd(10)} ${compassPoint(r.az).padEnd(3)} Jun ${formatDuration(r.per[0].sunMinutes)} | Mar ${formatDuration(r.per[1].sunMinutes)} | Dec ${formatDuration(r.per[2].sunMinutes)}`),
        `Summer facade-sun index: this ${fmt(calc.current.summer, 0)} | best ${fmt(calc.best.summer, 0)} at ${calc.best.az}°/${calc.best.az + 180}° | worst ${fmt(calc.worst.summer, 0)}`,
      ].join('\n')
    : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Site & building" icon={<Compass className="w-4 h-4" />}>
            <LocationFields value={loc} onChange={setLoc} />
            <div className="grid grid-cols-3 gap-3">
              <NumField label="Main facade faces" unit="° from N" value={facade} onChange={setFacade} hint="0 N · 90 E · 180 S · 270 W" />
              <NumField label="Main facade length" unit="m" value={length} onChange={setLength} />
              <NumField label="Building depth" unit="m" value={depth} onChange={setDepth} />
            </div>
            <SelectField label="Climate zone (NBC 2016 Part 8 classification)" value={climate} onChange={setClimate} options={CLIMATES.map((c) => ({ value: c.value, label: c.label }))} />
            <ErrorBox messages={errors} />
          </Card>
          <HowItWorks
            items={[
              'Treats the building as a rectangular box. For each facade the tool samples the sun every 5 minutes (NOAA solar position equations) and counts time when the sun is above the horizon and in front of that facade.',
              'Facade-sun index = Σ facade length × time-integrated incidence factor (cos elevation × cos of horizontal angle). It compares orientations of the same box; it is not a heat-gain or energy simulation.',
              'The tool rotates the same box in 5° steps to find the orientation with the least summer-solstice facade sun.',
              'Climate notes are general passive-design guidance (see BIS SP 41 and NBC 2016 Part 8 for detail). Local wind, views, plot shape and bye-laws often govern the final orientation.',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!calc} />}>
          {calc && rating ? (
            <div className="space-y-4">
              <BigResult
                label="Main facade orientation"
                value={`${fmt(fa, 0)}° ${compassPoint(fa)}`}
                sub={`${fmt(calc.devFromNS, 0)}° away from the north–south axis`}
              />
              <Notice tone={rating.tone}>{rating.text}</Notice>
              <div>
                <ResultRow label="Summer facade-sun index (this)" value={fmt(calc.current.summer, 0)} strong />
                <ResultRow label={`Lowest summer index (main facade ${calc.best.az}° / ${calc.best.az + 180}°)`} value={fmt(calc.best.summer, 0)} />
                <ResultRow label="Highest summer index (worst rotation)" value={`${fmt(calc.worst.summer, 0)} at ${calc.worst.az}°`} />
                <ResultRow label="Winter facade-sun index (this)" value={fmt(calc.current.winter, 0)} />
                <ResultRow label="Winter index at best-summer rotation" value={fmt(calc.best.winter, 0)} />
              </div>
              <Notice>
                <strong>Climate guidance (indicative):</strong> {advice}
                {southern && ' Southern-hemisphere site: swap north and south in this advice.'}
              </Notice>
            </div>
          ) : (
            <Notice>Enter valid inputs to analyse orientation.</Notice>
          )}
        </Card>
      }
      below={
        calc ? (
          <Card title="Direct sun on each facade (clear sky, no obstructions)">
            <DataTable
              head={['Facade', 'Faces', 'Length (m)', 'Jun 21', 'Mar 20 (equinox)', 'Dec 21']}
              rows={calc.rows.map((r) => [
                r.name,
                `${fmt(r.az, 0)}° ${compassPoint(r.az)}`,
                fmt(r.len, 2),
                ...r.per.map((p) => `${formatDuration(p.sunMinutes)} (idx ${fmt(p.exposureIndexHours, 1)})`),
              ])}
            />
          </Card>
        ) : undefined
      }
    />
  );
}
