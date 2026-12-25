import { useState, useMemo } from 'react';
import { Clipboard, Check } from 'lucide-react';
import {
  computeIncomeTax,
  getStandardDeduction,
  getSlabs,
  describeSlabs,
  TAX_CONFIGS,
  FINANCIAL_YEARS,
  DEFAULT_FY,
  type FinancialYear,
  type AgeGroup,
  type IncomeTaxResult,
} from '../utils/tax/incomeTax';

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const num = (v: string) => Math.max(0, Number(v) || 0);

function NumberField({
  label,
  value,
  onChange,
  small,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  small?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className={`${small ? 'text-[9.5px]' : 'text-[10px]'} font-black uppercase text-zinc-400`}>{label}</label>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(num(e.target.value))}
        className={`saas-input ${small ? 'text-xs' : ''}`}
      />
    </div>
  );
}

function Breakdown({ r }: { r: IncomeTaxResult }) {
  return (
    <dl className="text-[10.5px] text-zinc-500 dark:text-zinc-400 space-y-0.5 pt-1">
      <div className="flex justify-between"><dt>Tax on slabs</dt><dd>{inr(r.slabTax)}</dd></div>
      {r.rebate > 0 && <div className="flex justify-between"><dt>Rebate (s.87A)</dt><dd>−{inr(r.rebate)}</dd></div>}
      {r.surcharge > 0 && (
        <div className="flex justify-between"><dt>Surcharge ({r.surchargeRate}%, after marginal relief)</dt><dd>{inr(r.surcharge)}</dd></div>
      )}
      <div className="flex justify-between"><dt>Health &amp; Education Cess (4%)</dt><dd>{inr(r.cess)}</dd></div>
      <div className="flex justify-between"><dt>Effective rate</dt><dd>{r.effectiveRate}%</dd></div>
    </dl>
  );
}

