import { useMemo, useState } from 'react';
import { Compass } from 'lucide-react';
import { ToolLayout, Card, NumField, SelectField, Segmented, CopyButton, BigResult, ResultRow, ErrorBox, HowItWorks, Notice } from './architecture/ArchUI';
import { arcFrom, fmt, parseNum, LENGTH_UNITS, LENGTH_UNIT_LABELS, type ArcMode, type LengthUnit } from '../utils/architectureCalc';

const MODES: { value: ArcMode; label: string }[] = [
  { value: 'radiusAngle', label: 'Radius + angle' },
  { value: 'chordRise', label: 'Chord + rise' },
  { value: 'radiusChord', label: 'Radius + chord' },
  { value: 'radiusArc', label: 'Radius + arc length' },
];

export default function ArcCalculator() {
  const [mode, setMode] = useState<ArcMode>('radiusAngle');
  const [unit, setUnit] = useState<LengthUnit>('m');
  const [radius, setRadius] = useState('5');
  const [angle, setAngle] = useState('90');
  const [chord, setChord] = useState('4');
  const [rise, setRise] = useState('0.8');
  const [arcLen, setArcLen] = useState('6');

  const result = useMemo(
    () =>
      arcFrom(mode, {
        radius: parseNum(radius),
        angleDeg: parseNum(angle),
        chord: parseNum(chord),
        rise: parseNum(rise),
        arcLength: parseNum(arcLen),
      }),
    [mode, radius, angle, chord, rise, arcLen],
  );
  const r = typeof result === 'string' ? null : result;
  const u = unit;

  const report = r
    ? [
        'Arc Calculator (Toolique)',
        `Radius        : ${fmt(r.radius, 4)} ${u}`,
        `Central angle : ${fmt(r.angleDeg, 4)}°`,
        `Arc length    : ${fmt(r.arcLength, 4)} ${u}`,
        `Chord         : ${fmt(r.chord, 4)} ${u}`,
        `Rise/sagitta  : ${fmt(r.sagitta, 4)} ${u}`,
        `Sector area   : ${fmt(r.sectorArea, 4)} ${u}²`,
        `Segment area  : ${fmt(r.segmentArea, 4)} ${u}²`,
      ].join('\n')
    : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Known values" icon={<Compass className="w-4 h-4" />}>
            <Segmented label="I know the…" value={mode} onChange={setMode} options={MODES} />
            <SelectField label="Length unit" value={unit} onChange={setUnit} options={LENGTH_UNITS.map((x) => ({ value: x, label: LENGTH_UNIT_LABELS[x] }))} />
            <div className="grid grid-cols-2 gap-3">
              {mode !== 'chordRise' && <NumField label="Radius" unit={u} value={radius} onChange={setRadius} />}
              {mode === 'radiusAngle' && <NumField label="Central angle" unit="°" value={angle} onChange={setAngle} hint="Between 0° and 360°" />}
              {(mode === 'chordRise' || mode === 'radiusChord') && <NumField label="Chord (span)" unit={u} value={chord} onChange={setChord} />}
              {mode === 'chordRise' && <NumField label="Rise (sagitta)" unit={u} value={rise} onChange={setRise} hint="Height of arc above the chord midpoint" />}
              {mode === 'radiusArc' && <NumField label="Arc length" unit={u} value={arcLen} onChange={setArcLen} />}
            </div>
            <ErrorBox messages={typeof result === 'string' ? [result] : []} />
            {mode === 'radiusChord' && <Notice>Radius + chord gives two possible arcs; the minor arc (≤ 180°) is shown.</Notice>}
          </Card>
          <HowItWorks
            items={[
              'Arc length L = r × θ (θ in radians); chord c = 2r·sin(θ/2); rise s = r·(1 − cos(θ/2)).',
              'From chord + rise: r = c² / (8s) + s / 2 and θ = 2·acos((r − s) / r). A rise larger than half the chord gives a major arc (> 180°).',
              'Sector area = r²θ / 2; segment area (between arc and chord) = r²(θ − sin θ) / 2.',
              'Useful for arched openings, curved walls and segmental arches: the chord is the span, the rise is the arch height.',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!r} />}>
          {r ? (
            <div className="space-y-4">
              <BigResult label="Arc length" value={`${fmt(r.arcLength, 4)} ${u}`} sub={`Central angle ${fmt(r.angleDeg, 3)}°`} />
              <div>
                <ResultRow label="Radius" value={`${fmt(r.radius, 4)} ${u}`} />
                <ResultRow label="Diameter" value={`${fmt(r.radius * 2, 4)} ${u}`} />
                <ResultRow label="Chord (span)" value={`${fmt(r.chord, 4)} ${u}`} />
                <ResultRow label="Rise (sagitta)" value={`${fmt(r.sagitta, 4)} ${u}`} />
                <ResultRow label="Central angle" value={`${fmt(r.angleDeg, 4)}° (${fmt((r.angleDeg * Math.PI) / 180, 5)} rad)`} />
                <ResultRow label="Sector area" value={`${fmt(r.sectorArea, 4)} ${u}²`} />
                <ResultRow label="Segment area" value={`${fmt(r.segmentArea, 4)} ${u}²`} />
                <ResultRow label="Segment perimeter (arc + chord)" value={`${fmt(r.segmentPerimeter, 4)} ${u}`} />
              </div>
            </div>
          ) : (
            <Notice>Enter valid values to see results.</Notice>
          )}
        </Card>
      }
    />
  );
}
