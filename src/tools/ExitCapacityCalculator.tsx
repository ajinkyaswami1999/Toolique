import { useState } from 'react';
import { DoorOpen } from 'lucide-react';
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
  DataTable,
  AddRowButton,
  RemoveRowButton,
} from './architecture/ArchUI';
import {
  NBC_OCCUPANCY_LABELS,
  NBC_OCCUPANTS_PER_UNIT,
  IBC_INCHES_PER_OCCUPANT,
  fmt,
  ibcExitCapacity,
  ibcRequiredWidthMm,
  isNonNeg,
  isPos,
  nbcExitCapacity,
  nbcExitUnits,
  nbcRequiredWidthMm,
  parseNum,
  type ExitComponent,
  type NbcOccupancy,
} from '../utils/architectureCalc';
import { MM_PER_INCH } from '../utils/civilMath';

type WidthUnit = 'mm' | 'in';

interface ExitRow {
  id: number;
  name: string;
  type: ExitComponent;
  width: string;
}

const TYPE_OPTIONS: { value: ExitComponent; label: string }[] = [
  { value: 'stair', label: 'Stairway' },
  { value: 'ramp', label: 'Ramp' },
  { value: 'door', label: 'Door / level exit' },
];

let nextId = 3;

export default function ExitCapacityCalculator() {
  const [occupancy, setOccupancy] = useState<NbcOccupancy>('business');
  const [unit, setUnit] = useState<WidthUnit>('mm');
  const [load, setLoad] = useState('300');
  const [exits, setExits] = useState<ExitRow[]>([
    { id: 1, name: 'Stair A', type: 'stair', width: '1500' },
    { id: 2, name: 'Stair B', type: 'stair', width: '1500' },
  ]);

  const toMm = (v: number) => (unit === 'mm' ? v : v * MM_PER_INCH);
  const fromMm = (mm: number) => (unit === 'mm' ? mm : mm / MM_PER_INCH);
  const occ = parseNum(load);
  const hasLoad = load.trim() !== '';

  const errors: string[] = [];
  if (hasLoad && !(isNonNeg(occ) && Number.isInteger(occ))) errors.push('Occupant load must be a whole number of 0 or more.');

  const rows = exits.map((e) => {
    const w = parseNum(e.width);
    const valid = isPos(w);
    const mm = valid ? toMm(w) : NaN;
    return {
      ...e,
      valid,
      mm,
      units: valid ? nbcExitUnits(mm) : NaN,
      nbc: valid ? nbcExitCapacity(mm, occupancy, e.type) : NaN,
      ibc: valid ? ibcExitCapacity(mm, e.type) : NaN,
    };
  });
  if (rows.some((r) => !r.valid)) errors.push('Every exit needs a clear width greater than 0.');
  const ok = errors.length === 0 && rows.length > 0;

  const totalNbc = rows.reduce((s, r) => s + (r.valid ? r.nbc : 0), 0);
  const totalIbc = rows.reduce((s, r) => s + (r.valid ? r.ibc : 0), 0);
  const loadOk = hasLoad && isNonNeg(occ);

  const report = ok
    ? [
        'Exit Capacity (Toolique) — indicative, verify with the authority having jurisdiction',
        `Occupancy (NBC) : ${NBC_OCCUPANCY_LABELS[occupancy]}`,
        ...rows.map((r) => `${r.name || 'Exit'} (${r.type}, ${fmt(r.mm, 0)} mm): NBC ${r.units} units → ${r.nbc} persons | IBC → ${r.ibc} persons`),
        `Total capacity  : NBC ${totalNbc} | IBC ${totalIbc}`,
        loadOk ? `Occupant load   : ${occ}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Occupancy & exits" icon={<DoorOpen className="w-4 h-4" />}>
            <div className="grid grid-cols-2 gap-3">
              <SelectField
                label="Occupancy (for NBC factors)"
                value={occupancy}
                onChange={setOccupancy}
                options={(Object.keys(NBC_OCCUPANCY_LABELS) as NbcOccupancy[]).map((k) => ({ value: k, label: NBC_OCCUPANCY_LABELS[k] }))}
              />
              <NumField label="Occupant load (optional)" unit="persons" value={load} onChange={setLoad} step="1" hint="From an occupant-load calculation" />
            </div>
            <Segmented
              label="Clear width unit"
              value={unit}
              onChange={setUnit}
              options={[
                { value: 'mm', label: 'Millimetres' },
                { value: 'in', label: 'Inches' },
              ]}
            />
            <div className="space-y-2">
              {exits.map((e, i) => (
                <div key={e.id} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-4">
                    <TextField label={i === 0 ? 'Exit' : ''} value={e.name} onChange={(v) => setExits(exits.map((x) => (x.id === e.id ? { ...x, name: v } : x)))} />
                  </div>
                  <div className="col-span-4">
                    <SelectField label={i === 0 ? 'Component' : ''} value={e.type} onChange={(v) => setExits(exits.map((x) => (x.id === e.id ? { ...x, type: v } : x)))} options={TYPE_OPTIONS} />
                  </div>
                  <div className="col-span-3">
                    <NumField label={i === 0 ? `Clear width (${unit})` : ''} value={e.width} onChange={(v) => setExits(exits.map((x) => (x.id === e.id ? { ...x, width: v } : x)))} />
                  </div>
                  <div className="col-span-1">
                    <RemoveRowButton onClick={() => setExits(exits.filter((x) => x.id !== e.id))} disabled={exits.length <= 1} />
                  </div>
                </div>
              ))}
            </div>
            <AddRowButton onClick={() => setExits([...exits, { id: nextId++, name: `Exit ${exits.length + 1}`, type: 'door', width: unit === 'mm' ? '1000' : '36' }])} label="Add exit" />
            <ErrorBox messages={errors} />
          </Card>
          <HowItWorks
            items={[
              <>
                <strong>NBC 2016 Part 4 (India):</strong> clear width is counted in units of exit width of 500 mm (a remaining 250 mm or more counts as half a unit; less is
                ignored). Capacity = units × occupants per unit for the occupancy and component. Factors used for {NBC_OCCUPANCY_LABELS[occupancy]}: stairs{' '}
                {NBC_OCCUPANTS_PER_UNIT[occupancy].stair}, ramps {NBC_OCCUPANTS_PER_UNIT[occupancy].ramp}, doors {NBC_OCCUPANTS_PER_UNIT[occupancy].door} persons per unit.
              </>,
              <>
                <strong>IBC 2021 §1005.3 (USA):</strong> capacity = clear width (in) ÷ {IBC_INCHES_PER_OCCUPANT.stair} in per occupant for stairways (§1005.3.1) or ÷{' '}
                {IBC_INCHES_PER_OCCUPANT.door} in for other egress components (§1005.3.2). Reduced factors allowed for some sprinklered buildings are not applied.
              </>,
              'Both methods only size width. Minimum clear widths, number of exits, travel distance, door swing and stair geometry are separate requirements.',
              'Factors are shown as commonly tabulated; verify against the current code text and the local fire authority before use.',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!ok} />}>
          {ok ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <BigResult label="NBC 2016 capacity" value={`${totalNbc}`} sub="persons (unit exit width)" />
                <BigResult label="IBC 2021 capacity" value={`${totalIbc}`} sub="persons (in / occupant)" />
              </div>
              {loadOk && (
                <>
                  <Notice tone={totalNbc >= occ ? 'ok' : 'bad'}>
                    NBC method: total exit capacity {totalNbc} {totalNbc >= occ ? '≥' : '<'} occupant load {occ}.
                  </Notice>
                  <Notice tone={totalIbc >= occ ? 'ok' : 'bad'}>
                    IBC method: total exit capacity {totalIbc} {totalIbc >= occ ? '≥' : '<'} occupant load {occ}.
                  </Notice>
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Total clear width needed for {occ} persons</span>
                    {TYPE_OPTIONS.map((t) => (
                      <ResultRow
                        key={t.value}
                        label={t.label}
                        value={`NBC ${fmt(fromMm(nbcRequiredWidthMm(occ, occupancy, t.value)), unit === 'mm' ? 0 : 1)} ${unit} · IBC ${fmt(fromMm(ibcRequiredWidthMm(occ, t.value)), unit === 'mm' ? 0 : 1)} ${unit}`}
                      />
                    ))}
                  </div>
                </>
              )}
              <p className="text-[10px] text-zinc-400 leading-relaxed">
                Codes also require the load to be distributed so that losing any one exit leaves enough capacity, and set minimum widths per component.
                These checks are not performed here.
              </p>
            </div>
          ) : (
            <Notice>Enter valid widths to see capacity.</Notice>
          )}
        </Card>
      }
      below={
        ok ? (
          <Card title="Per-exit breakdown">
            <DataTable
              head={['Exit', 'Component', 'Clear width', 'NBC units', 'NBC capacity', 'IBC capacity']}
              rows={rows.map((r) => [r.name || '—', TYPE_OPTIONS.find((t) => t.value === r.type)?.label ?? r.type, `${fmt(r.mm, 0)} mm (${fmt(r.mm / MM_PER_INCH, 1)} in)`, r.units, r.nbc, r.ibc])}
            />
          </Card>
        ) : undefined
      }
    />
  );
}
