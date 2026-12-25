import { useState, useMemo } from 'react';
import { Landmark, Copy, Check, AlertTriangle } from 'lucide-react';
import { computeGratuity, GRATUITY_CEILING } from '../utils/tax/gratuity';

export default function GratuityCalculator() {
  const [basicSalary, setBasicSalary] = useState<number>(50000);
  const [yearsOfService, setYearsOfService] = useState<number>(7);
  const [extraMonths, setExtraMonths] = useState<number>(0);
  const [isCovered, setIsCovered] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const result = useMemo(
    () => computeGratuity({ monthlyWages: basicSalary, years: yearsOfService, months: extraMonths, covered: isCovered }),
    [basicSalary, yearsOfService, extraMonths, isCovered]
  );
  const gratuityAmount = result.statutoryAmount;

  const copyReport = () => {
    const text = `Gratuity Calculation Report (Toolique)
----------------------------------------
Last Drawn Salary (Basic+DA): ₹${basicSalary.toLocaleString('en-IN')}/mo
Tenure of Service           : ${yearsOfService} years ${extraMonths} months (counted: ${result.countedYears} years)
Act Coverage                : ${isCovered ? 'Covered under Gratuity Act (15/26)' : 'Not Covered under Gratuity Act (15/30)'}
----------------------------------------
EST. GRATUITY PAYOUT        : ₹${gratuityAmount.toLocaleString('en-IN')}${result.cappedByCeiling ? ' (capped at ₹20 lakh statutory ceiling)' : ''}
Tax-exempt u/s 10(10)       : ₹${result.taxExempt.toLocaleString('en-IN')}
----------------------------------------`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Inputs Panel */}
      <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-6">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white">Gratuity Parameters</h3>

        {/* Basic Salary */}
        <div>
          <label className="block text-sm font-semibold text-slate-600 dark:text-slate-350 mb-2">
            Last Drawn Salary (Basic + DA - ₹)
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 font-bold">₹</span>
            <input
              type="number"
              value={basicSalary}
              onChange={(e) => setBasicSalary(Math.max(0, Number(e.target.value)))}
              className="w-full pl-8 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-teal-500 bg-transparent text-slate-800 dark:text-white font-medium"
              placeholder="Enter monthly basic salary + DA"
            />
          </div>
        </div>

        {/* Years of Service */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-semibold text-slate-600 dark:text-slate-350">
              Years of Continuous Service
            </label>
            <input
              type="number"
              value={yearsOfService}
              onChange={(e) => setYearsOfService(Math.max(0, Math.floor(Number(e.target.value))))}
              className="w-16 px-2 py-1 text-right rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent font-bold text-teal-600 dark:text-teal-400 text-sm focus:outline-none"
            />
          </div>
          <input
            type="range"
            min="0"
            max="45"
            step="1"
            value={yearsOfService}
            onChange={(e) => setYearsOfService(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-teal-500"
          />
          <div className="flex justify-between items-center mt-3">
            <label className="text-sm font-semibold text-slate-600 dark:text-slate-350">
              Additional Months (0–11)
            </label>
            <input
              type="number"
              min={0}
              max={11}
              value={extraMonths}
              onChange={(e) => setExtraMonths(Math.min(11, Math.max(0, Math.floor(Number(e.target.value)))))}
              className="w-16 px-2 py-1 text-right rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent font-bold text-teal-600 dark:text-teal-400 text-sm focus:outline-none"
            />
          </div>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 leading-relaxed">
            {isCovered
              ? 'Covered employees: a final part-year of more than 6 months counts as a full year.'
              : 'Not covered: only completed years of service are counted.'}
          </p>
        </div>

        {/* Covered Option */}
        <div>
          <label className="block text-sm font-semibold text-slate-600 dark:text-slate-350 mb-2">
            Employer Status
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setIsCovered(true)}
              className={`py-2.5 rounded-xl border font-bold text-xs transition ${
                isCovered
                  ? 'border-teal-500 bg-teal-500/5 text-teal-600 dark:text-teal-400'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              Covered under Act
            </button>
            <button
              onClick={() => setIsCovered(false)}
              className={`py-2.5 rounded-xl border font-bold text-xs transition ${
                !isCovered
                  ? 'border-teal-500 bg-teal-500/5 text-teal-600 dark:text-teal-400'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              Not Covered
            </button>
          </div>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-2 leading-relaxed">
            Covered (15/26): establishments with 10 or more employees — last drawn basic + DA, 26 working days.
            <br />
            Not covered (15/30): use the average salary of the last 10 months; half a month&apos;s salary per completed year.
          </p>
        </div>
      </div>

      {/* Results Panel */}
      <div className="lg:col-span-7 flex flex-col justify-between p-6 rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-950 text-white shadow-xl">
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Gratuity Payout Estimate</span>
              <h3 className="text-xl font-bold text-slate-200 mt-1">Gratuity Balance</h3>
            </div>
            <button
              onClick={copyReport}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Report'}</span>
            </button>
          </div>

          {!result.meetsFiveYearRule && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 flex items-start gap-2.5 text-xs font-semibold leading-normal">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div>
                <div className="font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wide">Eligibility Warning</div>
                <div className="mt-0.5">
                  Under the Payment of Gratuity Act, a minimum of 5 years of continuous service is mandatory for gratuity entitlement (except in cases of death or disablement). Since the tenure is {yearsOfService} year(s) {extraMonths} month(s), you may not be eligible yet. Fixed-term employees become eligible after 1 year under the Code on Social Security, 2020.
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <div className="flex justify-between items-center text-sm py-2 border-b border-slate-800/40">
              <span className="text-slate-400 font-semibold">Last Drawn Salary (Basic+DA)</span>
              <span className="font-bold">₹{basicSalary.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b border-slate-800/40">
              <span className="text-slate-400 font-semibold">Service Tenure</span>
              <span className="font-bold">{yearsOfService}y {extraMonths}m → {result.countedYears} years counted</span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b border-slate-800/40">
              <span className="text-slate-400 font-semibold">Formula Amount</span>
              <span className="font-bold">₹{result.formulaAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b border-slate-800/40">
              <span className="text-slate-400 font-semibold">Tax-exempt u/s 10(10)</span>
              <span className="font-bold">₹{result.taxExempt.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b border-slate-800/40">
              <span className="text-slate-400 font-semibold">Formula Factor</span>
              <span className="font-bold">{isCovered ? '15 / 26 days' : '15 / 30 days'}</span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-teal-500 to-indigo-600 p-5 rounded-2xl mt-8 flex justify-between items-center shadow-lg shadow-teal-500/10">
          <div>
            <span className="text-xs font-semibold text-teal-100 uppercase tracking-wider">Estimated Gratuity Payout</span>
            <div className="text-3xl font-black text-white mt-0.5">₹{gratuityAmount.toLocaleString('en-IN')}</div>
            {result.cappedByCeiling && (
              <div className="text-[10px] text-teal-100 mt-1">Capped at the statutory ceiling of ₹{GRATUITY_CEILING.toLocaleString('en-IN')}</div>
            )}
          </div>
          <div className="p-3 bg-white/10 rounded-xl">
            <Landmark className="w-6 h-6 text-white" />
          </div>
        </div>
        <p className="text-[10px] text-slate-400 mt-4 leading-relaxed">
          Estimate only. Statutory ceiling and income-tax exemption for private-sector employees: ₹20 lakh. Under the
          Code on Social Security, 2020, &quot;wages&quot; may include allowances exceeding 50% of total pay — check
          your payslip structure and employer policy.
        </p>
      </div>
    </div>
  );
}

