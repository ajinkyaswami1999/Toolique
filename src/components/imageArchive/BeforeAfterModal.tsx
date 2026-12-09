import { useEffect, useState } from 'react';
import { Download, RotateCcw, Sliders, SplitSquareVertical, X } from 'lucide-react';
import {
  formatBytes,
  ImageWorkerPool,
  processSingleImage,
  type ImageProcessingSettings,
  type ImageQueueItem,
  type PerImageOverride,
  type ResizeMode,
  type SupportedOutputFormat,
} from '../../utils/imageArchive';

interface BeforeAfterModalProps {
  item: ImageQueueItem;
  globalSettings: ImageProcessingSettings;
  useWebWorkers: boolean;
  onUpdateOverride: (itemId: string, override: PerImageOverride | undefined) => void;
  onClose: () => void;
}

export default function BeforeAfterModal({
  item,
  globalSettings,
  useWebWorkers,
  onUpdateOverride,
  onClose,
}: BeforeAfterModalProps) {
  const [splitPos, setSplitPos] = useState(50);
  const [afterUrl, setAfterUrl] = useState<string>('');
  const [afterMeta, setAfterMeta] = useState<{
    size: number;
    width: number;
    height: number;
    mime: string;
    targetSizeMet: boolean;
  } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewErr, setPreviewErr] = useState<string | null>(null);

  const override: PerImageOverride = item.override ?? {
    enabled: false,
    preserveOriginal: globalSettings.preserveOriginal,
    convertFormat: globalSettings.convertFormat,
    quality: globalSettings.quality,
    resizeMode: globalSettings.resizeMode,
    targetWidth: globalSettings.targetWidth,
    targetHeight: globalSettings.targetHeight,
    resizePercent: globalSettings.resizePercent,
    maxFileSizeKB: globalSettings.maxFileSizeKB,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!item.isValidImage) return;
    let cancelled = false;
    const pool = new ImageWorkerPool();
    let createdBlobUrl = '';

    const runPreview = async () => {
      setLoadingPreview(true);
      setPreviewErr(null);
      try {
        const res = await processSingleImage(item, globalSettings, pool, useWebWorkers);
        if (cancelled) return;
        createdBlobUrl = res.mime !== 'image/tiff' ? URL.createObjectURL(res.blob) : '';
        setAfterUrl(createdBlobUrl);
        setAfterMeta({
          size: res.blob.size,
          width: res.width,
          height: res.height,
          mime: res.mime,
          targetSizeMet: res.targetSizeMet,
        });
      } catch (err) {
        if (!cancelled) {
          setPreviewErr(err instanceof Error ? err.message : 'Preview generation failed');
        }
      } finally {
        if (!cancelled) setLoadingPreview(false);
        pool.terminate();
      }
    };

    runPreview();

    return () => {
      cancelled = true;
      pool.terminate();
      if (createdBlobUrl) URL.revokeObjectURL(createdBlobUrl);
    };
  }, [item, globalSettings, useWebWorkers]);

  const savedBytes = afterMeta ? item.size - afterMeta.size : 0;
  const savedPct = afterMeta && item.size > 0 ? Math.round((savedBytes / item.size) * 100) : 0;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-zinc-900 rounded-3xl max-w-4xl w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-zinc-200 dark:border-zinc-800 my-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <SplitSquareVertical className="w-4 h-4 text-indigo-500 shrink-0" />
              <h3 className="font-extrabold text-sm text-zinc-950 dark:text-white truncate">
                Before &amp; After Inspector — {item.name}
              </h3>
            </div>
            <p className="text-[11px] text-zinc-500 font-mono mt-0.5 flex flex-wrap gap-2">
              <span>Original: {formatBytes(item.size)} ({item.width}×{item.height}px)</span>
              {afterMeta && (
                <>
                  <span>&rarr;</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                    Processed: {formatBytes(afterMeta.size)} ({afterMeta.width}×{afterMeta.height}px, {afterMeta.mime.replace('image/', '').toUpperCase()})
                  </span>
                  <span className={savedPct >= 0 ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>
                    ({savedPct >= 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`})
                  </span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 cursor-pointer"
            aria-label="Close comparison modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Comparison Viewport */}
        {previewErr ? (
          <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {previewErr}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="relative h-[320px] sm:h-[400px] w-full rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 select-none flex items-center justify-center">
              {/* Checkerboard for transparency inspection */}
              <div
                className="absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
                }}
              />

              {/* After Image (Full layer underneath) */}
              {afterUrl && (
                <img
                  src={afterUrl}
                  alt="Optimized preview"
                  className="relative max-h-full max-w-full object-contain pointer-events-none"
                />
              )}

              {/* Before Image clipped by slider */}
              {item.previewUrl && (
                <div
                  className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none"
                  style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                >
                  <img
                    src={item.previewUrl}
                    alt="Original preview"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              )}

              {/* Divider Line */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.9)] pointer-events-none"
                style={{ left: `${splitPos}%` }}
              >
                <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 px-1.5 py-1 rounded-full bg-indigo-600 text-white text-[9px] font-bold shadow">
                  ↔
                </span>
              </div>

              <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-bold">
                BEFORE ({formatBytes(item.size)})
              </span>
              <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-indigo-600/90 text-white text-[10px] font-bold">
                {loadingPreview ? 'Rendering...' : `AFTER (${afterMeta ? formatBytes(afterMeta.size) : '...'})`}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="font-bold text-zinc-500">Split View:</span>
              <input
                type="range"
                min="0"
                max="100"
                value={splitPos}
                onChange={(e) => setSplitPos(Number(e.target.value))}
                className="flex-1 accent-indigo-600 cursor-pointer"
                aria-label="Before after slider"
              />
              <span className="font-mono text-zinc-600 dark:text-zinc-400 w-10 text-right">
                {splitPos}%
              </span>
            </div>
          </div>
        )}

        {/* Per-Image Override Controls */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 font-bold text-zinc-900 dark:text-white cursor-pointer">
              <input
                type="checkbox"
                checked={override.enabled}
                onChange={(e) =>
                  onUpdateOverride(item.id, { ...override, enabled: e.target.checked })
                }
                className="rounded text-indigo-600 accent-indigo-600"
              />
              <Sliders className="w-3.5 h-3.5 text-indigo-500" />
              <span>Enable Per-Image Custom Processing Override</span>
            </label>

            {item.override?.enabled && (
              <button
                type="button"
                onClick={() => onUpdateOverride(item.id, undefined)}
                className="text-[11px] font-bold text-zinc-500 hover:text-indigo-600 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset to Global
              </button>
            )}
          </div>

          {override.enabled && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Mode</label>
                <label className="flex items-center gap-1.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(override.preserveOriginal)}
                    onChange={(e) =>
                      onUpdateOverride(item.id, {
                        ...override,
                        preserveOriginal: e.target.checked,
                      })
                    }
                    className="rounded accent-indigo-600"
                  />
                  <span>Preserve Original Bytes</span>
                </label>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Format Override</label>
                <select
                  value={override.convertFormat ?? globalSettings.convertFormat}
                  disabled={Boolean(override.preserveOriginal)}
                  onChange={(e) =>
                    onUpdateOverride(item.id, {
                      ...override,
                      convertFormat: e.target.value as SupportedOutputFormat,
                    })
                  }
                  className="saas-select py-1.5 px-2 text-xs"
                >
                  <option value="original">Keep Original</option>
                  <option value="image/webp">WebP</option>
                  <option value="image/jpeg">JPEG</option>
                  <option value="image/png">PNG</option>
                  <option value="image/avif">AVIF</option>
                  <option value="image/bmp">BMP</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">
                  Quality ({override.quality ?? globalSettings.quality}%)
                </label>
                <input
                  type="range"
                  min="1"
                  max="100"
                  disabled={Boolean(override.preserveOriginal)}
                  value={override.quality ?? globalSettings.quality}
                  onChange={(e) =>
                    onUpdateOverride(item.id, {
                      ...override,
                      quality: Number(e.target.value),
                    })
                  }
                  className="w-full accent-indigo-600 cursor-pointer mt-2"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Resize Override</label>
                <select
                  value={override.resizeMode ?? globalSettings.resizeMode}
                  disabled={Boolean(override.preserveOriginal)}
                  onChange={(e) =>
                    onUpdateOverride(item.id, {
                      ...override,
                      resizeMode: e.target.value as ResizeMode,
                    })
                  }
                  className="saas-select py-1.5 px-2 text-xs"
                >
                  <option value="none">No Resize</option>
                  <option value="fit">Fit (Contain)</option>
                  <option value="fill">Fill (Pad)</option>
                  <option value="crop">Crop (Center)</option>
                  <option value="stretch">Stretch</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Footer Info & Download */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
          <span className="font-mono truncate max-w-md" title={item.sha256}>
            SHA-256: {item.sha256 ? `${item.sha256.slice(0, 20)}...` : 'calculating'}
            {item.dHash ? ` • dHash: ${item.dHash}` : ''}
          </span>
          {afterUrl && (
            <a
              href={afterUrl}
              download={`preview_${item.name}`}
              className="saas-button-secondary py-1.5 px-3 text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save Processed Copy</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
