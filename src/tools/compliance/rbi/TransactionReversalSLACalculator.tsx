import { useState, useMemo } from 'react';
import {
  Clock,
  ShieldCheck,
  Landmark,
  Copy,
  Check,
  IndianRupee,
  FileText,
  Download
} from 'lucide-react';
import ComplianceDisclaimer from '../../../components/compliance/ComplianceDisclaimer';
import { addDays, formatISODate, todayInTimeZone, todayISO } from '../../../utils/dates';
import { TAT_CATEGORIES, computeTat } from './tatRules';

export default function TransactionReversalSLACalculator() {
  const [selectedCategory, setSelectedCategory] = useState<string>('upi_p2p');
  const [transactionDate, setTransactionDate] = useState<string>(() => formatISODate(addDays(todayInTimeZone(), -7)));
  const [reversalDate, setReversalDate] = useState<string>(() => todayISO());
  const [isResolved, setIsResolved] = useState<boolean>(false);
  const [transactionAmount, setTransactionAmount] = useState<number>(2500);
  const [bankName, setBankName] = useState<string>('State Bank of India');
  const [refNumber, setRefNumber] = useState<string>('UPI/429182910283');
  const [copied, setCopied] = useState(false);

  const activeCategory = useMemo(() => {
    return TAT_CATEGORIES.find(c => c.id === selectedCategory) || TAT_CATEGORIES[0];
  }, [selectedCategory]);

  const calculation = useMemo(() => {
    const r = computeTat(transactionDate, isResolved ? reversalDate : todayISO(), activeCategory);
    return {
      tDateString: transactionDate,
      deadLineString: r ? r.deadlineISO : 'invalid date',
      delayDays: r ? r.delayDays : 0,
      statutoryCompensation: r ? r.compensation : 0,
      isOverdue: r ? r.isOverdue : false
    };
  }, [transactionDate, reversalDate, isResolved, activeCategory]);

  const grievanceLetter = `To,
The Principal Nodal Officer / Grievance Redressal Officer
${bankName}

Subject: Compensation for delayed reversal of a failed transaction - RBI circular DPSS.CO.PD No.629/02.01.014/2019-20 dated 20 September 2019

Dear Sir/Madam,

I am writing regarding a failed transaction:
- Channel: ${activeCategory.channel}
- Transaction Reference / RRN: ${refNumber}
- Transaction Date (T): ${calculation.tDateString}
- Amount: ₹${transactionAmount.toLocaleString('en-IN')}
- Nature of Issue: ${activeCategory.scenario}

Under the RBI circular on harmonisation of Turn Around Time (TAT) and customer compensation for failed transactions:
1. The TAT for this case is ${activeCategory.tatSla}, i.e. by ${calculation.deadLineString}.
2. The reversal / credit was delayed by ${calculation.delayDays} calendar day(s) beyond the TAT.
3. Compensation of ₹${activeCategory.fixedDailyComp} per day of delay is payable without the customer having to lodge a claim.

Amount due: ₹${calculation.statutoryCompensation.toLocaleString('en-IN')} as compensation (₹${activeCategory.fixedDailyComp} x ${calculation.delayDays} day(s))${isResolved ? '' : `, plus reversal of the transaction amount of ₹${transactionAmount.toLocaleString('en-IN')}`}.

If this complaint is not resolved, or I do not receive a reply within 30 days, I may approach the RBI Ombudsman under the Reserve Bank - Integrated Ombudsman Scheme, 2021.

Yours sincerely,
Account Holder`;

  const handleCopyGrievance = () => {
    void navigator.clipboard.writeText(grievanceLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadGrievance = () => {
    const letter = grievanceLetter;

    const blob = new Blob([letter], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `RBI_TAT_Grievance_${refNumber.replace(/[^a-zA-Z0-9]/g, '_')}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <ComplianceDisclaimer sources="RBI circular DPSS.CO.PD No.629/02.01.014/2019-20 dated 20 Sep 2019 (TAT harmonisation; T = calendar date of transaction) and the RB-Integrated Ombudsman Scheme, 2021" />
      {/* Top Action Toolbar */}
      <div className="saas-card bg-emerald-500/5 dark:bg-emerald-500/10 border-emerald-500/20 p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>RBI Circular DPSS.CO.PD No.629 (20 Sep 2019) TAT</span>
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
          <ShieldCheck className="w-4 h-4" />
          <span>&inr;100/Day Customer Compensation Mandate</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Calculator Configuration (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="saas-card p-6 rounded-xl space-y-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wider">
              Failed Transaction Details
            </h3>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Payment Rail / Modality
              </label>
              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden font-medium"
              >
                {TAT_CATEGORIES.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.channel} — {c.tatSla} (Auto-Comp: ₹{c.fixedDailyComp}/day)
                  </option>
                ))}
              </select>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Scenario: {activeCategory.scenario}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Bank / Issuer Name
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={e => setBankName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Reference / RRN Number
                </label>
                <input
                  type="text"
                  value={refNumber}
                  onChange={e => setRefNumber(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Transaction Amount (₹)
                </label>
                <input
                  type="number"
                  value={transactionAmount}
                  onChange={e => setTransactionAmount(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Transaction Date (T)
                </label>
                <input
                  type="date"
                  value={transactionDate}
                  onChange={e => setTransactionDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isResolved}
                  onChange={e => setIsResolved(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Transaction has already been reversed / credited (Specify Reversal Date)
                </span>
              </label>

              {isResolved && (
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Actual Reversal Date
                  </label>
                  <input
                    type="date"
                    value={reversalDate}
                    onChange={e => setReversalDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Reference */}
          <div className="saas-card p-5 rounded-xl space-y-3">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Landmark className="w-4 h-4 text-emerald-600" />
              RBI TAT Harmonisation Framework (Circular 2019)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              T is the calendar date of the transaction and R is the day the reversal concludes and funds reach the customer. Compensation (₹100 per day beyond the TAT) is to be paid suo moto, without the customer lodging a complaint. Off-us PPI transactions follow the TAT of the system they ride on (UPI, card network, IMPS). The circular covers domestic transactions only.
            </p>
          </div>
        </div>

        {/* Right Column: Statutory Compensation & Grievance Exporter (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Compensation Metric Card */}
          <div
            className={`saas-card p-6 rounded-xl border ${
              calculation.isOverdue
                ? 'border-rose-500/30 bg-rose-500/5'
                : 'border-emerald-500/30 bg-emerald-500/5'
            } space-y-4`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Compensation Due (indicative)
              </span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                  calculation.isOverdue
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                }`}
              >
                {calculation.isOverdue ? 'SLA BREACHED' : 'WITHIN STATUTORY SLA'}
              </span>
            </div>

            <div>
              <span className="text-xs text-slate-500 block">Total Compensation Payable:</span>
              <div className="text-4xl font-extrabold text-slate-900 dark:text-white flex items-center gap-1 mt-1">
                <IndianRupee className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                {calculation.statutoryCompensation.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">TAT (RBI circular):</span>
                <span className="font-semibold text-slate-900 dark:text-white">{activeCategory.tatSla}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Resolution Deadline:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{calculation.deadLineString}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Delayed Days:</span>
                <span className={`font-bold ${calculation.delayDays > 0 ? 'text-rose-600' : 'text-slate-900 dark:text-white'}`}>
                  {calculation.delayDays} day(s)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Daily Penalty Rate:</span>
                <span className="font-semibold text-slate-900 dark:text-white">₹{activeCategory.fixedDailyComp} / day</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-slate-700">
                <span>Total Recovery (Principal + Penalty):</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  ₹{(transactionAmount + calculation.statutoryCompensation).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          {/* Grievance Draft Card */}
          <div className="saas-card p-5 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-emerald-600" />
                Banking Ombudsman Notice
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleCopyGrievance}
                  className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                  title="Copy Notice"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={handleDownloadGrievance}
                  className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  title="Download Notice"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              Draft complaint for your bank's grievance / Principal Nodal Officer. Approach the RBI Ombudsman only if the bank rejects it or does not reply within 30 days.
            </p>
            <div className="p-3 bg-slate-900 text-slate-200 font-mono text-[11px] rounded-lg h-44 overflow-y-auto whitespace-pre-wrap leading-relaxed">
{`To: Principal Nodal Officer, ${bankName}
Subject: Claim for Compensation under RBI Circular DPSS.CO.PD No.629/02.01.014/2019-20

Transaction: ${refNumber}
Channel: ${activeCategory.channel}
Delay: ${calculation.delayDays} calendar day(s) beyond TAT
Compensation Claimed: ₹${calculation.statutoryCompensation.toLocaleString('en-IN')}

Non-payment of TAT compensation may be raised with the RBI Ombudsman under the RB-IOS, 2021 if unresolved after 30 days.`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
