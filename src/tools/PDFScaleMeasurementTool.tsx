import { useState } from 'react';
import { Ruler } from 'lucide-react';
import {
  ToolLayout,
  Card,
  NumField,
  SelectField,
  Segmented,
  CopyButton,
  BigResult,
  ResultRow,
  ErrorBox,
  HowItWorks,
  Notice,
  AddRowButton,
  RemoveRowButton,
  TextField,
} from './architecture/ArchUI';
import {
  SCALE_PRESETS,
  LENGTH_UNITS,
  LENGTH_UNIT_LABELS,
  METERS_PER_UNIT,
  calibrateScale,
  effectiveScale,
  feetInches,
  fmt,
  isPos,
  lengthToMeters,
  parseNum,
  type LengthUnit,
} from '../utils/architectureCalc';

type MeasureUnit = LengthUnit | 'pt' | 'px';
type Mode = 'calibrate' | 'nominal';

const MEASURE_UNITS: { value: MeasureUnit; label: string }[] = [
  { value: 'mm', label: 'Millimetres (ruler / PDF measure tool)' },
  { value: 'cm', label: 'Centimetres' },
  { value: 'in', label: 'Inches' },
  { value: 'pt', label: 'PDF points (1/72 in)' },
  { value: 'px', label: 'Screen pixels' },
];

interface Row {
  id: number;
  label: string;
  value: string;
}

let nextId = 4;

