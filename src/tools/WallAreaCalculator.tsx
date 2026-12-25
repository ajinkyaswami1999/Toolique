import { useState } from 'react';
import { BrickWall } from 'lucide-react';
import {
  ToolLayout,
  Card,
  NumField,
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
import { fmt, isPos, paintLitres, parseNum, plasterQuantities, wallArea } from '../utils/architectureCalc';
import { SQFT_PER_SQM, SQM_PER_SQFT } from '../utils/civilMath';

type Unit = 'm' | 'ft';

interface Row {
  id: number;
  name: string;
  x: string;
  y: string;
  count: string;
}

let nextId = 10;

function RowEditor({
  rows,
  setRows,
  unit,
  xLabel,
  yLabel,
  addLabel,
  minRows,
}: {
  rows: Row[];
  setRows: (r: Row[]) => void;
  unit: Unit;
  xLabel: string;
  yLabel: string;
  addLabel: string;
  minRows: number;
}) {
  const update = (id: number, patch: Partial<Row>) => setRows(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={r.id} className="grid grid-cols-12 gap-2 items-end">
          <div className="col-span-4">
            <TextField label={i === 0 ? 'Name' : ''} value={r.name} onChange={(v) => update(r.id, { name: v })} />
          </div>
          <div className="col-span-3">
            <NumField label={i === 0 ? `${xLabel} (${unit})` : ''} value={r.x} onChange={(v) => update(r.id, { x: v })} />
          </div>
          <div className="col-span-3">
            <NumField label={i === 0 ? `${yLabel} (${unit})` : ''} value={r.y} onChange={(v) => update(r.id, { y: v })} />
          </div>
          <div className="col-span-1">
            <NumField label={i === 0 ? 'Qty' : ''} value={r.count} onChange={(v) => update(r.id, { count: v })} step="1" />
          </div>
          <div className="col-span-1">
            <RemoveRowButton onClick={() => setRows(rows.filter((x) => x.id !== r.id))} disabled={rows.length <= minRows} />
          </div>
        </div>
      ))}
      <AddRowButton onClick={() => setRows([...rows, { id: nextId++, name: '', x: '', y: '', count: '1' }])} label={addLabel} />
    </div>
  );
}

