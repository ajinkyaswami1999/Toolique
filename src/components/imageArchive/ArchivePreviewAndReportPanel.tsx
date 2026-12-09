import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  FileSpreadsheet,
  Folder,
  FolderOpen,
  Image as ImageIcon,
  PlusCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  buildArchiveFolderTree,
  formatBytes,
  type ArchiveBuildResult,
  type FolderTreeNode,
  type ResolvedArchiveEntry,
  type ZipArchiveSettings,
} from '../../utils/imageArchive';

interface ArchivePreviewAndReportPanelProps {
  mode: 'preview' | 'report';
  previewPlan: ResolvedArchiveEntry[];
  zipSettings: ZipArchiveSettings;
  buildResult: ArchiveBuildResult | null;
  onDownloadPrimary: () => void;
  onDownloadVolume: (filename: string, url: string) => void;
  onDownloadManifest: () => void;
  onDownloadCsv: () => void;
  onRetryFailed: () => void;
  onCreateAnother: () => void;
  onClearQueue: () => void;
}

function FolderTreeItem({ node, depth = 0 }: { node: FolderTreeNode; depth?: number }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ paddingLeft: depth * 16 }}>
      <div className="flex items-center justify-between py-1 px-2 rounded-lg hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50 text-xs">
        <button
          type="button"
          onClick={() => node.isFolder && setOpen(!open)}
          className={`flex items-center gap-1.5 min-w-0 text-left ${node.isFolder ? 'cursor-pointer font-bold text-indigo-700 dark:text-indigo-300' : 'text-zinc-700 dark:text-zinc-300'}`}
        >
          {node.isFolder ? (
            open ? <FolderOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" /> : <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          ) : (
            <ImageIcon className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          )}
          <span className="truncate font-mono">{node.name}{node.isFolder ? '/' : ''}</span>
        </button>
        <span className="text-[10px] font-mono text-zinc-400 shrink-0">
          {node.isFolder ? `${node.children.length} item(s) • ` : ''}
          {formatBytes(node.sizeBytes)}
        </span>
      </div>
      {node.isFolder && open && node.children.map((ch) => <FolderTreeItem key={ch.path} node={ch} depth={depth + 1} />)}
    </div>
  );
}

