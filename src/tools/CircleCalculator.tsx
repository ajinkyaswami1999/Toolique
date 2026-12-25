import { useMemo, useState } from 'react';
import { Circle } from 'lucide-react';
import { ToolLayout, Card, NumField, SelectField, Segmented, CopyButton, BigResult, ResultRow, ErrorBox, HowItWorks, Notice } from './architecture/ArchUI';
import { circleFrom, convertLength, fmt, parseNum, LENGTH_UNITS, LENGTH_UNIT_LABELS, type CircleInput, type LengthUnit } from '../utils/architectureCalc';
import { SQFT_PER_SQM } from '../utils/civilMath';

const KINDS: { value: CircleInput; label: string }[] = [
  { value: 'radius', label: 'Radius' },
  { value: 'diameter', label: 'Diameter' },
  { value: 'circumference', label: 'Circumference' },
  { value: 'area', label: 'Area' },
];

export default function CircleCalculator() {
  const [kind, setKind] = useState<CircleInput>('diameter');
  const [unit, setUnit] = useState<LengthUnit>('m');
  const [value, setValue] = useState('3');

  const c = useMemo(() => circleFrom(kind, parseNum(value)), [kind, value]);
  const u = unit;
  const areaM2 = c ? c.area * convertLength(1, u, 'm') ** 2 : NaN;

  const report = c
    ? [
        'Circle Calculator (Toolique)',
        `Radius        : ${fmt(c.radius, 4)} ${u}`,
        `Diameter      : ${fmt(c.diameter, 4)} ${u}`,
        `Circumference : ${fmt(c.circumference, 4)} ${u}`,
        `Area          : ${fmt(c.area, 4)} ${u}² (${fmt(areaM2, 4)} m² / ${fmt(areaM2 * SQFT_PER_SQM, 3)} sq ft)`,
      ].join('\n')
    : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Known value" icon={<Circle className="w-4 h-4" />}>
            <Segmented label="I know the…" value={kind} onChange={setKind} options={KINDS} />
            <div className="grid grid-cols-2 gap-3">
              <NumField label={KINDS.find((k) => k.value === kind)?.label ?? 'Value'} unit={kind === 'area' ? `${u}²` : u} value={value} onChange={setValue} />
              <SelectField label="Length unit" value={unit} onChange={setUnit} options={LENGTH_UNITS.map((x) => ({ value: x, label: LENGTH_UNIT_LABELS[x] }))} />
            </div>
            <ErrorBox messages={c || value.trim() === '' ? [] : ['Enter a value greater than 0.']} />
          </Card>
          <HowItWorks
            items={[
              'r = d / 2 = C / (2π) = √(A / π).',
              'd = 2r, C = 2πr, A = πr². π is used at full double precision.',
              'Area is also converted to m² and sq ft (1 m² = 10.7639 sq ft) for use in estimates such as circular columns, slabs or paving.',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!c} />}>
          {c ? (
            <div className="space-y-4">
              <BigResult label="Area" value={`${fmt(c.area, 4)} ${u}²`} sub={`${fmt(areaM2, 4)} m² · ${fmt(areaM2 * SQFT_PER_SQM, 3)} sq ft`} />
              <div>
                <ResultRow label="Radius" value={`${fmt(c.radius, 4)} ${u}`} />
                <ResultRow label="Diameter" value={`${fmt(c.diameter, 4)} ${u}`} />
                <ResultRow label="Circumference" value={`${fmt(c.circumference, 4)} ${u}`} />
                <ResultRow label="Semicircle area" value={`${fmt(c.area / 2, 4)} ${u}²`} />
                <ResultRow label="Quarter-circle area" value={`${fmt(c.area / 4, 4)} ${u}²`} />
              </div>
            </div>
          ) : (
            <Notice>Enter a positive value to see results.</Notice>
          )}
        </Card>
      }
    />
  );
}
