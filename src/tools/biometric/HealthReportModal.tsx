import { useEffect, useId, useMemo, useRef } from 'react';
import { CheckCheck, Copy, FileJson, FileText, Printer, X } from 'lucide-react';
import { downloadTextFile, reportToText, type DiagnosticReport } from './report';

interface Props {
  report: DiagnosticReport;
  onClose: () => void;
  copy: (text: string, key: string) => void;
  copiedKey: string | null;
}

const VERDICT_STYLE: Record<DiagnosticReport['verdict']['kind'], string> = {
  ready: 'text-emerald-600 dark:text-emerald-400',
  action_required: 'text-rose-600 dark:text-rose-400',
  incomplete: 'text-amber-600 dark:text-amber-400',
  simulated: 'text-indigo-600 dark:text-indigo-400',
  not_run: 'text-zinc-500',
};

export default function HealthReportModal({ report, onClose, copy, copiedKey }: Props) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const text = useMemo(() => reportToText(report), [report]);
  const fileBase = `biometric-report-${report.selectedDevice.model.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${report.generatedAt.slice(0, 19).replace(/[:T]/g, '')}`;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="max-w-xl w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="p-3.5 sm:p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-800/40">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Printer className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h3 id={titleId} className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Diagnostic Health Report
              </h3>
              <p className="text-[11px] text-zinc-500">{report.mode === 'simulated' ? 'Simulated results — not from a real device' : 'Results from the connected device'}</p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close report"
            className="w-7 h-7 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 flex items-center justify-center transition-all cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
          {report.mode === 'simulated' && (
            <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-[11px] text-indigo-800 dark:text-indigo-200">
              <strong>Simulator results.</strong> Switch to Live USB and run diagnostics to get a report about this computer.
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="p-2 sm:p-2.5 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-800">
              <span className="text-[9px] text-zinc-400 font-bold uppercase block">Device</span>
              <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 truncate block mt-0.5" title={report.selectedDevice.model}>
                {report.selectedDevice.model}
              </span>
            </div>
            <div className="p-2 sm:p-2.5 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-800">
              <span className="text-[9px] text-zinc-400 font-bold uppercase block">Mode</span>
              <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 block mt-0.5">{report.mode === 'simulated' ? 'Simulator' : 'Live'}</span>
            </div>
            <div className="p-2 sm:p-2.5 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-800">
              <span className="text-[9px] text-zinc-400 font-bold uppercase block">Verdict</span>
              <span className={`text-[11px] font-bold block mt-0.5 ${VERDICT_STYLE[report.verdict.kind]}`}>{report.verdict.label}</span>
            </div>
            <div className="p-2 sm:p-2.5 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-800">
              <span className="text-[9px] text-zinc-400 font-bold uppercase block">Browser</span>
              <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 truncate block mt-0.5">{report.environment?.browser ?? '…'}</span>
            </div>
          </div>
          <p className="text-[11px] text-zinc-600 dark:text-zinc-400">{report.verdict.detail}</p>

          <div>
            <span className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">Technician report (plain text):</span>
            <pre className="text-[10px] font-mono leading-relaxed bg-zinc-950 text-emerald-400 p-3 rounded-lg border border-zinc-800 overflow-auto max-h-60 whitespace-pre-wrap">{text}</pre>
          </div>

          <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-[10px] text-amber-800 dark:text-amber-300 leading-relaxed">
            <strong>Scope:</strong> this report covers browser access, RD Service reachability, what the device reported, and the device certificate&apos;s dates. It is not a
            UIDAI certification. No Aadhaar number, biometric image or PID data is included.
          </div>
        </div>

        <div className="p-3 sm:p-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-all cursor-pointer"
          >
            Close
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copy(text, 'report')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-all cursor-pointer"
            >
              {copiedKey === 'report' ? <CheckCheck className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
              {copiedKey === 'report' ? 'Copied!' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`${fileBase}.txt`, text, 'text/plain')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-all cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" /> .txt
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`${fileBase}.json`, JSON.stringify(report, null, 2), 'application/json')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-all cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5" aria-hidden="true" /> .json
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" /> Print / PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
