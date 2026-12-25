import { useState, useMemo } from 'react';
import { Copy, Hash, RefreshCw, Layers, AlertTriangle } from 'lucide-react';
import { validateGstInvoiceNumber, GST_INVOICE_NO_MAX } from '../utils/tax/amountInWords';

export default function InvoiceNumberGenerator() {
  const [prefix, setPrefix] = useState<string>('INV');
  const [separator, setSeparator] = useState<string>('-');
  const [dateFormat, setDateFormat] = useState<string>('YYYYMM');
  const [startNumber, setStartNumber] = useState<number>(1);
  const [padding, setPadding] = useState<number>(4);
  const [batchSize, setBatchSize] = useState<number>(10);
  const [now, setNow] = useState<Date>(() => new Date());
  const [copied, setCopied] = useState<boolean>(false);

  const generatedNumbers = useMemo(() => {
    const list: string[] = [];
    const date = now;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    // Indian financial year (Apr–Mar), e.g. "2627" for FY 2026-27
    const fyStart = date.getMonth() >= 3 ? year : year - 1;
    const fy = `${String(fyStart).slice(-2)}${String(fyStart + 1).slice(-2)}`;

    let dateSegment = '';
    if (dateFormat === 'YYYY') dateSegment = String(year);
    else if (dateFormat === 'YYYYMM') dateSegment = `${year}${month}`;
    else if (dateFormat === 'YYYYMMDD') dateSegment = `${year}${month}${day}`;
    else if (dateFormat === 'FY') dateSegment = fy;

    for (let i = 0; i < batchSize; i++) {
      const currentNum = startNumber + i;
      const paddedNum = String(currentNum).padStart(padding, '0');
      const parts = [prefix, dateSegment, paddedNum].filter(Boolean);
      list.push(parts.join(separator));
    }
    return list;
  }, [prefix, separator, dateFormat, startNumber, padding, batchSize, now]);

  // GST (CGST Rule 46): max 16 characters; only letters, digits, "-" and "/".
  const gstIssue = generatedNumbers
    .map((n) => ({ sample: n, err: validateGstInvoiceNumber(n) }))
    .find((x) => x.err !== null) ?? null;

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedNumbers.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
      {/* Settings configuration */}
      <div className="lg:col-span-2 saas-card p-6 space-y-6">
        <div className="flex justify-between items-center pb-3 border-b border-zinc-200/50 dark:border-zinc-800/50">
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <Hash className="w-5 h-5 text-indigo-500" />
              <span>Invoice Sequence Settings</span>
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Customize serial formats for business transactions.</p>
          </div>
          <button
            onClick={() => setNow(new Date())}
            title="Refresh date stamp"
            className="p-1.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg text-xs font-bold transition"
          >
            <RefreshCw className="w-4 h-4 text-indigo-500" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase">Prefix Code</label>
            <input
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value.toUpperCase())}
              className="saas-input w-full"
              placeholder="INV, QT, TX"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase">Separator</label>
            <select
              value={separator}
              onChange={(e) => setSeparator(e.target.value)}
              className="saas-select w-full cursor-pointer"
            >
              <option value="-">Dash (-)</option>
              <option value="/">Slash (/)</option>
              <option value="_">Underscore (_) — not allowed in GST invoices</option>
              <option value="">None (Empty)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase">Date Stamp Format</label>
            <select
              value={dateFormat}
              onChange={(e) => setDateFormat(e.target.value)}
              className="saas-select w-full cursor-pointer"
            >
              <option value="YYYYMM">YearMonth (YYYYMM)</option>
              <option value="YYYYMMDD">YearMonthDay (YYYYMMDD)</option>
              <option value="YYYY">Year Only (YYYY)</option>
              <option value="FY">Financial Year (e.g. 2627)</option>
              <option value="none">No Date Stamp</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase">Padding (Digits Width)</label>
            <select
              value={padding}
              onChange={(e) => setPadding(parseInt(e.target.value, 10))}
              className="saas-select w-full cursor-pointer"
            >
              <option value={2}>2 Digits (01)</option>
              <option value={3}>3 Digits (001)</option>
              <option value={4}>4 Digits (0001)</option>
              <option value={6}>6 Digits (000001)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase">Start Serial Counter</label>
            <input
              type="number"
              value={startNumber}
              onChange={(e) => setStartNumber(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="saas-input w-full"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase">Quantity to Generate ({batchSize})</label>
            <input
              type="range"
              min={1}
              max={100}
              value={batchSize}
              onChange={(e) => setBatchSize(parseInt(e.target.value, 10))}
              className="w-full h-1.5 mt-3.5 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>
        </div>
      </div>

      {/* Generated Sequence Output */}
      <div className="saas-card p-6 space-y-6 flex flex-col justify-between">
        <div className="flex justify-between items-center pb-3 border-b border-zinc-200/50 dark:border-zinc-800/50">
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-500" />
              <span>Generated Run</span>
            </h3>
          </div>
          <button
            onClick={handleCopy}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copied ? 'Copied!' : 'Copy List'}</span>
          </button>
        </div>

        {gstIssue ? (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-300 flex gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Not valid as a GST invoice number: {gstIssue.err} (e.g. &quot;{gstIssue.sample}&quot;). GST invoices need a
              unique serial of at most {GST_INVOICE_NO_MAX} characters per financial year.
            </span>
          </div>
        ) : (
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
            Meets the GST invoice number format (≤ {GST_INVOICE_NO_MAX} characters, letters/digits/-/ only).
          </p>
        )}

        <div className="flex-1 mt-4">
          <textarea
            readOnly
            value={generatedNumbers.join('\n')}
            className="w-full h-72 font-mono text-sm p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 rounded-xl outline-none resize-none leading-relaxed text-zinc-755 dark:text-zinc-350"
          />
        </div>
      </div>
    </div>
  );
}
