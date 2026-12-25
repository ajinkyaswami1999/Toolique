import { useState } from 'react';
import { LayoutGrid } from 'lucide-react';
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
import { fmt, isPos, parseNum, shapeArea, totalShapeArea, type AreaShape, type ShapeKind } from '../utils/architectureCalc';
import { SQFT_PER_SQM, SQM_PER_SQFT } from '../utils/civilMath';

type Unit = 'm' | 'ft';

interface Row {
  id: number;
  name: string;
  kind: ShapeKind;
  a: string;
  b: string;
  c: string;
  d: string;
  count: string;
  subtract: boolean;
}

const KIND_OPTIONS: { value: ShapeKind; label: string }[] = [
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'lshape', label: 'L-shape' },
  { value: 'triangle', label: 'Triangle' },
  { value: 'trapezoid', label: 'Trapezoid' },
  { value: 'circle', label: 'Circle' },
  { value: 'semicircle', label: 'Semicircle' },
];

const FIELD_LABELS: Record<ShapeKind, string[]> = {
  rectangle: ['Length', 'Width'],
  lshape: ['Overall length', 'Overall width', 'Cut-out length', 'Cut-out width'],
  triangle: ['Base', 'Height'],
  trapezoid: ['Parallel side a', 'Parallel side b', 'Height'],
  circle: ['Radius'],
  semicircle: ['Radius'],
};

let nextId = 5;