export default function WallAreaCalculator() {
  const [unit, setUnit] = useState<Unit>('m');
  const [walls, setWalls] = useState<Row[]>([
    { id: 1, name: 'Long walls', x: '4.5', y: '3', count: '2' },
    { id: 2, name: 'Short walls', x: '3.6', y: '3', count: '2' },
  ]);
  const [openings, setOpenings] = useState<Row[]>([
    { id: 3, name: 'Door', x: '0.9', y: '2.1', count: '1' },
    { id: 4, name: 'Window', x: '1.5', y: '1.2', count: '2' },
  ]);
  const [coats, setCoats] = useState('2');
  const [coverage, setCoverage] = useState('10');
  const [thickness, setThickness] = useState('12');
  const [cementPart, setCementPart] = useState('1');
  const [sandPart, setSandPart] = useState('4');

  const res = wallArea(
    walls.map((w) => ({ length: parseNum(w.x), height: parseNum(w.y), count: parseNum(w.count) })),
    openings.map((o) => ({ width: parseNum(o.x), height: parseNum(o.y), count: parseNum(o.count) })),
  );

  const errors: string[] = [];
  if (res.invalidWalls.length) errors.push(`Wall row ${res.invalidWalls.map((i) => i + 1).join(', ')}: length and height must be > 0 and quantity a whole number ≥ 1.`);
  if (res.invalidOpenings.length) errors.push(`Opening row ${res.invalidOpenings.map((i) => i + 1).join(', ')}: width and height must be > 0 and quantity a whole number ≥ 1.`);
  if (res.openings > res.gross) errors.push('Openings are larger than the total wall area.');
  const ok = errors.length === 0;

  const u2 = unit === 'm' ? 'm²' : 'sq ft';
  const netM2 = unit === 'm' ? res.net : res.net * SQM_PER_SQFT;
  const other = (v: number) => (unit === 'm' ? `${fmt(v * SQFT_PER_SQM, 2)} sq ft` : `${fmt(v * SQM_PER_SQFT, 2)} m²`);

  const nCoats = parseNum(coats);
  const cov = parseNum(coverage);
  const litres = paintLitres(netM2, nCoats, cov);
  const plaster = plasterQuantities(netM2, parseNum(thickness), parseNum(cementPart), parseNum(sandPart));
  const paintErr = !(isPos(nCoats) && isPos(cov));

  const report = ok
    ? [
        'Wall Area (Toolique)',
        `Gross wall area : ${fmt(res.gross, 2)} ${u2}`,
        `Openings        : ${fmt(res.openings, 2)} ${u2}`,
        `Net wall area   : ${fmt(res.net, 2)} ${u2} (${other(res.net)})`,
        !paintErr ? `Paint           : ${fmt(litres, 1)} L (${coats} coats @ ${coverage} m²/L/coat)` : '',
        plaster ? `Plaster ${thickness} mm 1:${sandPart} : ${fmt(plaster.cementBags, 1)} bags cement, ${fmt(plaster.sandCft, 1)} cft sand` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Walls" icon={<BrickWall className="w-4 h-4" />}>
            <Segmented
              label="Unit"
              value={unit}
              onChange={setUnit}
              options={[
                { value: 'm', label: 'Metres' },
                { value: 'ft', label: 'Feet' },
              ]}
            />
            <RowEditor rows={walls} setRows={setWalls} unit={unit} xLabel="Length" yLabel="Height" addLabel="Add wall" minRows={1} />
          </Card>
          <Card title="Openings to deduct (doors, windows, ventilators)">
            <RowEditor rows={openings} setRows={setOpenings} unit={unit} xLabel="Width" yLabel="Height" addLabel="Add opening" minRows={0} />
            <ErrorBox messages={errors} />
          </Card>
          <Card title="Optional: paint & plaster">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <NumField label="Paint coats" value={coats} onChange={setCoats} step="1" />
              <NumField label="Paint coverage" unit="m²/L/coat" value={coverage} onChange={setCoverage} hint="Check the product datasheet" />
              <NumField label="Plaster thickness" unit="mm" value={thickness} onChange={setThickness} />
              <NumField label="Mix: cement part" value={cementPart} onChange={setCementPart} />
              <NumField label="Mix: sand part" value={sandPart} onChange={setSandPart} />
            </div>
          </Card>
          <HowItWorks
            items={[
              'Gross area = Σ length × height × quantity. Net area = gross − Σ opening width × height × quantity.',
              'Every opening is deducted in full. Measurement conventions such as IS 1200 treat small openings differently (some are not deducted) — adjust the openings list if you follow those rules.',
              'Paint (litres) = net area (m²) × coats ÷ coverage per litre per coat.',
              'Plaster: wet volume = area × thickness; dry volume = wet × 1.60 (shrinkage + joint filling allowance); cement bags = dry × cement share ÷ 0.0347 m³ per 50 kg bag; sand = dry × sand share (1 m³ = 35.31 cft).',
              'Quantities exclude wastage; add a margin suited to your site.',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!ok} />}>
          {ok ? (
            <div className="space-y-4">
              <BigResult label="Net wall area" value={`${fmt(res.net, 2)} ${u2}`} sub={other(res.net)} />
              <div>
                <ResultRow label="Gross wall area" value={`${fmt(res.gross, 2)} ${u2}`} />
                <ResultRow label="Openings deducted" value={`${fmt(res.openings, 2)} ${u2}`} />
                <ResultRow label="Paint required" value={paintErr ? 'check paint inputs' : `${fmt(litres, 1)} L`} strong />
                {plaster ? (
                  <>
                    <ResultRow label="Plaster wet volume" value={`${fmt(plaster.wetVolumeM3, 3)} m³`} />
                    <ResultRow label="Plaster dry volume" value={`${fmt(plaster.dryVolumeM3, 3)} m³`} />
                    <ResultRow label="Cement (50 kg bags)" value={`${fmt(plaster.cementBags, 1)} (buy ${Math.ceil(plaster.cementBags)})`} strong />
                    <ResultRow label="Sand" value={`${fmt(plaster.sandM3, 3)} m³ · ${fmt(plaster.sandCft, 1)} cft`} />
                  </>
                ) : (
                  <ResultRow label="Plaster" value="check plaster inputs" />
                )}
              </div>
            </div>
          ) : (
            <Notice>Fix the inputs to see results.</Notice>
          )}
        </Card>
      }
    />
  );
}
