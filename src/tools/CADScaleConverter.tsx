import { useState } from 'react';
import { Ruler } from 'lucide-react';
import { ToolLayout, Card, NumField, SelectField, Segmented, CopyButton, BigResult, ResultRow, ErrorBox, HowItWorks, Notice } from './architecture/ArchUI';
import {
  SCALE_PRESETS,
  LENGTH_UNITS,
  LENGTH_UNIT_LABELS,
  cadViewport,
  convertLength,
  drawingToReal,
  feetInches,
  fmt,
  isPos,
  parseNum,
  realToDrawing,
  type LengthUnit,
} from '../utils/architectureCalc';

type Direction = 'toReal' | 'toDrawing';

const unitOptions = LENGTH_UNITS.map((x) => ({ value: x, label: LENGTH_UNIT_LABELS[x] }));

export default function CADScaleConverter() {
  const [presetId, setPresetId] = useState('1:100');
  const [customN, setCustomN] = useState('75');
  const [direction, setDirection] = useState<Direction>('toReal');
  const [length, setLength] = useState('45');
  const [drawUnit, setDrawUnit] = useState<LengthUnit>('mm');
  const [realUnit, setRealUnit] = useState<LengthUnit>('m');
  const [modelUnit, setModelUnit] = useState<LengthUnit>('mm');
  const [paperUnit, setPaperUnit] = useState<LengthUnit>('mm');
  const [textHeight, setTextHeight] = useState('2.5');

  const n = presetId === 'custom' ? parseNum(customN) : SCALE_PRESETS.find((p) => p.id === presetId)?.n ?? NaN;
  const len = parseNum(length);
  const th = parseNum(textHeight);

  const errors: string[] = [];
  if (!isPos(n)) errors.push('Scale denominator N must be greater than 0.');
  if (!isPos(len)) errors.push('Length must be greater than 0.');
  if (!isPos(th)) errors.push('Plotted text height must be greater than 0.');

  const out =
    !isPos(n) || !isPos(len)
      ? null
      : direction === 'toReal'
        ? drawingToReal(len, drawUnit, n, realUnit)
        : realToDrawing(len, realUnit, n, drawUnit);

  const vp = isPos(n) && isPos(th) ? cadViewport(n, modelUnit, paperUnit, th) : null;
  const scaleLabel = presetId === 'custom' ? `1:${fmt(n, 3)}` : SCALE_PRESETS.find((p) => p.id === presetId)?.label ?? '';
  const outUnit = direction === 'toReal' ? realUnit : drawUnit;
  const inUnit = direction === 'toReal' ? drawUnit : realUnit;

  const report =
    out !== null && vp
      ? [
          'CAD Scale Converter (Toolique)',
          `Scale              : ${scaleLabel}`,
          `${direction === 'toReal' ? 'Drawing' : 'Real'} length     : ${fmt(len, 4)} ${inUnit}`,
          `${direction === 'toReal' ? 'Real' : 'Drawing'} length     : ${fmt(out, 4)} ${outUnit}`,
          `Viewport (ZOOM XP) : ${fmt(vp.zoomXp, 6)}xp  (model ${modelUnit}, paper ${paperUnit})`,
          `Dim/LT scale       : ${fmt(vp.dimScale, 4)}`,
          `Model text height  : ${fmt(vp.modelTextHeight, 4)} ${modelUnit} for ${fmt(th, 2)} ${paperUnit} plotted`,
        ].join('\n')
      : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Scale & length" icon={<Ruler className="w-4 h-4" />}>
            <div className="grid grid-cols-2 gap-3">
              <SelectField
                label="Drawing scale"
                value={presetId}
                onChange={setPresetId}
                options={[...SCALE_PRESETS.map((p) => ({ value: p.id, label: p.label, group: p.group })), { value: 'custom', label: 'Custom 1:N', group: 'Custom' }]}
              />
              {presetId === 'custom' ? <NumField label="N (1:N)" value={customN} onChange={setCustomN} /> : <div />}
            </div>
            <Segmented
              label="Convert"
              value={direction}
              onChange={setDirection}
              options={[
                { value: 'toReal', label: 'Drawing → real' },
                { value: 'toDrawing', label: 'Real → drawing' },
              ]}
            />
            <div className="grid grid-cols-3 gap-3">
              <NumField label={direction === 'toReal' ? 'Measured on drawing' : 'Real-world length'} unit={inUnit} value={length} onChange={setLength} />
              <SelectField label="Drawing unit" value={drawUnit} onChange={setDrawUnit} options={unitOptions} />
              <SelectField label="Real unit" value={realUnit} onChange={setRealUnit} options={unitOptions} />
            </div>
          </Card>
          <Card title="CAD viewport & annotation">
            <div className="grid grid-cols-3 gap-3">
              <SelectField label="Model-space unit" value={modelUnit} onChange={setModelUnit} options={unitOptions} />
              <SelectField label="Paper-space unit" value={paperUnit} onChange={setPaperUnit} options={unitOptions} />
              <NumField label="Plotted text height" unit={paperUnit} value={textHeight} onChange={setTextHeight} />
            </div>
            <ErrorBox messages={errors} />
          </Card>
          <HowItWorks
            items={[
              'A 1:N scale means 1 unit on the drawing represents N of the same unit in reality: real = drawing × N (then converted to your chosen unit).',
              'Architectural scales: x" = 1\'-0" ⇒ N = 12 / x (1/4" = 1\'-0" is 1:48). Engineering scales: 1" = F\' ⇒ N = 12F.',
              'Viewport factor (AutoCAD-style ZOOM nXP) = model unit / (N × paper unit). Example: 1:100, model in metres, sheet in mm ⇒ 10xp.',
              'Model text height = plotted height × N × paper unit / model unit (also the dimension / linetype scale factor).',
              'Check your CAD application’s own units and annotation-scale settings; this tool only does the arithmetic.',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!report} />}>
          {out !== null ? (
            <div className="space-y-4">
              <BigResult
                label={direction === 'toReal' ? 'Real-world length' : 'Length on drawing'}
                value={`${fmt(out, 4)} ${outUnit}`}
                sub={`${scaleLabel} · ${fmt(len, 4)} ${inUnit}`}
              />
              <div>
                {LENGTH_UNITS.filter((x) => x !== outUnit).map((x) => (
                  <ResultRow key={x} label={`In ${x}`} value={fmt(convertLength(out, outUnit, x), 4)} />
                ))}
                <ResultRow label="In feet-inches" value={feetInches(convertLength(out, outUnit, 'ft'))} />
              </div>
              {vp && (
                <div>
                  <ResultRow label="Viewport scale (ZOOM XP)" value={`${fmt(vp.zoomXp, 6)}xp`} strong />
                  <ResultRow label="Dimension / linetype scale" value={fmt(vp.dimScale, 4)} />
                  <ResultRow label="Model-space text height" value={`${fmt(vp.modelTextHeight, 4)} ${modelUnit}`} />
                </div>
              )}
            </div>
          ) : (
            <Notice>Enter valid values to see results.</Notice>
          )}
        </Card>
      }
    />
  );
}