export default function IncomeTaxCalculator() {
  const [fy, setFy] = useState<FinancialYear>(DEFAULT_FY);
  const [age, setAge] = useState<AgeGroup>('below60');
  const [salary, setSalary] = useState<number>(1000000);
  const [otherIncome, setOtherIncome] = useState<number>(50000);
  const [ded80c, setDed80c] = useState<number>(150000);
  const [ded80d, setDed80d] = useState<number>(25000);
  const [hra, setHra] = useState<number>(50000);
  const [homeLoanInterest, setHomeLoanInterest] = useState<number>(0);
  const [nps80ccd1b, setNps80ccd1b] = useState<number>(0);
  const [employerNps, setEmployerNps] = useState<number>(0);
  const [copied, setCopied] = useState(false);

  const cfg = TAX_CONFIGS[fy];

  const result = useMemo(() => {
    const isSalaried = salary > 0;
    const salaryIncome = salary;

    // Old regime: standard deduction (salary only) + Chapter VI-A deductions, HRA, s.24(b)
    const oldSd = isSalaried ? Math.min(salaryIncome, getStandardDeduction(fy, 'old')) : 0;
    const old80c = Math.min(ded80c, 150000);
    const old80dCap = age === 'below60' ? 25000 : 50000; // self/family only
    const old80d = Math.min(ded80d, old80dCap);
    const oldHomeLoan = Math.min(homeLoanInterest, 200000);
    const old1b = Math.min(nps80ccd1b, 50000);
    const oldDeductions = oldSd + old80c + old80d + hra + oldHomeLoan + old1b + employerNps;
    const oldTaxable = Math.max(0, salaryIncome + otherIncome - oldDeductions);

    // New regime: standard deduction + employer NPS u/s 80CCD(2) only
    const newSd = isSalaried ? Math.min(salaryIncome, getStandardDeduction(fy, 'new')) : 0;
    const newTaxable = Math.max(0, salaryIncome + otherIncome - newSd - employerNps);

    return {
      oldDeductions,
      newDeductions: newSd + employerNps,
      oldSd,
      newSd,
      old: computeIncomeTax({ fy, regime: 'old', taxableIncome: oldTaxable, age }),
      new: computeIncomeTax({ fy, regime: 'new', taxableIncome: newTaxable, age }),
    };
  }, [fy, age, salary, otherIncome, ded80c, ded80d, hra, homeLoanInterest, nps80ccd1b, employerNps]);

  const oldTax = result.old.totalTax;
  const newTax = result.new.totalTax;
  const preferred = oldTax < newTax ? 'Old Regime' : 'New Regime';

  const handleCopy = () => {
    let text = `Indian Income Tax Estimate (${cfg.label})\n`;
    text += `Old Regime Tax: ${inr(oldTax)} (taxable ${inr(result.old.taxableIncome)})\n`;
    text += `New Regime Tax: ${inr(newTax)} (taxable ${inr(result.new.taxableIncome)})\n`;
    text += `Lower-tax Regime: ${preferred} (Saves ${inr(Math.abs(oldTax - newTax))})\n`;
    text += 'Estimate only — Toolique.in';
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const newSlabs = describeSlabs(getSlabs(fy, 'new'));
  const oldSlabs = describeSlabs(getSlabs(fy, 'old', age));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Inputs */}
        <div className="lg:col-span-5 space-y-4">
          <div className="saas-card p-5 space-y-4 text-left">
            <h3 className="text-sm font-black text-zinc-900 dark:text-white">Income Details &amp; Deductions</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-zinc-400">Financial Year</label>
                <select value={fy} onChange={(e) => setFy(e.target.value as FinancialYear)} className="saas-input">
                  {FINANCIAL_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {TAX_CONFIGS[y].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-zinc-400">Age</label>
                <select value={age} onChange={(e) => setAge(e.target.value as AgeGroup)} className="saas-input">
                  <option value="below60">Below 60</option>
                  <option value="senior">60 – 79 (Senior)</option>
                  <option value="superSenior">80+ (Super Senior)</option>
                </select>
              </div>
            </div>
            <p className="text-[10px] text-zinc-450 dark:text-zinc-500 leading-relaxed">{cfg.note}</p>

            <div className="space-y-3.5">
              <NumberField label="Gross Annual Salary (₹)" value={salary} onChange={setSalary} />
              <NumberField label="Other Income (interest, rent etc.) (₹)" value={otherIncome} onChange={setOtherIncome} />
              <NumberField label="Employer NPS Contribution – 80CCD(2) (₹, both regimes)" value={employerNps} onChange={setEmployerNps} small />

              <div className="border-t border-zinc-200/20 pt-3.5 space-y-3">
                <h4 className="text-[10.5px] font-black uppercase text-zinc-450 tracking-wider">Old Regime Deductions</h4>
                <div className="grid grid-cols-2 gap-4">
                  <NumberField label="Section 80C (Max 1.5L)" value={ded80c} onChange={setDed80c} small />
                  <NumberField
                    label={`Section 80D (Max ${age === 'below60' ? '25k' : '50k'}, self)`}
                    value={ded80d}
                    onChange={setDed80d}
                    small
                  />
                  <NumberField label="80CCD(1B) NPS (Max 50k)" value={nps80ccd1b} onChange={setNps80ccd1b} small />
                  <NumberField label="Home Loan Interest 24(b) (Max 2L)" value={homeLoanInterest} onChange={setHomeLoanInterest} small />
                </div>
                <NumberField label="HRA / Other Exemptions (₹)" value={hra} onChange={setHra} />
              </div>
            </div>
          </div>
        </div>

        {/* Right Output Comparison */}
        <div className="lg:col-span-7 space-y-4">
          <div className="saas-card p-6 space-y-5 text-left font-semibold">
            <div className="flex justify-between items-center pb-2 border-b border-zinc-200/40 dark:border-zinc-800/40">
              <h3 className="text-sm font-black text-zinc-900 dark:text-white">Regime Comparison ({cfg.label})</h3>
              <button
                type="button"
                onClick={handleCopy}
                className="saas-button-secondary py-1 px-3 text-[10px] inline-flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Clipboard className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Summary'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-zinc-200/50 dark:border-zinc-800/60 bg-zinc-50/20 dark:bg-zinc-950/20 space-y-2">
                <div className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Old Tax Regime</div>
                <div className="text-xs text-zinc-450 dark:text-zinc-500">
                  Deductions: {inr(result.oldDeductions)} · Taxable: {inr(result.old.taxableIncome)}
                </div>
                <div className="text-2xl font-black text-zinc-900 dark:text-white mt-2">{inr(oldTax)}</div>
                <Breakdown r={result.old} />
              </div>

              <div className="p-4 rounded-xl border border-zinc-200/50 dark:border-zinc-800/60 bg-zinc-50/20 dark:bg-zinc-950/20 space-y-2">
                <div className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">New Tax Regime</div>
                <div className="text-xs text-zinc-450 dark:text-zinc-500">
                  Deductions: {inr(result.newDeductions)} · Taxable: {inr(result.new.taxableIncome)}
                </div>
                <div className="text-2xl font-black text-indigo-650 dark:text-indigo-400 mt-2">{inr(newTax)}</div>
                <Breakdown r={result.new} />
              </div>
            </div>

            <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-xs text-emerald-800 dark:text-emerald-400 font-semibold flex items-center justify-between">
              <div>
                Lower tax: <strong className="uppercase">{oldTax === newTax ? 'Either regime' : preferred}</strong>
              </div>
              <div>Saves {inr(Math.abs(oldTax - newTax))}</div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[10.5px]">
              {[
                { title: `New regime slabs (${cfg.label})`, rows: newSlabs },
                { title: `Old regime slabs (${age === 'below60' ? 'below 60' : age === 'senior' ? '60–79' : '80+'})`, rows: oldSlabs },
              ].map((t) => (
                <table key={t.title} className="w-full">
                  <caption className="text-left font-black uppercase text-zinc-400 pb-1">{t.title}</caption>
                  <tbody>
                    {t.rows.map((row) => (
                      <tr key={row.range} className="border-t border-zinc-200/30 dark:border-zinc-800/40">
                        <td className="py-0.5 text-zinc-500">{row.range}</td>
                        <td className="py-0.5 text-right text-zinc-700 dark:text-zinc-300">{row.rate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}
            </div>

            <p className="text-[10px] text-zinc-450 dark:text-zinc-500 font-semibold leading-relaxed border-t border-zinc-200/20 pt-3">
              <strong>Note:</strong> Standard deduction on salary: {inr(cfg.newRegime.standardDeduction)} (new) /{' '}
              {inr(cfg.oldRegime.standardDeduction)} (old). Rebate u/s 87A: up to {inr(cfg.newRegime.rebate.maxRebate)} if
              taxable income ≤ {inr(cfg.newRegime.rebate.incomeLimit)} in the new regime (with marginal relief just above),
              and up to {inr(cfg.oldRegime.rebate.maxRebate)} if ≤ {inr(cfg.oldRegime.rebate.incomeLimit)} in the old regime.
              Surcharge applies above ₹50 lakh (capped at 25% in the new regime) with marginal relief; 4% cess on top.
              Capital gains taxed at special rates are not included. This is an estimate, not tax advice.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
