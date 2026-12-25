/**
 * Small shared UI primitives for the architecture geometry / scale / area /
 * egress tools. Styling follows the existing saas-card / saas-input conventions.
 */
import { useState, type ReactNode } from 'react';
import { Copy, Check, Info, AlertTriangle, Plus, Trash2 } from 'lucide-react';

export function ToolLayout({ inputs, results, below }: { inputs: ReactNode; results: ReactNode; below?: ReactNode }) {
  return (
    <div className="max-w-5xl mx-auto space-y-6 text-left">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-7 space-y-6">{inputs}</div>
        <div className="md:col-span-5 space-y-6">{results}</div>
      </div>
      {below}
    </div>
  );
}

export function Card({ title, icon, actions, children }: { title: string; icon?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="p-6 saas-card space-y-4">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
        <h3 className="font-bold text-sm text-zinc-800 dark:text-white flex items-center gap-2">
          {icon && <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">{icon}</span>}
          {title}
        </h3>
        {actions}
      </div>
      {children}
    </div>
  );
}

const labelCls = 'block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5';

export function NumField({
  label,
  value,
  onChange,
  unit,
  hint,
  step = 'any',
  invalid,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  unit?: string;
  hint?: string;
  step?: string;
  invalid?: boolean;
}) {
  return (
    <label className="block">
      <span className={labelCls}>
        {label}
        {unit && <span className="font-normal text-zinc-400"> ({unit})</span>}
      </span>
      <input
        type="number"
        inputMode="decimal"
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        className={`saas-input w-full ${invalid ? 'ring-1 ring-rose-400 border-rose-400' : ''}`}
      />
      {hint && <span className="block text-[10px] text-zinc-400 mt-1">{hint}</span>}
    </label>
  );
}

export function TextField({ label, value, onChange, type = 'text', hint }: { label: string; value: string; onChange: (v: string) => void; type?: string; hint?: string }) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="saas-input w-full" />
      {hint && <span className="block text-[10px] text-zinc-400 mt-1">{hint}</span>}
    </label>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
  hint,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; group?: string }[];
  hint?: string;
}) {
  const groups = Array.from(new Set(options.map((o) => o.group ?? '')));
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="saas-select saas-input w-full">
        {groups.map((g) =>
          g ? (
            <optgroup key={g} label={g}>
              {options.filter((o) => o.group === g).map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </optgroup>
          ) : (
            options.filter((o) => !o.group).map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))
          ),
        )}
      </select>
      {hint && <span className="block text-[10px] text-zinc-400 mt-1">{hint}</span>}
    </label>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label?: string }) {
  return (
    <div>
      {label && <span className={labelCls}>{label}</span>}
      <div className="flex flex-wrap gap-1 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg" role="radiogroup">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={`flex-1 min-w-fit px-2.5 py-1.5 rounded-md text-[11px] font-bold transition-colors ${
              value === o.value ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CopyButton({ text, disabled }: { text: string; disabled?: boolean }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <button
      type="button"
      onClick={onCopy}
      disabled={disabled}
      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-[11px] font-bold"
    >
      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

export function BigResult({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20">
      <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-300 uppercase tracking-widest">{label}</span>
      <div className="text-2xl font-black mt-1 font-mono text-zinc-950 dark:text-white break-all">{value}</div>
      {sub && <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">{sub}</div>}
    </div>
  );
}

export function ResultRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between items-baseline gap-4 py-1.5 border-b border-zinc-100 dark:border-zinc-800 last:border-0 text-xs">
      <span className="text-zinc-500 dark:text-zinc-400">{label}</span>
      <span className={`font-mono text-right ${strong ? 'font-black text-zinc-950 dark:text-white' : 'font-semibold text-zinc-800 dark:text-zinc-200'}`}>{value}</span>
    </div>
  );
}

export function ErrorBox({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <div role="alert" className="p-3 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 space-y-1">
      {messages.map((m) => (
        <div key={m} className="flex gap-2 items-start">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>{m}</span>
        </div>
      ))}
    </div>
  );
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'ok' | 'bad' }) {
  const toneCls = {
    info: 'bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300',
    warn: 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-200',
    ok: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200',
    bad: 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200',
  }[tone];
  return <div className={`p-3 rounded-lg border text-[11px] leading-relaxed ${toneCls}`}>{children}</div>;
}

export function HowItWorks({ items }: { items: ReactNode[] }) {
  return (
    <div className="p-5 saas-card">
      <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5 mb-2">
        <Info className="w-3.5 h-3.5 text-indigo-500" /> How it's calculated
      </h4>
      <ul className="list-disc pl-5 space-y-1 text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </div>
  );
}

export function AddRowButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-indigo-300 dark:border-indigo-500/40 text-indigo-600 dark:text-indigo-400 text-[11px] font-bold hover:bg-indigo-50 dark:hover:bg-indigo-500/10">
      <Plus className="w-3 h-3" /> {label}
    </button>
  );
}

export function RemoveRowButton({ onClick, disabled, label = 'Remove row' }: { onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} className="p-2 rounded-lg text-zinc-400 hover:text-rose-500 disabled:opacity-30 disabled:hover:text-zinc-400">
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}

export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[11px]">
        <thead>
          <tr className="text-left text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
            {head.map((h) => (
              <th key={h} className="py-1.5 pr-3 font-semibold whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-zinc-50 dark:border-zinc-800/60 last:border-0">
              {r.map((c, j) => (
                <td key={j} className="py-1.5 pr-3 font-mono text-zinc-700 dark:text-zinc-300 whitespace-nowrap">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
