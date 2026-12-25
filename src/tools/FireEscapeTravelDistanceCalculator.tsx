import { useState } from 'react';
import { Flame } from 'lucide-react';
import {
  ToolLayout,
  Card,
  NumField,
  SelectField,
  Segmented,
  TextField,
  CopyButton,
  BigResult,
  ResultRow,
  ErrorBox,
  HowItWorks,
  Notice,
  AddRowButton,
  RemoveRowButton,
} from './architecture/ArchUI';
import { TRAVEL_LIMITS, fmt, isPos, parseNum, travelDistanceCheck } from '../utils/architectureCalc';
import { FEET_PER_METER } from '../utils/civilMath';

type Unit = 'm' | 'ft';

interface Seg {
  id: number;
  label: string;
  value: string;
}

let nextId = 4;

export default function FireEscapeTravelDistanceCalculator() {
  const [unit, setUnit] = useState<Unit>('m');
  const [limitId, setLimitId] = useState('nbc-bus');
  const [sprinklered, setSprinklered] = useState<'no' | 'yes'>('no');
  const [customLimit, setCustomLimit] = useState('30');
  const [segs, setSegs] = useState<Seg[]>([
    { id: 1, label: 'Farthest point → room door', value: '8' },
    { id: 2, label: 'Room door → corridor junction', value: '12' },
    { id: 3, label: 'Corridor → protected stair door', value: '7.5' },
  ]);

  const toM = (v: number) => (unit === 'm' ? v : v / FEET_PER_METER);
  const fromM = (v: number) => (unit === 'm' ? v : v * FEET_PER_METER);

  const preset = TRAVEL_LIMITS.find((l) => l.id === limitId);
  let limitM: number | null = null;
  const errors: string[] = [];
  if (limitId === 'custom') {
    const c = parseNum(customLimit);
    if (isPos(c)) limitM = toM(c);
    else errors.push('Custom limit must be greater than 0.');
  } else if (preset) {
    limitM = sprinklered === 'yes' ? preset.sprinkleredM : preset.unsprinkleredM;
  }

  const segValues = segs.map((s) => parseNum(s.value));
  const check = travelDistanceCheck(segValues.map(toM), limitM);
  if (typeof check === 'string') errors.push(check);
  const ok = typeof check !== 'string' && errors.length === 0;

  const limitLabel = limitId === 'custom' ? 'Custom limit' : preset ? `${preset.code} — ${preset.label}${sprinklered === 'yes' ? ' (sprinklered)' : ''}` : '';

  const report =
    ok && typeof check !== 'string'
      ? [
          'Travel Distance Check (Toolique) — indicative, verify with the fire authority',
          ...segs.map((s, i) => `${s.label || `Segment ${i + 1}`} : ${fmt(segValues[i], 2)} ${unit}`),
          `Total travel distance : ${fmt(fromM(check.totalM), 2)} ${unit}`,
          `Limit used            : ${check.limitM === null ? 'n/a' : `${fmt(fromM(check.limitM), 2)} ${unit}`} (${limitLabel})`,
          check.withinLimit === null ? '' : `Result                : ${check.withinLimit ? 'Within the selected limit' : 'Exceeds the selected limit'}`,
        ]
          .filter(Boolean)
          .join('\n')
      : '';

  const groups = Array.from(new Set(TRAVEL_LIMITS.map((l) => l.code)));

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Escape path" icon={<Flame className="w-4 h-4" />}>
            <Segmented
              label="Unit"
              value={unit}
              onChange={setUnit}
              options={[
                { value: 'm', label: 'Metres' },
                { value: 'ft', label: 'Feet' },
              ]}
            />
            <p className="text-[11px] text-zinc-500">Measure along the actual walking route (around furniture, partitions and corners), split into straight legs.</p>
            <div className="space-y-2">
              {segs.map((s, i) => (
                <div key={s.id} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-7">
                    <TextField label={i === 0 ? 'Leg' : ''} value={s.label} onChange={(v) => setSegs(segs.map((x) => (x.id === s.id ? { ...x, label: v } : x)))} />
                  </div>
                  <div className="col-span-4">
                    <NumField label={i === 0 ? `Length (${unit})` : ''} value={s.value} onChange={(v) => setSegs(segs.map((x) => (x.id === s.id ? { ...x, value: v } : x)))} />
                  </div>
                  <div className="col-span-1">
                    <RemoveRowButton onClick={() => setSegs(segs.filter((x) => x.id !== s.id))} disabled={segs.length <= 1} />
                  </div>
                </div>
              ))}
            </div>
            <AddRowButton onClick={() => setSegs([...segs, { id: nextId++, label: '', value: '' }])} label="Add leg" />
          </Card>
          <Card title="Limit to compare against">
            <SelectField
              label="Code / occupancy"
              value={limitId}
              onChange={setLimitId}
              options={[
                ...groups.flatMap((g) => TRAVEL_LIMITS.filter((l) => l.code === g).map((l) => ({ value: l.id, label: l.label, group: g }))),
                { value: 'custom', label: 'Custom limit (from your local bye-laws)', group: 'Custom' },
              ]}
            />
            {limitId === 'custom' ? (
              <NumField label="Maximum travel distance" unit={unit} value={customLimit} onChange={setCustomLimit} />
            ) : (
              <Segmented
                label="Building fully sprinklered?"
                value={sprinklered}
                onChange={setSprinklered}
                options={[
                  { value: 'no', label: 'No' },
                  { value: 'yes', label: 'Yes' },
                ]}
              />
            )}
            {preset && limitId !== 'custom' && <p className="text-[10px] text-zinc-400">{preset.note}</p>}
            <ErrorBox messages={errors} />
          </Card>
          <HowItWorks
            items={[
              'Total travel distance = sum of the measured legs from the most remote point to the nearest exit (protected stair, exit door or as defined by the code).',
              'NBC 2016 Part 4 values are shown as commonly tabulated (e.g. 30 m for most occupancies, 45 m industrial, 22.5 m hazardous); the sprinklered figure assumes the commonly cited 50% increase.',
              'IBC 2021 values are from Table 1017.2 (exit access travel distance) for the listed groups; other groups and footnote conditions are not modelled.',
              'Codes also limit dead ends and common paths of travel and define where measurement starts and ends. This tool does not check those — verify every limit with the current code and the local fire authority, or enter your own limit.',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!ok} />}>
          {ok && typeof check !== 'string' ? (
            <div className="space-y-4">
              <BigResult label="Total travel distance" value={`${fmt(fromM(check.totalM), 2)} ${unit}`} sub={`${segs.length} leg${segs.length === 1 ? '' : 's'}`} />
              {check.limitM === null ? (
                <Notice tone="warn">This code does not tabulate a limit for this occupancy without sprinklers. Select another option or enter a custom limit.</Notice>
              ) : (
                <>
                  <Notice tone={check.withinLimit ? 'ok' : 'bad'}>
                    {check.withinLimit ? 'Within' : 'Exceeds'} the selected limit of {fmt(fromM(check.limitM), 2)} {unit} ({limitLabel}).
                  </Notice>
                  <div>
                    <ResultRow label="Limit used" value={`${fmt(fromM(check.limitM), 2)} ${unit}`} />
                    <ResultRow label={check.withinLimit ? 'Margin remaining' : 'Over by'} value={`${fmt(Math.abs(fromM(check.marginM ?? 0)), 2)} ${unit}`} strong />
                    <ResultRow label="Utilisation" value={`${fmt(check.utilisationPercent ?? 0, 1)} %`} />
                  </div>
                </>
              )}
              <p className="text-[10px] text-zinc-400 leading-relaxed">Indicative check only. It is not a fire-safety approval.</p>
            </div>
          ) : (
            <Notice>Enter valid path legs to see the total.</Notice>
          )}
        </Card>
      }
    />
  );
}