export default function FloorAreaEstimator() {
  const [unit, setUnit] = useState<Unit>('ft');
  const [floors, setFloors] = useState('1');
  const [rows, setRows] = useState<Row[]>([
    { id: 1, name: 'Living + dining', kind: 'lshape', a: '24', b: '18', c: '8', d: '6', count: '1', subtract: false },
    { id: 2, name: 'Bedroom', kind: 'rectangle', a: '12', b: '11', c: '', d: '', count: '2', subtract: false },
    { id: 3, name: 'Kitchen', kind: 'rectangle', a: '10', b: '8', c: '', d: '', count: '1', subtract: false },
    { id: 4, name: 'Duct / shaft', kind: 'rectangle', a: '3', b: '2', c: '', d: '', count: '1', subtract: true },
  ]);

  const shapes: AreaShape[] = rows.map((r) => ({
    kind: r.kind,
    a: parseNum(r.a),
    b: parseNum(r.b),
    c: parseNum(r.c),
    d: parseNum(r.d),
    count: parseNum(r.count),
    subtract: r.subtract,
  }));
  const total = totalShapeArea(shapes);
  const nFloors = parseNum(floors);

  const errors: string[] = [];
  if (total.invalidRows.length > 0) {
    errors.push(
      `Check row${total.invalidRows.length > 1 ? 's' : ''} ${total.invalidRows.map((i) => i + 1).join(', ')}: all dimensions must be positive, count a whole number ≥ 1, and an L-shape cut-out smaller than the overall size.`,
    );
  }
  if (!(isPos(nFloors) && Number.isInteger(nFloors))) errors.push('Number of floors must be a whole number ≥ 1.');
  if (total.net < 0) errors.push('Deductions are larger than the gross area.');
  const ok = errors.length === 0;

  const u2 = unit === 'm' ? 'm²' : 'sq ft';
  const perFloor = total.net;
  const allFloors = perFloor * (ok ? nFloors : 1);
  const otherUnit = (v: number) => (unit === 'm' ? `${fmt(v * SQFT_PER_SQM, 2)} sq ft` : `${fmt(v * SQM_PER_SQFT, 2)} m²`);

  const update = (id: number, patch: Partial<Row>) => setRows(rows.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const report = ok
    ? [
        'Floor Area Estimate (Toolique)',
        ...rows.map((r, i) => {
          const a = shapeArea(shapes[i]);
          return `${r.subtract ? '−' : '+'} ${r.name || KIND_OPTIONS.find((k) => k.value === r.kind)?.label} × ${r.count}: ${fmt(a * shapes[i].count, 2)} ${u2}`;
        }),
        `Gross        : ${fmt(total.gross, 2)} ${u2}`,
        `Deductions   : ${fmt(total.deducted, 2)} ${u2}`,
        `Net / floor  : ${fmt(perFloor, 2)} ${u2} (${otherUnit(perFloor)})`,
        `Floors       : ${nFloors}`,
        `Total        : ${fmt(allFloors, 2)} ${u2} (${otherUnit(allFloors)})`,
      ].join('\n')
    : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Rooms & shapes" icon={<LayoutGrid className="w-4 h-4" />}>
            <div className="grid grid-cols-2 gap-3">
              <Segmented
                label="Unit"
                value={unit}
                onChange={setUnit}
                options={[
                  { value: 'ft', label: 'Feet' },
                  { value: 'm', label: 'Metres' },
                ]}
              />
              <NumField label="Identical floors" value={floors} onChange={setFloors} step="1" />
            </div>
            <div className="space-y-3">
              {rows.map((r, i) => {
                const labels = FIELD_LABELS[r.kind];
                const vals = [r.a, r.b, r.c, r.d];
                const keys = ['a', 'b', 'c', 'd'] as const;
                const area = shapeArea(shapes[i]);
                return (
                  <div key={r.id} className={`p-3 rounded-xl border ${total.invalidRows.includes(i) ? 'border-rose-300 dark:border-rose-500/40' : 'border-zinc-200 dark:border-zinc-800'} space-y-2`}>
                    <div className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-5">
                        <TextField label="Name" value={r.name} onChange={(v) => update(r.id, { name: v })} />
                      </div>
                      <div className="col-span-4">
                        <SelectField label="Shape" value={r.kind} onChange={(v) => update(r.id, { kind: v })} options={KIND_OPTIONS} />
                      </div>
                      <div className="col-span-2">
                        <NumField label="Count" value={r.count} onChange={(v) => update(r.id, { count: v })} step="1" />
                      </div>
                      <div className="col-span-1">
                        <RemoveRowButton onClick={() => setRows(rows.filter((x) => x.id !== r.id))} disabled={rows.length <= 1} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {labels.map((lbl, k) => (
                        <NumField key={lbl} label={lbl} unit={unit} value={vals[k]} onChange={(v) => update(r.id, { [keys[k]]: v })} />
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <label className="flex items-center gap-1.5 text-zinc-500">
                        <input type="checkbox" checked={r.subtract} onChange={(e) => update(r.id, { subtract: e.target.checked })} />
                        Deduct (void, shaft, cut-out)
                      </label>
                      <span className="font-mono text-zinc-600 dark:text-zinc-300">{Number.isFinite(area) ? `${fmt(area, 2)} ${u2} each` : '—'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <AddRowButton onClick={() => setRows([...rows, { id: nextId++, name: '', kind: 'rectangle', a: '', b: '', c: '', d: '', count: '1', subtract: false }])} label="Add room / shape" />
            <ErrorBox messages={errors} />
          </Card>
          <HowItWorks
            items={[
              'Rectangle = L × W; L-shape = overall L × W − cut-out l × w; triangle = ½ × base × height; trapezoid = ½ × (a + b) × h; circle = πr²; semicircle = ½πr².',
              'Each shape’s area is multiplied by its count. Rows marked “Deduct” are subtracted (e.g. shafts, double-height voids).',
              'Total = net area per floor × number of identical floors. 1 m² = 10.7639 sq ft.',
              'Enter internal room dimensions for a carpet-type figure, or external dimensions for a built-up-type figure; the tool does not add wall thickness for you.',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!ok} />}>
          {ok ? (
            <div className="space-y-4">
              <BigResult label="Total floor area" value={`${fmt(allFloors, 2)} ${u2}`} sub={otherUnit(allFloors)} />
              <div>
                <ResultRow label="Gross (added shapes)" value={`${fmt(total.gross, 2)} ${u2}`} />
                <ResultRow label="Deductions" value={`${fmt(total.deducted, 2)} ${u2}`} />
                <ResultRow label="Net area per floor" value={`${fmt(perFloor, 2)} ${u2}`} strong />
                <ResultRow label="Number of floors" value={String(nFloors)} />
              </div>
            </div>
          ) : (
            <Notice>Fix the highlighted inputs to see the total.</Notice>
          )}
        </Card>
      }
    />
  );
}
