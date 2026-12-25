import { Activity, AlertCircle, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import type { DiagnosticStatus } from '../../types/biometric';

const ACTIVE_GREEN =
  'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 shadow-xs font-semibold';
const ACTIVE_AMBER =
  'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-300 dark:border-amber-700 shadow-xs font-semibold';
const INACTIVE =
  'bg-zinc-50 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100';

function SegmentButton({
  active,
  activeClass,
  onClick,
  children,
  size,
}: {
  active: boolean;
  activeClass: string;
  onClick: () => void;
  children: ReactNode;
  size: 'sm' | 'md';
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`${size === 'sm' ? 'py-1' : 'py-1.5'} px-2 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
        active ? activeClass : INACTIVE
      }`}
    >
      {children}
    </button>
  );
}

export function ModeToggle({
  mode,
  onChange,
  label,
  size = 'sm',
}: {
  mode: 'mock' | 'live';
  onChange: (mode: 'mock' | 'live') => void;
  label: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div role="group" aria-label={label}>
      <span className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">{label}</span>
      <div className="grid grid-cols-2 gap-1.5">
        <SegmentButton size={size} active={mode === 'mock'} activeClass={ACTIVE_GREEN} onClick={() => onChange('mock')}>
          Simulator
        </SegmentButton>
        <SegmentButton size={size} active={mode === 'live'} activeClass={ACTIVE_GREEN} onClick={() => onChange('live')}>
          Live USB
        </SegmentButton>
      </div>
    </div>
  );
}

export function EnvToggle({
  env,
  onChange,
  size = 'sm',
}: {
  env: 'P' | 'PP';
  onChange: (env: 'P' | 'PP') => void;
  size?: 'sm' | 'md';
}) {
  return (
    <div role="group" aria-label="UIDAI environment">
      <div className="flex items-center justify-between mb-1">
        <span className="block text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
          UIDAI Env (<code className="font-mono text-zinc-600 dark:text-zinc-300">env</code>)
        </span>
        <span
          className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
            env === 'P'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
          }`}
        >
          {env === 'P' ? 'Production' : 'Pre-Prod'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <SegmentButton size={size} active={env === 'P'} activeClass={ACTIVE_GREEN} onClick={() => onChange('P')}>
          P (Prod)
        </SegmentButton>
        <SegmentButton size={size} active={env === 'PP'} activeClass={ACTIVE_AMBER} onClick={() => onChange('PP')}>
          PP (Pre-Prod)
        </SegmentButton>
      </div>
    </div>
  );
}

const BADGE = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border';

export function StatusBadge({ status }: { status: DiagnosticStatus }) {
  switch (status) {
    case 'pass':
      return (
        <span className={`${BADGE} bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800`}>
          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          Pass
        </span>
      );
    case 'fail':
      return (
        <span className={`${BADGE} bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800`}>
          <XCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          Fail
        </span>
      );
    case 'inconclusive':
      return (
        <span className={`${BADGE} bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800`}>
          <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          Inconclusive
        </span>
      );
    case 'skipped':
      return (
        <span className={`${BADGE} bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700`}>
          <AlertCircle className="w-3 h-3" aria-hidden="true" />
          Skipped
        </span>
      );
    case 'running':
      return (
        <span className={`${BADGE} bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800`}>
          <Activity className="w-3 h-3 animate-spin" aria-hidden="true" />
          Checking…
        </span>
      );
    default:
      return (
        <span className={`${BADGE} bg-zinc-100 text-zinc-500 dark:bg-zinc-800/60 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800`}>
          Idle
        </span>
      );
  }
}
