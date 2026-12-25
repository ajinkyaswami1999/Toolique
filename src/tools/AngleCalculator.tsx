import { useMemo, useState } from 'react';
import { Compass } from 'lucide-react';
import { ToolLayout, Card, NumField, SelectField, CopyButton, BigResult, ResultRow, ErrorBox, HowItWorks, Notice } from './architecture/ArchUI';
import { angleFromDegrees, angleToDegrees, fmt, parseNum, type AngleInputMode } from '../utils/architectureCalc';

const MODES: { value: AngleInputMode; label: string }[] = [
  { value: 'deg', label: 'Decimal degrees (°)' },
  { value: 'dms', label: 'Degrees, minutes, seconds (DMS)' },
  { value: 'rad', label: 'Radians (rad)' },
  { value: 'grad', label: 'Gradians (gon)' },
  { value: 'slopePct', label: 'Slope / gradient (%)' },
  { value: 'ratio', label: 'Slope ratio 1 : N (rise : run)' },
  { value: 'pitch', label: 'Roof pitch (x in 12)' },
];

export default function AngleCalculator() {
  const [mode, setMode] = useState<AngleInputMode>('deg');
  const [value, setValue] = useState('30');
  const [d, setD] = useState('30');
  const [m, setM] = useState('0');
  const [s, setS] = useState('0');

  const { deg, error } = useMemo(() => {
    const v = parseNum(value);
    const result = angleToDegrees(mode, v, { d: parseNum(d), m: parseNum(m), s: parseNum(s) });
    let err = '';
    if (!Number.isFinite(result)) {
      if (mode === 'dms') err = 'Enter whole degrees, minutes 0–59 and seconds 0–59.99.';
      else if (mode === 'ratio') err = 'Enter N greater than 0 (e.g. 12 for a 1:12 ramp).';
      else if (mode === 'slopePct' || mode === 'pitch') err = 'Enter a number of 0 or more.';
      else err = 'Enter a valid number.';
    }
    return { deg: result, error: err };
  }, [mode, value, d, m, s]);

  const r = Number.isFinite(deg) ? angleFromDegrees(deg) : null;
  const dmsText = r ? `${r.dms.negative ? '-' : ''}${r.dms.d}° ${r.dms.m}′ ${fmt(r.dms.s, 2)}″` : '—';

  const report = r
    ? [
        'Angle Conversion (Toolique)',
        `Degrees      : ${fmt(r.degrees, 6)}°`,
        `DMS          : ${dmsText}`,
        `Radians      : ${fmt(r.radians, 6)} rad`,
        `Gradians     : ${fmt(r.gradians, 6)} gon`,
        `Slope        : ${r.slopePercent === null ? 'n/a' : fmt(r.slopePercent, 3) + ' %'}`,
        `Ratio        : ${r.ratioN === null ? 'n/a' : '1 : ' + fmt(r.ratioN, 3)}`,
        `Roof pitch   : ${r.pitchIn12 === null ? 'n/a' : fmt(r.pitchIn12, 3) + ' in 12'}`,
      ].join('\n')
    : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Angle input" icon={<Compass className="w-4 h-4" />}>
            <SelectField label="Input format" value={mode} onChange={setMode} options={MODES} />
            {mode === 'dms' ? (
              <div className="grid grid-cols-3 gap-3">
                <NumField label="Degrees" value={d} onChange={setD} step="1" />
                <NumField label="Minutes" value={m} onChange={setM} step="1" />
                <NumField label="Seconds" value={s} onChange={setS} />
              </div>
            ) : (
              <NumField
                label={MODES.find((x) => x.value === mode)?.label ?? 'Value'}
                value={value}
                onChange={setValue}
                hint={mode === 'ratio' ? 'For a 1:12 ramp enter 12.' : mode === 'pitch' ? 'For a 6-in-12 roof enter 6.' : undefined}
              />
            )}
            <ErrorBox messages={error ? [error] : []} />
          </Card>
          <HowItWorks
            items={[
              'Radians = degrees × π / 180; gradians = degrees / 0.9 (400 gon in a full turn).',
              'DMS: minutes = fractional degrees × 60, seconds = fractional minutes × 60.',
              'Slope % = tan(θ) × 100; ratio 1 : N means N = 1 / tan(θ) (run per unit rise); roof pitch x-in-12 = 12 × tan(θ).',
              'Slope, ratio and pitch are shown only for 0° ≤ θ < 90°, where they are defined.',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!r} />}>
          {r ? (
            <div className="space-y-4">
              <BigResult label="Angle" value={`${fmt(r.degrees, 4)}°`} sub={dmsText} />
              <div>
                <ResultRow label="Radians" value={`${fmt(r.radians, 6)} rad`} />
                <ResultRow label="Gradians" value={`${fmt(r.gradians, 4)} gon`} />
                <ResultRow label="Turns" value={fmt(r.turns, 6)} />
                <ResultRow label="Slope / gradient" value={r.slopePercent === null ? 'n/a' : `${fmt(r.slopePercent, 3)} %`} />
                <ResultRow label="Slope ratio (rise : run)" value={r.ratioN === null ? 'n/a' : `1 : ${fmt(r.ratioN, 3)}`} />
                <ResultRow label="Roof pitch" value={r.pitchIn12 === null ? 'n/a' : `${fmt(r.pitchIn12, 3)} in 12`} />
                <ResultRow label="Complement (90° − θ)" value={r.complement === null ? 'n/a' : `${fmt(r.complement, 4)}°`} />
                <ResultRow label="Supplement (180° − θ)" value={r.supplement === null ? 'n/a' : `${fmt(r.supplement, 4)}°`} />
                <ResultRow label="sin θ" value={fmt(r.sin, 6)} />
                <ResultRow label="cos θ" value={fmt(r.cos, 6)} />
                <ResultRow label="tan θ" value={r.tan === null ? 'undefined' : fmt(r.tan, 6)} />
              </div>
            </div>
          ) : (
            <Notice>Enter a valid angle to see conversions.</Notice>
          )}
        </Card>
      }
    />
  );
}
