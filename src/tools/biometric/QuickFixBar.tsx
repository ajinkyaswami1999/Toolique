import { Sparkles } from 'lucide-react';

const FIXES = [
  { id: 'err-1140', label: 'Error 1140 (Not Attached)', tone: 'rose' },
  { id: 'err-720', label: 'Error 720 (Not Registered)', tone: 'amber' },
  { id: 'err-1001-expired', label: 'Error 1001/1003 (Token Expired)', tone: 'rose' },
  { id: 'err-port-conflict', label: 'Port 11100 Conflict', tone: 'blue' },
  { id: 'err-browser-ssl', label: 'Browser Local Access / SSL', tone: 'purple' },
  { id: 'err-system-time-sync', label: 'Error 219 (Clock Desync)', tone: 'zinc' },
] as const;

const TONES: Record<(typeof FIXES)[number]['tone'], string> = {
  rose: 'border-rose-300 dark:border-rose-700/60 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40',
  amber: 'border-amber-300 dark:border-amber-700/60 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40',
  blue: 'border-blue-300 dark:border-blue-700/60 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40',
  purple: 'border-purple-300 dark:border-purple-700/60 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40',
  zinc: 'border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700',
};

export default function QuickFixBar({ onJump }: { onJump: (guideId: string) => void }) {
  return (
    <div className="bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-orange-500/10 border border-amber-500/20 dark:border-amber-500/30 rounded-xl p-2.5 sm:p-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5 whitespace-nowrap">
            <Sparkles className="w-3 h-3 text-amber-500" aria-hidden="true" />
            Common Fixes:
          </span>
          <span className="text-[10px] text-zinc-500 hidden xl:inline">Remedies for banking & CSP kiosk error codes</span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {FIXES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onJump(f.id)}
              className={`px-2 py-0.5 rounded-md text-[11px] font-medium bg-white dark:bg-zinc-800 border shadow-2xs transition-all cursor-pointer ${TONES[f.tone]}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
