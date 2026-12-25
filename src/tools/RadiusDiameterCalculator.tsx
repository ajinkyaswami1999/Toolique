import { useMemo, useState } from 'react';
import { Circle } from 'lucide-react';
import { ToolLayout, Card, NumField, SelectField, CopyButton, BigResult, ResultRow, ErrorBox, HowItWorks, Notice, DataTable } from './architecture/ArchUI';
import {
  circleFrom,
  convertLength,
  feetInches,
  fmt,
  parseNum,
  radiusFromChordSagitta,
  LENGTH_UNITS,
  LENGTH_UNIT_LABELS,
  type LengthUnit,
} from '../utils/architectureCalc';

type Source = 'radius' | 'diameter' | 'circumference' | 'area' | 'chordRise';

const SOURCES: { value: Source; label: string }[] = [
  { value: 'radius', label: 'Radius' },
  { value: 'diameter', label: 'Diameter' },
  { value: 'circumference', label: 'Circumference' },
  { value: 'area', label: 'Area' },
  { value: 'chordRise', label: 'Chord + rise (arch / curved wall)' },
];

export default function RadiusDiameterCalculator() {
  const [source, setSource] = useState<Source>('diameter');
  const [unit, setUnit] = useState<LengthUnit>('mm');
  const [value, setValue] = useState('600');
  const [chord, setChord] = useState('3000');
  const [rise, setRise] = useState('500');

  const { radius, error } = useMemo(() => {
    if (source === 'chordRise') {
      const c = parseNum(chord);
      const s = parseNum(rise);
      const r = radiusFromChordSagitta(c, s);
      return { radius: r, error: Number.isFinite(r) ? '' : 'Chord and rise must both be greater than 0.' };
    }
    const circ = circleFrom(source, parseNum(value));
    return { radius: circ ? circ.radius : NaN, error: circ ? '' : 'Enter a value greater than 0.' };
  }, [source, value, chord, rise]);

  const ok = Number.isFinite(radius);
  const c = ok ? circleFrom('radius', radius) : null;
  const u = unit;

  const report = c
    ? [
        'Radius & Diameter (Toolique)',
        `Radius        : ${fmt(c.radius, 4)} ${u}`,
        `Diameter      : ${fmt(c.diameter, 4)} ${u}`,
        `Circumference : ${fmt(c.circumference, 4)} ${u}`,
        `Area          : ${fmt(c.area, 4)} ${u}²`,
      ].join('\n')
    : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Known measurement" icon={<Circle className="w-4 h-4" />}>
            <div className="grid grid-cols-2 gap-3">
              <SelectField label="I know the…" value={source} onChange={setSource} options={SOURCES} />
              <SelectField label="Unit" value={unit} onChange={setUnit} options={LENGTH_UNITS.map((x) => ({ value: x, label: LENGTH_UNIT_LABELS[x] }))} />
            </div>
            {source === 'chordRise' ? (
              <div className="grid grid-cols-2 gap-3">
                <NumField label="Chord (span)" unit={u} value={chord} onChange={setChord} />
                <NumField label="Rise (sagitta)" unit={u} value={rise} onChange={setRise} hint="Height at the middle of the span" />
              </div>
            ) : (
              <NumField label={SOURCES.find((s) => s.value === source)?.label ?? 'Value'} unit={source === 'area' ? `${u}²` : u} value={value} onChange={setValue} />
            )}
            <ErrorBox messages={error ? [error] : []} />
          </Card>
          <HowItWorks
            items={[
              'Radius = diameter / 2 = circumference / (2π) = √(area / π).',
              'From a chord (span) c and rise s — e.g. measured on site for an arch or curved wall — r = c² / (8s) + s / 2.',
              'The table converts the radius and diameter to every common unit (1 in = 25.4 mm, 1 ft = 0.3048 m).',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!c} />}>
          {c ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <BigResult label="Radius" value={`${fmt(c.radius, 3)} ${u}`} />
                <BigResult label="Diameter" value={`${fmt(c.diameter, 3)} ${u}`} />
              </div>
              <div>
                <ResultRow label="Circumference" value={`${fmt(c.circumference, 4)} ${u}`} />
                <ResultRow label="Area" value={`${fmt(c.area, 4)} ${u}²`} />
                <ResultRow label="Radius (ft-in)" value={feetInches(convertLength(c.radius, u, 'ft'))} />
                <ResultRow label="Diameter (ft-in)" value={feetInches(convertLength(c.diameter, u, 'ft'))} />
              </div>
              <DataTable
                head={['Unit', 'Radius', 'Diameter']}
                rows={LENGTH_UNITS.map((x) => [x, fmt(convertLength(c.radius, u, x), 4), fmt(convertLength(c.diameter, u, x), 4)])}
              />
            </div>
          ) : (
            <Notice>Enter valid values to see results.</Notice>
          )}
        </Card>
      }
    />
  );
}