export default function ArchivePreviewAndReportPanel({
  mode,
  previewPlan,
  zipSettings,
  buildResult,
  onDownloadPrimary,
  onDownloadVolume,
  onDownloadManifest,
  onDownloadCsv,
  onRetryFailed,
  onCreateAnother,
  onClearQueue,
}: ArchivePreviewAndReportPanelProps) {
  const [reportFilter, setReportFilter] = useState<'all' | 'done' | 'error' | 'skipped'>('all');

  if (mode === 'preview') {
    const extraFiles: Array<{ path: string; size: number }> = [];
    if (zipSettings.includeManifest) extraFiles.push({ path: 'manifest.json', size: 1024 });
    if (zipSettings.includeReportCsv) extraFiles.push({ path: 'report.csv', size: 1024 });
    const tree = buildArchiveFolderTree(previewPlan, extraFiles);
    const collisionsAdjusted = previewPlan.filter((e) => e.hasCollisionAdjusted).length;
    const collisionsSkipped = previewPlan.filter((e) => e.wasSkippedByCollision).length;
    const warningCount = previewPlan.filter((e) => e.warnings.length > 0).length;

    return (
      <div className="saas-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div>
            <h3 className="font-bold text-sm text-zinc-950 dark:text-white">
              Archive Structure &amp; Path Preview ({previewPlan.length} queued items)
            </h3>
            <p className="text-[11px] text-zinc-500">
              Target ZIP: <code className="font-mono text-indigo-600">{zipSettings.archiveName || 'images-archive'}.zip</code>
              {collisionsAdjusted > 0 ? ` • ${collisionsAdjusted} collision-renamed` : ''}
              {collisionsSkipped > 0 ? ` • ${collisionsSkipped} skipped` : ''}
              {warningCount > 0 ? ` • ${warningCount} compatibility note(s)` : ''}
            </p>
          </div>
        </div>

        {previewPlan.length === 0 ? (
          <div className="py-8 text-center text-xs text-zinc-500">
            Select one or more valid images in the queue to preview the ZIP directory tree.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 max-h-[400px] overflow-y-auto">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 mb-2">
                Virtual Folder Tree
              </div>
              {tree.map((node) => (
                <FolderTreeItem key={node.path} node={node} />
              ))}
            </div>

            <div className="lg:col-span-7 overflow-x-auto max-h-[400px] overflow-y-auto border border-zinc-200 dark:border-zinc-800 rounded-2xl">
              <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                <thead className="bg-zinc-50 dark:bg-zinc-950 sticky top-0">
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[10px] uppercase text-zinc-400 font-bold">
                    <th className="py-2 px-3">Source File</th>
                    <th className="py-2 px-3">Resolved Archive Path</th>
                    <th className="py-2 px-3">Out Format</th>
                    <th className="py-2 px-3">Status / Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                  {previewPlan.map((entry) => (
                    <tr key={entry.item.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30">
                      <td className="py-2 px-3 font-medium truncate max-w-[140px]" title={entry.item.originalName}>
                        {entry.item.originalName}
                      </td>
                      <td className="py-2 px-3 font-mono text-indigo-600 dark:text-indigo-400 truncate max-w-[180px]" title={entry.archivePath}>
                        {entry.wasSkippedByCollision ? <s className="text-zinc-400">{entry.archivePath}</s> : entry.archivePath}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] uppercase">
                        {entry.outputMime.replace('image/', '')}
                      </td>
                      <td className="py-2 px-3 text-[11px]">
                        {entry.wasSkippedByCollision ? (
                          <span className="text-amber-600 font-bold">Skipped (collision)</span>
                        ) : entry.hasCollisionAdjusted ? (
                          <span className="text-amber-600 font-semibold">Auto-renamed</span>
                        ) : entry.warnings.length > 0 ? (
                          <span className="text-amber-600 inline-flex items-center gap-1" title={entry.warnings.join(' | ')}>
                            <AlertTriangle className="w-3 h-3 shrink-0" /> {entry.warnings[0]}
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-semibold">Ready</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Report Mode
  if (!buildResult) {
    return (
      <div className="saas-card p-8 text-center space-y-2">
        <FileSpreadsheet className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mx-auto" />
        <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
          No Archive Compiled Yet
        </h3>
        <p className="text-xs text-zinc-500 max-w-md mx-auto">
          Click <strong>Compile ZIP</strong> above to generate your archive. Once finished, exact byte counts, compression ratio, split-part downloads, <code className="font-mono">manifest.json</code>, <code className="font-mono">report.csv</code>, and per-file outcomes will appear here.
        </p>
      </div>
    );
  }

  const savedBytes = buildResult.originalSelectedBytes - buildResult.totalZipSize;
  const savedPct =
    buildResult.originalSelectedBytes > 0
      ? Math.round((savedBytes / buildResult.originalSelectedBytes) * 100)
      : 0;
  const ratioText =
    buildResult.originalSelectedBytes > 0
      ? `${((buildResult.totalZipSize / buildResult.originalSelectedBytes) * 100).toFixed(1)}% of original`
      : '100%';

  const filteredRows = buildResult.rows.filter((r) =>
    reportFilter === 'all' ? true : r.status === reportFilter
  );

  return (
    <div className="saas-card p-5 space-y-5">
      {/* Header & Primary Download Cluster */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-zinc-950 dark:text-white">
              Archive Output &amp; Batch Processing Report
            </h3>
            <p className="text-[11px] text-zinc-500 font-mono">
              {buildResult.processedCount} packed • {buildResult.failedCount} failed • {buildResult.skippedCount} skipped • {buildResult.durationMs}ms ({buildResult.avgSpeedMBps} MB/s)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onDownloadPrimary}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download {buildResult.archiveFilename} ({formatBytes(buildResult.primaryBlob.size)})</span>
          </button>

          <button
            type="button"
            onClick={onDownloadCsv}
            className="saas-button-secondary py-2 px-3 text-xs cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>report.csv</span>
          </button>

          <button
            type="button"
            onClick={onDownloadManifest}
            className="saas-button-secondary py-2 px-3 text-xs cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>manifest.json</span>
          </button>
        </div>
      </div>

      {/* Multi-Volume Split Archive Downloads */}
      {buildResult.isSplit && (
        <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-2.5">
          <div className="text-xs font-extrabold text-indigo-900 dark:text-indigo-200">
            Split Archive Volumes ({buildResult.volumes.length} parts — download every file into the same folder before extracting)
          </div>
          <div className="flex flex-wrap gap-2">
            {buildResult.volumes.map((v) => (
              <button
                key={v.partNumber}
                type="button"
                onClick={() => onDownloadVolume(v.filename, v.url)}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-indigo-300 dark:border-indigo-700 text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{v.filename} ({formatBytes(v.size)})</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Visual Storage Weight & Savings Comparison Bar */}
      {buildResult.originalSelectedBytes > 0 && (() => {
        const orig = buildResult.originalSelectedBytes;
        const optPct = Math.min(100, Math.max(2, Math.round((buildResult.optimizedTotalBytes / orig) * 100)));
        const zipPct = Math.min(100, Math.max(2, Math.round((buildResult.totalZipSize / orig) * 100)));
        return (
          <div className="p-4 rounded-2xl bg-zinc-50/80 dark:bg-zinc-950/50 border border-zinc-200/80 dark:border-zinc-800 space-y-2.5 text-xs">
            <div className="flex justify-between items-center font-bold text-zinc-700 dark:text-zinc-300">
              <span>Size Reduction Breakdown</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">
                {savedPct >= 0 ? `Saved ${savedPct}% total footprint` : `+${Math.abs(savedPct)}% container overhead`}
              </span>
            </div>
            <div className="space-y-2 text-[11px] font-mono">
              <div>
                <div className="flex justify-between text-zinc-500 mb-0.5"><span>Original Input (100%)</span><span>{formatBytes(orig)}</span></div>
                <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden"><div className="h-full bg-zinc-500 rounded-full w-full" /></div>
              </div>
              <div>
                <div className="flex justify-between text-indigo-600 dark:text-indigo-400 mb-0.5"><span>Optimized Image Payloads ({optPct}%)</span><span>{formatBytes(buildResult.optimizedTotalBytes)}</span></div>
                <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden"><div className="h-full bg-indigo-500 rounded-full" style={{ width: `${optPct}%` }} /></div>
              </div>
              <div>
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold mb-0.5"><span>Final Compiled ZIP ({zipPct}%)</span><span>{formatBytes(buildResult.totalZipSize)}</span></div>
                <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${zipPct}%` }} /></div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Actual Analytics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 block uppercase">Original Input</span>
          <span className="text-sm font-black font-mono text-zinc-900 dark:text-white">
            {formatBytes(buildResult.originalSelectedBytes)}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 block uppercase">Optimized Entries</span>
          <span className="text-sm font-black font-mono text-indigo-600 dark:text-indigo-400">
            {formatBytes(buildResult.optimizedTotalBytes)}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 block uppercase">Actual ZIP Size</span>
          <span className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400">
            {formatBytes(buildResult.totalZipSize)}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 block uppercase">Compression Ratio</span>
          <span className="text-sm font-black font-mono text-zinc-900 dark:text-white">
            {ratioText} ({savedPct >= 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`})
          </span>
        </div>
      </div>

      {/* Report Filter + Secondary Lifecycle Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          {(['all', 'done', 'error', 'skipped'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setReportFilter(status)}
              className={`px-2.5 py-1 rounded-lg font-bold capitalize cursor-pointer ${
                reportFilter === status
                  ? 'bg-indigo-600 text-white'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {buildResult.failedCount > 0 && (
            <button
              type="button"
              onClick={onRetryFailed}
              className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry Failed
            </button>
          )}
          <button
            type="button"
            onClick={onCreateAnother}
            className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" /> Create Another Archive
          </button>
          <button
            type="button"
            onClick={onClearQueue}
            className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Queue
          </button>
        </div>
      </div>

      {/* Per-File Table */}
      <div className="overflow-x-auto max-h-[380px] overflow-y-auto border border-zinc-200 dark:border-zinc-800 rounded-2xl">
        <table className="w-full text-left text-xs border-collapse min-w-[700px]">
          <thead className="bg-zinc-50 dark:bg-zinc-950 sticky top-0">
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-bold uppercase text-zinc-400">
              <th className="py-2 px-3">Archive Path</th>
              <th className="py-2 px-3">Status</th>
              <th className="py-2 px-3 text-right">Original</th>
              <th className="py-2 px-3 text-right">Output</th>
              <th className="py-2 px-3">Dimensions</th>
              <th className="py-2 px-3">Notes / Errors</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
            {filteredRows.map((row) => (
              <tr key={row.id}>
                <td className="py-2 px-3 font-mono font-semibold text-zinc-900 dark:text-zinc-100 max-w-[220px] truncate" title={row.archivePath}>
                  {row.archivePath}
                </td>
                <td className="py-2 px-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      row.status === 'done'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : row.status === 'error'
                          ? 'bg-rose-500/15 text-rose-600'
                          : 'bg-amber-500/15 text-amber-700'
                    }`}
                  >
                    {row.status}
                  </span>
                </td>
                <td className="py-2 px-3 text-right font-mono">{formatBytes(row.originalSize)}</td>
                <td className="py-2 px-3 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {formatBytes(row.outputSize)}
                </td>
                <td className="py-2 px-3 font-mono text-zinc-500">
                  {row.originalDimensions} &rarr; {row.outputDimensions}
                </td>
                <td className="py-2 px-3 text-[11px] text-zinc-500 max-w-[240px]">
                  {row.errorMessage ? (
                    <span className="text-rose-600 font-semibold">{row.errorMessage}</span>
                  ) : row.warnings.length > 0 ? (
                    <span className="text-amber-600">{row.warnings.join(' | ')}</span>
                  ) : (
                    <span>OK ({row.durationMs}ms)</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
