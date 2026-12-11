import {
  Activity,
  Archive,
  CheckCircle2,
  Download,
  FileWarning,
  HardDrive,
  Image as ImageIcon,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { ArchiveBuildResult } from '../../utils/imageArchive';
import { formatBytes } from '../../utils/imageArchive';
import type { BatchProgressUpdate } from '../../utils/imageArchive/zipEngine';

interface StudioMetricsBarProps {
  totalCount: number;
  selectedCount: number;
  corruptedCount: number;
  duplicateCount: number;
  originalSelectedBytes: number;
  estimatedOptimizedBytes: number;
  hasLossyEstimate: boolean;
  isProcessing: boolean;
  isPaused: boolean;
  progress: BatchProgressUpdate | null;
  buildResult: ArchiveBuildResult | null;
  failedCountInQueue: number;
  onCompile: () => void;
  onPauseResume: () => void;
  onCancel: () => void;
  onRetryFailed: () => void;
  onDownloadPrimary: () => void;
}

export default function StudioMetricsBar({
  totalCount,
  selectedCount,
  corruptedCount,
  duplicateCount,
  originalSelectedBytes,
  estimatedOptimizedBytes,
  hasLossyEstimate,
  isProcessing,
  isPaused,
  progress,
  buildResult,
  failedCountInQueue,
  onCompile,
  onPauseResume,
  onCancel,
  onRetryFailed,
  onDownloadPrimary,
}: StudioMetricsBarProps) {
  const actualSavedBytes = buildResult
    ? buildResult.originalSelectedBytes - buildResult.totalZipSize
    : 0;
  const actualCompressionRatio =
    buildResult && buildResult.originalSelectedBytes > 0
      ? Math.round((actualSavedBytes / buildResult.originalSelectedBytes) * 100)
      : 0;

  const targetCompareBytes = buildResult
    ? buildResult.totalZipSize
    : estimatedOptimizedBytes;
  const fillPercent =
    originalSelectedBytes > 0
      ? Math.min(100, Math.max(4, Math.round((targetCompareBytes / originalSelectedBytes) * 100)))
      : 0;

  return (
    <div className="space-y-4">
      {/* Prominent Privacy & Zero-Upload Security Banner */}
      <div className="p-3.5 sm:px-5 rounded-2xl bg-gradient-to-r from-indigo-50/90 via-violet-50/70 to-sky-50/80 dark:from-indigo-950/35 dark:via-violet-950/25 dark:to-sky-950/25 border border-indigo-200/70 dark:border-indigo-800/50 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-start sm:items-center gap-3 text-indigo-950 dark:text-indigo-100">
          <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0 ring-1 ring-emerald-500/20">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-extrabold tracking-tight">100% Private Client-Side Studio</span>
            </div>
            <p className="text-indigo-800/90 dark:text-indigo-200/85 text-[11px] mt-0.5">
              Your images never leave your device. All image processing and ZIP generation happen locally in your browser.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
          <span className="px-2.5 py-1 rounded-lg bg-white/90 dark:bg-zinc-900/90 border border-indigo-200/70 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 font-bold shadow-2xs">
            OffscreenCanvas Worker
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-white/90 dark:bg-zinc-900/90 border border-emerald-200/70 dark:border-emerald-800/60 text-emerald-600 dark:text-emerald-400 font-bold shadow-2xs">
            AES-256 • ZIP64 • Split
          </span>
        </div>
      </div>

      {/* Real-Time Studio KPI Cards & Primary Execution Controls (shown after images are uploaded) */}
      {totalCount > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-2 saas-card p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
              Selected Images
            </span>
            <span className="p-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <ImageIcon className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-black font-mono text-zinc-900 dark:text-white tracking-tight">
              {selectedCount}
            </span>
            <span className="text-xs text-zinc-400 font-mono">/ {totalCount}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1 text-[10px]">
            {duplicateCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-bold">
                {duplicateCount} dup
              </span>
            )}
            {corruptedCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold">
                {corruptedCount} error
              </span>
            )}
            {duplicateCount === 0 && corruptedCount === 0 && (
              <span className="text-zinc-400">Queue verified</span>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 saas-card p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
              Original Input
            </span>
            <span className="p-1 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <HardDrive className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-1.5 text-2xl font-black font-mono text-zinc-900 dark:text-white tracking-tight">
            {formatBytes(originalSelectedBytes)}
          </div>
          <span className="text-[10px] text-zinc-400 mt-1.5">
            Source bytes queued
          </span>
        </div>

        <div className="lg:col-span-2 saas-card p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
              {buildResult ? 'Actual Final ZIP' : 'Estimated Output'}
            </span>
            <span className={`p-1 rounded-lg ${buildResult ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-violet-500/10 text-violet-600 dark:text-violet-400'}`}>
              <Sparkles className="w-3.5 h-3.5" />
            </span>
          </div>
          {buildResult ? (
            <>
              <div className="mt-1.5 text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400 tracking-tight">
                {formatBytes(buildResult.totalZipSize)}
              </div>
              <div className="mt-1.5 space-y-1">
                <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${fillPercent}%` }} />
                </div>
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 block">
                  {actualCompressionRatio >= 0
                    ? `Saved ${actualCompressionRatio}% (${formatBytes(actualSavedBytes)})`
                    : `+${Math.abs(actualCompressionRatio)}% container size`}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="mt-1.5 text-2xl font-black font-mono text-indigo-600 dark:text-indigo-400 tracking-tight">
                ~{formatBytes(estimatedOptimizedBytes)}
              </div>
              <div className="mt-1.5 space-y-1">
                {originalSelectedBytes > 0 && (
                  <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div className="h-full bg-indigo-500/80 rounded-full" style={{ width: `${fillPercent}%` }} />
                  </div>
                )}
                <span className="text-[10px] text-zinc-400 block">
                  {hasLossyEstimate ? 'Estimated pre-build' : 'Approx. container'}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="col-span-2 md:col-span-1 lg:col-span-2 saas-card p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
              Telemetry
            </span>
            <span className="p-1 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Activity className="w-3.5 h-3.5" />
            </span>
          </div>
          {buildResult ? (
            <>
              <div className="mt-1.5 text-sm font-black font-mono text-zinc-900 dark:text-white">
                {buildResult.durationMs}ms • {buildResult.avgSpeedMBps} MB/s
              </div>
              <span className="text-[10px] text-zinc-500 mt-1 font-mono">
                {buildResult.processedCount} ok • {buildResult.failedCount} err
              </span>
            </>
          ) : isProcessing && progress ? (
            <>
              <div className="mt-1.5 text-lg font-black font-mono text-indigo-600 dark:text-indigo-400">
                {progress.overallPercent}% ({progress.completedCount}/{progress.totalCount})
              </div>
              <span className="text-[10px] text-zinc-500 mt-1 font-mono">
                {progress.speedMBps > 0 ? `${progress.speedMBps.toFixed(1)} MB/s` : 'Starting...'}
                {progress.etaSeconds !== null ? ` • ETA ${progress.etaSeconds}s` : ''}
              </span>
            </>
          ) : (
            <>
              <div className="mt-1.5 text-sm font-bold text-zinc-700 dark:text-zinc-300">
                Engine Ready
              </div>
              <span className="text-[10px] text-zinc-400 mt-1">Awaiting compile</span>
            </>
          )}
        </div>

        {/* Action Cluster */}
        <div className="col-span-2 md:col-span-3 lg:col-span-4 rounded-2xl p-3.5 bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/80 dark:from-indigo-950/40 dark:via-zinc-900 dark:to-violet-950/30 border border-indigo-200/80 dark:border-indigo-800/70 shadow-sm flex flex-col justify-center gap-2">
          {!isProcessing ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onCompile}
                disabled={selectedCount === 0}
                className="saas-button-primary flex-1 py-2.5 text-xs cursor-pointer"
              >
                <Archive className="w-4 h-4" />
                <span>
                  {selectedCount === 0
                    ? 'Select Images to Archive'
                    : `Compile ZIP (${selectedCount})`}
                </span>
              </button>

              {buildResult && (
                <button
                  type="button"
                  onClick={onDownloadPrimary}
                  className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{buildResult.isSplit ? 'Part ZIP' : 'Download'}</span>
                </button>
              )}

              {failedCountInQueue > 0 && (
                <button
                  type="button"
                  onClick={onRetryFailed}
                  className="px-3 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-amber-100 transition cursor-pointer"
                  title="Retry failed images"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry ({failedCountInQueue})</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onPauseResume}
                  className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  <span>{isPaused ? 'Resume Batch' : 'Pause Batch'}</span>
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="py-2 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 text-xs font-bold inline-flex items-center gap-1 hover:bg-rose-100 transition cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              </div>
              {progress && (
                <div className="space-y-1">
                  <div className="w-full h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-violet-600 transition-all duration-150"
                      style={{ width: `${progress.overallPercent}%` }}
                    />
                  </div>
                  <p className="text-[10px] font-mono text-zinc-500 truncate">
                    {progress.statusMessage}
                  </p>
                </div>
              )}
            </div>
          )}

          {buildResult && !isProcessing && (
            <div className="flex items-center justify-between text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                {buildResult.isSplit
                  ? `${buildResult.volumes.length} split parts ready`
                  : `${buildResult.archiveFilename} ready`}
              </span>
              {buildResult.failedCount > 0 && (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                  <FileWarning className="w-3.5 h-3.5" /> {buildResult.failedCount} failed
                </span>
              )}
            </div>
          )}
        </div>
        </div>
      )}
    </div>
  );
}