export default function PDFScaleMeasurementTool() {
  const [mode, setMode] = useState<Mode>('calibrate');
  const [measureUnit, setMeasureUnit] = useState<MeasureUnit>('mm');
  const [pxPerInch, setPxPerInch] = useState('96');
  const [refMeasured, setRefMeasured] = useState('42');
  const [refReal, setRefReal] = useState('4.2');
  const [refRealUnit, setRefRealUnit] = useState<LengthUnit>('m');
  const [presetId, setPresetId] = useState('1:100');
  const [printPct, setPrintPct] = useState('100');
  const [outUnit, setOutUnit] = useState<LengthUnit>('m');
  const [rows, setRows] = useState<Row[]>([
    { id: 1, label: 'Living room length', value: '55' },
    { id: 2, label: 'Living room width', value: '38' },
    { id: 3, label: 'Corridor', value: '12.5' },
  ]);
  const [areaW, setAreaW] = useState('55');
  const [areaH, setAreaH] = useState('38');

  const ppi = parseNum(pxPerInch);
  const errors: string[] = [];
  if (measureUnit === 'px' && !isPos(ppi)) errors.push('Pixels per inch must be greater than 0.');

  let n = NaN;
  if (mode === 'calibrate') {
    n = calibrateScale(parseNum(refMeasured), measureUnit, parseNum(refReal), refRealUnit, ppi);
    if (!isPos(n)) errors.push('Enter a positive measured reference length and its real length.');
  } else {
    const base = SCALE_PRESETS.find((p) => p.id === presetId)?.n ?? NaN;
    n = effectiveScale(base, parseNum(printPct));
    if (!isPos(n)) errors.push('Print / zoom percentage must be greater than 0.');
  }
  const ok = isPos(n) && errors.length === 0;

  /** measured (in measureUnit) → real length in outUnit */
  const toReal = (v: number) => (lengthToMeters(v, measureUnit, ppi) * n) / METERS_PER_UNIT[outUnit];

  const measured = rows.map((r) => ({ ...r, num: parseNum(r.value) }));
  const aw = parseNum(areaW);
  const ah = parseNum(areaH);
  const areaReal = ok && isPos(aw) && isPos(ah) ? toReal(aw) * toReal(ah) : NaN;

  const report = ok
    ? [
        'Drawing Scale Measurement (Toolique)',
        `Scale (derived) : 1:${fmt(n, 2)}`,
        ...measured.map((r) => `${r.label || 'Measurement'} : ${isPos(r.num) ? `${fmt(r.num, 3)} ${measureUnit} → ${fmt(toReal(r.num), 3)} ${outUnit}` : 'invalid'}`),
        Number.isFinite(areaReal) ? `Area : ${fmt(areaReal, 3)} ${outUnit}²` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Notice tone="warn">
            This tool does not open PDF files. Measure lengths on your drawing with a ruler, or with the measure tool in your PDF viewer
            (most report in mm, inches or points), then enter them here to convert to real-world sizes.
          </Notice>
          <Card title="1. Establish the scale" icon={<Ruler className="w-4 h-4" />}>
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: 'calibrate', label: 'Calibrate from a known dimension' },
                { value: 'nominal', label: 'Nominal scale + print %' },
              ]}
            />
            <div className="grid grid-cols-2 gap-3">
              <SelectField label="I measure in" value={measureUnit} onChange={setMeasureUnit} options={MEASURE_UNITS} />
              {measureUnit === 'px' ? (
                <NumField label="Pixels per inch at current zoom" value={pxPerInch} onChange={setPxPerInch} hint="Pixels are unreliable; prefer calibration." />
              ) : (
                <div />
              )}
            </div>
            {mode === 'calibrate' ? (
              <div className="grid grid-cols-3 gap-3">
                <NumField label="Reference measured" unit={measureUnit} value={refMeasured} onChange={setRefMeasured} hint="e.g. a dimensioned wall" />
                <NumField label="Its real length" unit={refRealUnit} value={refReal} onChange={setRefReal} />
                <SelectField label="Real unit" value={refRealUnit} onChange={setRefRealUnit} options={LENGTH_UNITS.map((x) => ({ value: x, label: LENGTH_UNIT_LABELS[x] }))} />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <SelectField label="Scale printed on sheet" value={presetId} onChange={setPresetId} options={SCALE_PRESETS.map((p) => ({ value: p.id, label: p.label, group: p.group }))} />
                <NumField label="Print / view scaling" unit="%" value={printPct} onChange={setPrintPct} hint="100% = actual size. 'Fit to page' changes this." />
              </div>
            )}
          </Card>
          <Card title="2. Convert measurements">
            <SelectField label="Show real lengths in" value={outUnit} onChange={setOutUnit} options={LENGTH_UNITS.map((x) => ({ value: x, label: LENGTH_UNIT_LABELS[x] }))} />
            <div className="space-y-2">
              {rows.map((r, i) => (
                <div key={r.id} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-6">
                    <TextField label={i === 0 ? 'Label' : ''} value={r.label} onChange={(v) => setRows(rows.map((x) => (x.id === r.id ? { ...x, label: v } : x)))} />
                  </div>
                  <div className="col-span-5">
                    <NumField label={i === 0 ? `Measured (${measureUnit})` : ''} value={r.value} onChange={(v) => setRows(rows.map((x) => (x.id === r.id ? { ...x, value: v } : x)))} />
                  </div>
                  <div className="col-span-1">
                    <RemoveRowButton onClick={() => setRows(rows.filter((x) => x.id !== r.id))} disabled={rows.length <= 1} />
                  </div>
                </div>
              ))}
            </div>
            <AddRowButton onClick={() => setRows([...rows, { id: nextId++, label: '', value: '' }])} label="Add measurement" />
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <NumField label="Rectangle width on drawing" unit={measureUnit} value={areaW} onChange={setAreaW} />
              <NumField label="Rectangle depth on drawing" unit={measureUnit} value={areaH} onChange={setAreaH} />
            </div>
            <ErrorBox messages={errors} />
          </Card>
          <HowItWorks
            items={[
              'Calibration: N = real reference length ÷ measured reference length (both converted to metres). Every other measurement × N gives its real size.',
              'Nominal scale: if a 1:N sheet is printed or viewed at p %, the effective scale is 1:(N ÷ p/100) — e.g. 1:100 printed at 50% becomes 1:200.',
              'PDF points are 1/72 inch. Screen pixels depend on zoom and display, so calibrate against a known dimension whenever possible.',
              'Areas scale with N²: real area = (width × N) × (depth × N).',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!ok} />}>
          {ok ? (
            <div className="space-y-4">
              <BigResult label="Effective scale" value={`1 : ${fmt(n, 2)}`} sub={`1 ${measureUnit} on the drawing = ${fmt(toReal(1), 4)} ${outUnit}`} />
              <div>
                {measured.map((r) => (
                  <ResultRow
                    key={r.id}
                    label={r.label || 'Measurement'}
                    value={isPos(r.num) ? `${fmt(toReal(r.num), 3)} ${outUnit}${outUnit === 'ft' ? ` (${feetInches(toReal(r.num))})` : ''}` : 'enter a positive value'}
                  />
                ))}
                <ResultRow label="Rectangle area" value={Number.isFinite(areaReal) ? `${fmt(areaReal, 3)} ${outUnit}²` : '—'} strong />
              </div>
            </div>
          ) : (
            <Notice>Set up a valid scale to convert measurements.</Notice>
          )}
        </Card>
      }
    />
  );
}
