import { useMemo, useState } from 'react';
import { Building2 } from 'lucide-react';
import { ToolLayout, Card, NumField, Segmented, CopyButton, BigResult, ResultRow, ErrorBox, HowItWorks, Notice } from './architecture/ArchUI';
import { carpetFromSuperBuiltUp, fmt, isPos, parseNum, superBuiltUpFromCarpet } from '../utils/architectureCalc';
import { SQFT_PER_SQM, SQM_PER_SQFT } from '../utils/civilMath';

type Direction = 'fromCarpet' | 'fromSba';
type Unit = 'sqft' | 'sqm';

export default function SuperBuiltUpAreaCalculator() {
  const [direction, setDirection] = useState<Direction>('fromCarpet');
  const [unit, setUnit] = useState<Unit>('sqft');
  const [carpet, setCarpet] = useState('850');
  const [sba, setSba] = useState('1350');
  const [balcony, setBalcony] = useState('60');
  const [wallPct, setWallPct] = useState('10');
  const [loadingPct, setLoadingPct] = useState('30');
  const [rate, setRate] = useState('');

  const result = useMemo(() => {
    const b = parseNum(balcony);
    const w = parseNum(wallPct);
    const l = parseNum(loadingPct);
    return direction === 'fromCarpet'
      ? superBuiltUpFromCarpet({ carpet: parseNum(carpet), balcony: b, wallPercent: w, loadingPercent: l })
      : carpetFromSuperBuiltUp(parseNum(sba), b, w, l);
  }, [direction, carpet, sba, balcony, wallPct, loadingPct]);

  const r = typeof result === 'string' ? null : result;
  const u = unit === 'sqft' ? 'sq ft' : 'm²';
  const other = (v: number) => (unit === 'sqft' ? `${fmt(v * SQM_PER_SQFT, 2)} m²` : `${fmt(v * SQFT_PER_SQM, 2)} sq ft`);
  const price = parseNum(rate);
  const hasRate = rate.trim() !== '';
  const errors = [typeof result === 'string' ? result : '', hasRate && !isPos(price) ? 'Rate must be greater than 0.' : ''].filter(Boolean);
  const showPrice = r && hasRate && isPos(price);

  const report = r
    ? [
        'Super Built-up Area (Toolique) — estimate based on assumed wall % and loading %',
        `RERA carpet area      : ${fmt(r.carpet, 2)} ${u}`,
        `Balcony / terrace     : ${fmt(parseNum(balcony), 2)} ${u}`,
        `Walls (${wallPct}% of carpet) : ${fmt(r.wallArea, 2)} ${u}`,
        `Built-up area         : ${fmt(r.builtUp, 2)} ${u}`,
        `Common share (${loadingPct}%)   : ${fmt(r.commonShare, 2)} ${u}`,
        `Super built-up area   : ${fmt(r.superBuiltUp, 2)} ${u}`,
        `Carpet / SBA          : ${fmt(r.efficiencyPercent, 1)} %`,
        showPrice ? `Price at ${fmt(price, 2)}/${u} SBA : ${fmt(price * r.superBuiltUp, 0)} (= ${fmt((price * r.superBuiltUp) / r.carpet, 2)} per ${u} carpet)` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  return (
    <ToolLayout
      inputs={
        <>
          <Card title="Areas & assumptions" icon={<Building2 className="w-4 h-4" />}>
            <div className="grid grid-cols-2 gap-3">
              <Segmented
                label="Start from"
                value={direction}
                onChange={setDirection}
                options={[
                  { value: 'fromCarpet', label: 'Carpet area' },
                  { value: 'fromSba', label: 'Super built-up' },
                ]}
              />
              <Segmented
                label="Unit"
                value={unit}
                onChange={setUnit}
                options={[
                  { value: 'sqft', label: 'sq ft' },
                  { value: 'sqm', label: 'm²' },
                ]}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {direction === 'fromCarpet' ? (
                <NumField label="RERA carpet area" unit={u} value={carpet} onChange={setCarpet} />
              ) : (
                <NumField label="Super built-up area (quoted)" unit={u} value={sba} onChange={setSba} />
              )}
              <NumField label="Exclusive balcony / verandah / terrace" unit={u} value={balcony} onChange={setBalcony} hint="Excluded from RERA carpet" />
              <NumField label="Wall allowance" unit="% of carpet" value={wallPct} onChange={setWallPct} hint="External & shared walls, shafts. Assumption — often ~10–15%." />
              <NumField label="Loading (common areas)" unit="% of built-up" value={loadingPct} onChange={setLoadingPct} hint="Lobby, stairs, lifts, clubhouse share. Ask the developer." />
              <NumField label="Rate per unit of SBA (optional)" unit={`₹/${u}`} value={rate} onChange={setRate} />
            </div>
            <ErrorBox messages={errors} />
          </Card>
          <HowItWorks
            items={[
              'Built-up area = carpet area + exclusive balcony/verandah/terrace + wall allowance (carpet × wall %).',
              'Super built-up area = built-up area × (1 + loading %). Reverse mode solves the same equations backwards.',
              'Loading on carpet = SBA ÷ carpet − 1; efficiency = carpet ÷ SBA.',
              'RERA (Real Estate (Regulation and Development) Act, 2016, Sec. 2(k)): carpet area is the net usable floor area of an apartment, excluding external walls, service-shaft areas, exclusive balcony/verandah and exclusive open terrace, but including internal partition walls. RERA requires sale on carpet area.',
              'Wall % and loading % differ by project and state rules; the results are estimates — rely on the area statement in your agreement for sale.',
            ]}
          />
        </>
      }
      results={
        <Card title="Results" actions={<CopyButton text={report} disabled={!r} />}>
          {r ? (
            <div className="space-y-4">
              <BigResult
                label={direction === 'fromCarpet' ? 'Super built-up area' : 'Estimated RERA carpet area'}
                value={`${fmt(direction === 'fromCarpet' ? r.superBuiltUp : r.carpet, 2)} ${u}`}
                sub={other(direction === 'fromCarpet' ? r.superBuiltUp : r.carpet)}
              />
              <div>
                <ResultRow label="RERA carpet area" value={`${fmt(r.carpet, 2)} ${u}`} />
                <ResultRow label="+ Balcony / terrace" value={`${fmt(parseNum(balcony), 2)} ${u}`} />
                <ResultRow label="+ Wall allowance" value={`${fmt(r.wallArea, 2)} ${u}`} />
                <ResultRow label="= Built-up area" value={`${fmt(r.builtUp, 2)} ${u}`} strong />
                <ResultRow label="+ Common-area share" value={`${fmt(r.commonShare, 2)} ${u}`} />
                <ResultRow label="= Super built-up area" value={`${fmt(r.superBuiltUp, 2)} ${u}`} strong />
                <ResultRow label="Loading on carpet" value={`${fmt(r.loadingOnCarpetPercent, 1)} %`} />
                <ResultRow label="Efficiency (carpet ÷ SBA)" value={`${fmt(r.efficiencyPercent, 1)} %`} />
                {showPrice && (
                  <>
                    <ResultRow label="Total price" value={`₹${fmt(price * r.superBuiltUp, 0)}`} strong />
                    <ResultRow label="Effective rate per carpet unit" value={`₹${fmt((price * r.superBuiltUp) / r.carpet, 2)}/${u}`} />
                  </>
                )}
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
