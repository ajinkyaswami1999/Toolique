import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Check,
  CheckCircle2,
  Eye,
  FileArchive,
  FileCheck2,
  FileSpreadsheet,
  FolderTree,
  Image as ImageIcon,
  Info,
  Layers,
  Lock,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import ArchivePreviewAndReportPanel from '../components/imageArchive/ArchivePreviewAndReportPanel';
import BeforeAfterModal from '../components/imageArchive/BeforeAfterModal';
import ImageQueuePanel from '../components/imageArchive/ImageQueuePanel';
import OptimizationSettingsPanel from '../components/imageArchive/OptimizationSettingsPanel';
import StudioMetricsBar from '../components/imageArchive/StudioMetricsBar';
import ZipAndFolderPanel from '../components/imageArchive/ZipAndFolderPanel';
import {
  DEFAULT_IMAGE_PROCESSING_SETTINGS,
  DEFAULT_ZIP_ARCHIVE_SETTINGS,
  ImageWorkerPool,
  buildImageZipArchive,
  computeDHashFromImage,
  detectFormatCapabilities,
  findDuplicateAndSimilarGroups,
  inspectAndBuildQueueItem,
  resolveArchivePlan,
  type ArchiveBuildResult,
  type BatchProgressUpdate,
  type ImageProcessingSettings,
  type ImageQueueItem,
  type PerImageOverride,
  type ZipArchiveSettings,
} from '../utils/imageArchive';

type StudioTabId =
  | 'images'
  | 'optimize'
  | 'zip'
  | 'folders'
  | 'preview'
  | 'report';

export default function ImagesToZip() {
  const [items, setItems] = useState<ImageQueueItem[]>([]);
  const [processingSettings, setProcessingSettings] = useState<ImageProcessingSettings>(
    DEFAULT_IMAGE_PROCESSING_SETTINGS
  );
  const [zipSettings, setZipSettings] = useState<ZipArchiveSettings>(
    DEFAULT_ZIP_ARCHIVE_SETTINGS
  );
  const [activeTab, setActiveTab] = useState<StudioTabId>('images');
  const [activeWorkflowPreset, setActiveWorkflowPreset] = useState<string>('custom');
  const [enableSimilarHash, setEnableSimilarHash] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState<BatchProgressUpdate | null>(null);
  const [buildResult, setBuildResult] = useState<ArchiveBuildResult | null>(null);
  const [inspectItemId, setInspectItemId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const capabilities = useMemo(() => detectFormatCapabilities(), []);

  // Execution control refs
  const workerPoolRef = useRef<ImageWorkerPool | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isPausedRef = useRef(false);
  const pauseResolverRef = useRef<(() => void) | null>(null);
  const itemsRef = useRef<ImageQueueItem[]>([]);
  const buildResultRef = useRef<ArchiveBuildResult | null>(null);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    buildResultRef.current = buildResult;
  }, [buildResult]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const revokeBuildUrls = useCallback((res: ArchiveBuildResult | null) => {
    if (!res) return;
    for (const v of res.volumes) {
      if (v.url.startsWith('blob:')) URL.revokeObjectURL(v.url);
    }
  }, []);

  // Clean up all object URLs and worker threads on unmount
  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        if (item.previewUrl.startsWith('blob:')) URL.revokeObjectURL(item.previewUrl);
        if (item.afterPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(item.afterPreviewUrl);
      }
      revokeBuildUrls(buildResultRef.current);
      workerPoolRef.current?.terminate();
    };
  }, [revokeBuildUrls]);

  // Compute perceptual hashes lazily if user enables similarity detector after intake
  useEffect(() => {
    if (!enableSimilarHash) return;
    const missing = items.filter((it) => it.isValidImage && !it.dHash && it.previewUrl);
    if (missing.length === 0) return;

    let cancelled = false;
    const computeMissing = async () => {
      const updates = new Map<string, string>();
      for (const it of missing) {
        if (cancelled) return;
        const hash = await new Promise<string>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(computeDHashFromImage(img));
          img.onerror = () => resolve('');
          img.src = it.previewUrl;
        });
        if (hash) updates.set(it.id, hash);
      }
      if (!cancelled && updates.size > 0) {
        setItems((prev) =>
          prev.map((it) => (updates.has(it.id) ? { ...it, dHash: updates.get(it.id) } : it))
        );
      }
    };
    computeMissing();
    return () => {
      cancelled = true;
    };
  }, [enableSimilarHash, items]);

  const handleAddFiles = useCallback(
    async (incoming: Array<{ file: File; relativePath: string }>) => {
      setErrorBanner(null);
      if (incoming.length === 0) return;

      // Process metadata intake in chunks of 20 so 1,000-image folders stay responsive
      const chunkSize = 20;
      const built: ImageQueueItem[] = [];
      for (let i = 0; i < incoming.length; i += chunkSize) {
        const chunk = incoming.slice(i, i + chunkSize);
        const res = await Promise.all(
          chunk.map(({ file, relativePath }) =>
            inspectAndBuildQueueItem(file, relativePath, enableSimilarHash)
          )
        );
        built.push(...res);
      }

      const corruptedCount = built.filter((b) => !b.isValidImage).length;
      setItems((prev) => [...prev, ...built]);
      setBuildResult((prev) => {
        revokeBuildUrls(prev);
        return null;
      });

      if (corruptedCount > 0) {
        showToast(
          `Added ${built.length - corruptedCount} image(s) (${corruptedCount} invalid/unsupported flagged).`
        );
      } else {
        showToast(`Added ${built.length} image(s) locally to studio queue.`);
      }
    },
    [enableSimilarHash, revokeBuildUrls, showToast]
  );

  // Global Clipboard Ctrl+V Paste
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (!e.clipboardData) return;
      const pasted: Array<{ file: File; relativePath: string }> = [];
      const clipboardItems = e.clipboardData.items;
      for (let i = 0; i < clipboardItems.length; i++) {
        if (clipboardItems[i].type.startsWith('image/')) {
          const file = clipboardItems[i].getAsFile();
          if (file) {
            const stamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
            const renamed = new File([file], `clipboard-${stamp}-${i + 1}.png`, {
              type: file.type || 'image/png',
            });
            pasted.push({ file: renamed, relativePath: renamed.name });
          }
        }
      }
      if (pasted.length > 0) {
        handleAddFiles(pasted);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleAddFiles]);

  // Sample test batch generator (includes gradient + transparent PNG badge)
  const handleLoadSamples = async () => {
    const specs = [
      { name: 'landscape-aurora.png', c1: '#6366f1', c2: '#a855f7', label: 'Studio Landscape', alpha: false },
      { name: 'product-badge-alpha.png', c1: '#10b981', c2: '#0ea5e9', label: 'Transparent Asset', alpha: true },
      { name: 'architecture-grid.png', c1: '#f97316', c2: '#ec4899', label: 'Portfolio Specimen', alpha: false },
    ];

    const files = await Promise.all(
      specs.map(
        (spec) =>
          new Promise<{ file: File; relativePath: string }>((resolve) => {
            const canvas = document.createElement('canvas');
            canvas.width = 1280;
            canvas.height = 800;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              if (!spec.alpha) {
                const grad = ctx.createLinearGradient(0, 0, 1280, 800);
                grad.addColorStop(0, spec.c1);
                grad.addColorStop(1, spec.c2);
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, 1280, 800);
              } else {
                const grad = ctx.createRadialGradient(640, 400, 40, 640, 400, 340);
                grad.addColorStop(0, spec.c1);
                grad.addColorStop(1, spec.c2);
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(640, 400, 320, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = '#ffffff';
              ctx.font = 'bold 50px system-ui, -apple-system, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(spec.label, 640, 390);
              ctx.font = '24px system-ui, -apple-system, sans-serif';
              ctx.fillStyle = 'rgba(255,255,255,0.85)';
              ctx.fillText('100% Client-Side Image Archive Studio', 640, 440);
            }
            canvas.toBlob((blob) => {
              if (blob) {
                const f = new File([blob], spec.name, { type: 'image/png' });
                resolve({ file: f, relativePath: `samples/${spec.name}` });
              }
            }, 'image/png');
          })
      )
    );
    handleAddFiles(files);
  };

  // Dedup analysis
  const { exactGroups, similarGroups, duplicateIds, similarIds } = useMemo(
    () => findDuplicateAndSimilarGroups(items, enableSimilarHash),
    [items, enableSimilarHash]
  );

  const selectedItems = useMemo(
    () => items.filter((it) => it.selected && it.isValidImage),
    [items]
  );

  // Pre-build archive preview plan
  const previewPlan = useMemo(
    () => resolveArchivePlan(selectedItems, processingSettings, zipSettings, capabilities),
    [selectedItems, processingSettings, zipSettings, capabilities]
  );

  // Analytics calculations (clearly labeled as estimates until compiled!)
  const originalSelectedBytes = useMemo(
    () => selectedItems.reduce((acc, it) => acc + it.size, 0),
    [selectedItems]
  );

  const estimatedOptimizedBytes = useMemo(() => {
    if (selectedItems.length === 0) return 0;
    if (processingSettings.preserveOriginal) {
      return zipSettings.compression === 'STORE'
        ? originalSelectedBytes
        : Math.round(originalSelectedBytes * 0.96);
    }

    let ratio = 1.0;
    if (processingSettings.convertFormat === 'image/webp' || processingSettings.convertFormat === 'image/avif') {
      ratio = Math.max(0.22, (processingSettings.quality / 100) * 0.65);
    } else if (processingSettings.convertFormat === 'image/jpeg') {
      ratio = Math.max(0.28, (processingSettings.quality / 100) * 0.78);
    } else if (processingSettings.convertFormat === 'image/bmp') {
      ratio = 2.4;
    }

    if (processingSettings.resizeMode !== 'none' && processingSettings.resizeUnit === 'percent') {
      const scaleSq = Math.pow(processingSettings.resizePercent / 100, 2);
      ratio *= Math.max(0.15, Math.min(2.5, scaleSq));
    } else if (processingSettings.maxPresetDimension === 800 || processingSettings.maxPresetDimension === 1280) {
      ratio *= 0.55;
    }

    return Math.round(originalSelectedBytes * ratio);
  }, [selectedItems.length, originalSelectedBytes, processingSettings, zipSettings.compression]);

  const hasLossyEstimate =
    !processingSettings.preserveOriginal &&
    (processingSettings.convertFormat !== 'original' ||
      processingSettings.resizeMode !== 'none' ||
      processingSettings.maxPresetDimension > 0);

  // Run batch compilation (supports normal run and retry-failed)
  const runArchiveCompilation = async (targetSubset?: ImageQueueItem[]) => {
    const queue = targetSubset ?? selectedItems;
    if (queue.length === 0) {
      showToast('Select at least one valid image to compile.');
      return;
    }

    setErrorBanner(null);
    setBuildResult((prev) => {
      revokeBuildUrls(prev);
      return null;
    });
    setIsProcessing(true);
    setIsPaused(false);
    isPausedRef.current = false;
    setProgress({
      overallPercent: 2,
      completedCount: 0,
      totalCount: queue.length,
      statusMessage: 'Starting local Web Worker pipeline...',
      speedMBps: 0,
      etaSeconds: null,
    });

    const controller = new AbortController();
    abortControllerRef.current = controller;
    if (!workerPoolRef.current) {
      workerPoolRef.current = new ImageWorkerPool();
    }

    const controls = {
      isPaused: () => isPausedRef.current,
      waitWhilePaused: () =>
        new Promise<void>((resolve) => {
          pauseResolverRef.current = resolve;
        }),
      signal: controller.signal,
    };

    try {
      const result = await buildImageZipArchive({
        selectedItems: queue,
        processingSettings,
        zipSettings,
        capabilities,
        controls,
        workerPool: workerPoolRef.current,
        onProgress: (upd) => {
          setProgress(upd);
          if (upd.itemUpdate) {
            const u = upd.itemUpdate;
            setItems((prev) =>
              prev.map((it) => {
                if (it.id !== u.id) return it;
                if (u.afterPreviewUrl && it.afterPreviewUrl?.startsWith('blob:')) {
                  URL.revokeObjectURL(it.afterPreviewUrl);
                }
                return {
                  ...it,
                  status: u.status,
                  progress: u.progress,
                  processedSize: u.processedSize ?? it.processedSize,
                  processedWidth: u.processedWidth ?? it.processedWidth,
                  processedHeight: u.processedHeight ?? it.processedHeight,
                  processedMime: u.processedMime ?? it.processedMime,
                  targetSizeMet: u.targetSizeMet ?? it.targetSizeMet,
                  errorMessage: u.errorMessage,
                  afterPreviewUrl: u.afterPreviewUrl ?? it.afterPreviewUrl,
                };
              })
            );
          }
        },
      });

      setBuildResult(result);
      showToast(
        `Compiled ${result.archiveFilename} (${result.processedCount} packed${result.failedCount > 0 ? `, ${result.failedCount} failed` : ''}).`
      );
      setActiveTab('report');
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        showToast('Archive compilation cancelled.');
      } else {
        const msg = err instanceof Error ? err.message : 'ZIP compilation failed';
        setErrorBanner(msg);
      }
    } finally {
      setIsProcessing(false);
      setIsPaused(false);
      isPausedRef.current = false;
      abortControllerRef.current = null;
    }
  };

  const handlePauseResume = () => {
    if (!isProcessing) return;
    if (isPausedRef.current) {
      isPausedRef.current = false;
      setIsPaused(false);
      pauseResolverRef.current?.();
      pauseResolverRef.current = null;
      showToast('Resumed batch processing.');
    } else {
      isPausedRef.current = true;
      setIsPaused(true);
      showToast('Batch paused.');
    }
  };

  const handleCancel = () => {
    if (pauseResolverRef.current) {
      isPausedRef.current = false;
      pauseResolverRef.current();
      pauseResolverRef.current = null;
    }
    abortControllerRef.current?.abort();
  };

  const triggerDownload = (filename: string, urlOrText: string, mime?: string) => {
    if (mime) {
      const blob = new Blob([urlOrText], { type: mime });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(u), 1000);
      return;
    }
    const a = document.createElement('a');
    a.href = urlOrText;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleClearQueue = () => {
    for (const it of items) {
      if (it.previewUrl.startsWith('blob:')) URL.revokeObjectURL(it.previewUrl);
      if (it.afterPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(it.afterPreviewUrl);
    }
    setItems([]);
    setBuildResult((prev) => {
      revokeBuildUrls(prev);
      return null;
    });
    setProgress(null);
    setActiveTab('images');
    showToast('Queue cleared and object URLs released.');
  };

  const inspectedItem = useMemo(
    () => items.find((i) => i.id === inspectItemId) || null,
    [items, inspectItemId]
  );

  const failedItemsInQueue = items.filter((i) => i.status === 'error' && i.isValidImage);
  const animatedGifCount = selectedItems.filter((i) => i.isAnimatedGif).length;
  const transparentCount = selectedItems.filter((i) => i.hasTransparency).length;
  const exifHintCount = selectedItems.filter((i) => i.hasExifMetadata).length;
  const corruptedCount = items.filter((i) => !i.isValidImage).length;

  const workflowPresets: Array<{
    id: string;
    label: string;
    sub: string;
    badge: string;
    icon: typeof Zap;
    apply: () => void;
  }> = [
    {
      id: 'lossless-raw',
      label: 'Lossless Backup',
      sub: 'Original bytes • Preserve folders',
      badge: 'RAW',
      icon: Layers,
      apply: () => {
        setProcessingSettings({
          ...DEFAULT_IMAGE_PROCESSING_SETTINGS,
          preserveOriginal: true,
        });
        setZipSettings((prev) => ({
          ...prev,
          compression: 'STORE',
          folderStructure: 'preserve',
          enableEncryption: false,
        }));
        showToast('Applied Lossless Backup preset (zero re-encoding, folder tree kept).');
      },
    },
    {
      id: 'web-seo',
      label: 'Web & SEO Light',
      sub: 'WebP 80% • 1080p • No EXIF',
      badge: 'FAST',
      icon: Zap,
      apply: () => {
        setProcessingSettings({
          ...DEFAULT_IMAGE_PROCESSING_SETTINGS,
          preserveOriginal: false,
          convertFormat: 'image/webp',
          quality: 80,
          resizeMode: 'fit',
          maxPresetDimension: 1920,
          stripExifAndGps: true,
          preserveTransparency: true,
        });
        setZipSettings((prev) => ({
          ...prev,
          compression: 'DEFLATE',
          compressionLevel: 6,
        }));
        showToast('Applied Web & SEO Light preset (WebP 80%, 1920px max, EXIF stripped).');
      },
    },
    {
      id: 'email-share',
      label: 'Email / WhatsApp Pack',
      sub: 'JPEG 75% • 1280px • 250KB cap',
      badge: 'SHARE',
      icon: Sparkles,
      apply: () => {
        setProcessingSettings({
          ...DEFAULT_IMAGE_PROCESSING_SETTINGS,
          preserveOriginal: false,
          convertFormat: 'image/jpeg',
          quality: 75,
          resizeMode: 'fit',
          maxPresetDimension: 1280,
          maxFileSizeKB: 250,
          stripExifAndGps: true,
        });
        setZipSettings((prev) => ({
          ...prev,
          compression: 'DEFLATE',
          namingPattern: 'prefixed',
        }));
        showToast('Applied Email & Share Pack preset (JPEG <250KB, privacy cleaned).');
      },
    },
    {
      id: 'encrypted-vault',
      label: 'Encrypted Vault',
      sub: 'AES-256 lock • EXIF/GPS stripped',
      badge: 'AES',
      icon: Lock,
      apply: () => {
        setProcessingSettings({
          ...DEFAULT_IMAGE_PROCESSING_SETTINGS,
          preserveOriginal: false,
          stripExifAndGps: true,
        });
        setZipSettings((prev) => ({
          ...prev,
          enableEncryption: true,
          encryptionMethod: 'aes-256',
          compression: 'DEFLATE',
        }));
        setActiveTab('zip');
        showToast('AES-256 Vault enabled — enter your archive password below.');
      },
    },
  ];

  const hasImages = items.length > 0;

  const tabs: Array<{ id: StudioTabId; step: string; label: string; badge?: string; icon: typeof ImageIcon }> = [
    { id: 'images', step: '1', label: 'Images', badge: `${items.length}`, icon: ImageIcon },
    { id: 'optimize', step: '2', label: 'Image Optimization', badge: processingSettings.preserveOriginal ? 'ORIG' : `${processingSettings.quality}%`, icon: Sliders },
    { id: 'zip', step: '3', label: 'ZIP Configuration', badge: zipSettings.enableEncryption ? 'AES' : zipSettings.compression, icon: Archive },
    { id: 'folders', step: '4', label: 'Folder Structure', badge: zipSettings.folderStructure, icon: FolderTree },
    { id: 'preview', step: '5', label: 'Archive Preview', badge: `${previewPlan.length}`, icon: Eye },
    { id: 'report', step: '6', label: 'Processing Report', badge: buildResult ? 'READY' : undefined, icon: FileSpreadsheet },
  ];

  return (
    <div className="space-y-5 text-left">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-zinc-900 dark:bg-indigo-600 text-white text-xs font-bold shadow-xl flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Metrics & Privacy Header + Controls */}
      <StudioMetricsBar
        totalCount={items.length}
        selectedCount={selectedItems.length}
        corruptedCount={corruptedCount}
        duplicateCount={duplicateIds.size}
        originalSelectedBytes={originalSelectedBytes}
        estimatedOptimizedBytes={estimatedOptimizedBytes}
        hasLossyEstimate={hasLossyEstimate}
        isProcessing={isProcessing}
        isPaused={isPaused}
        progress={progress}
        buildResult={buildResult}
        failedCountInQueue={failedItemsInQueue.length}
        onCompile={() => runArchiveCompilation()}
        onPauseResume={handlePauseResume}
        onCancel={handleCancel}
        onRetryFailed={() => runArchiveCompilation(failedItemsInQueue)}
        onDownloadPrimary={() =>
          buildResult &&
          triggerDownload(
            buildResult.volumes[buildResult.volumes.length - 1].filename,
            buildResult.primaryUrl
          )
        }
      />

      {/* Quick 1-Click Studio Workflow Presets (shown after images are uploaded) */}
      {hasImages && (
        <div className="saas-card p-3.5 sm:p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-extrabold text-zinc-700 dark:text-zinc-200 uppercase tracking-wider text-[10px]">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>Quick Archive Workflow Presets</span>
            </div>
            <span className="text-[11px] text-zinc-400">1-click pipeline templates • all fields stay editable</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {workflowPresets.map((preset) => {
              const Icon = preset.icon;
              const isSel = activeWorkflowPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setActiveWorkflowPreset(preset.id);
                    preset.apply();
                  }}
                  className={`group relative p-3 rounded-2xl border text-left transition-all duration-150 hover:-translate-y-0.5 flex items-start gap-2.5 cursor-pointer ${
                    isSel
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                      : 'bg-white/70 dark:bg-zinc-950/40 border-zinc-200/80 dark:border-zinc-800 hover:border-indigo-400'
                  }`}
                >
                  <div className={`p-2 rounded-xl shrink-0 ${isSel ? 'bg-indigo-600 text-white' : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold text-zinc-900 dark:text-white truncate">
                        {preset.label}
                      </span>
                      {isSel ? (
                        <span className="w-4 h-4 rounded-full bg-indigo-600 text-white inline-flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      ) : (
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                          {preset.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {preset.sub}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {errorBanner && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-semibold flex items-center justify-between">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-rose-500 font-bold px-2 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Organized 6-Tab Studio Navigation (shown after images are uploaded) */}
      {hasImages && (
        <div className="p-1.5 rounded-2xl bg-zinc-100/90 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-wrap gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[140px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-300 shadow-xs ring-1 ring-indigo-500/20'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-white/60 dark:hover:bg-zinc-800/50'
                }`}
              >
                <span className={`w-4 h-4 rounded-full text-[9px] font-mono inline-flex items-center justify-center shrink-0 ${
                  isActive ? 'bg-indigo-600 text-white' : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500'
                }`}>
                  {tab.step}
                </span>
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full uppercase ${
                      isActive
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300'
                        : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Active Studio Tab Content */}
      {(!hasImages || activeTab === 'images') && (
        <ImageQueuePanel
          items={items}
          enableSimilarHash={enableSimilarHash}
          onToggleSimilarHash={setEnableSimilarHash}
          exactGroups={exactGroups}
          similarGroups={similarGroups}
          duplicateIds={duplicateIds}
          similarIds={similarIds}
          onAddFiles={handleAddFiles}
          onLoadSamples={handleLoadSamples}
          onToggleSelect={(id) =>
            setItems((prev) =>
              prev.map((it) => (it.id === id && it.isValidImage ? { ...it, selected: !it.selected } : it))
            )
          }
          onSelectAll={() =>
            setItems((prev) => prev.map((it) => (it.isValidImage ? { ...it, selected: true } : it)))
          }
          onDeselectAll={() => setItems((prev) => prev.map((it) => ({ ...it, selected: false })))}
          onInvertSelection={() =>
            setItems((prev) =>
              prev.map((it) => (it.isValidImage ? { ...it, selected: !it.selected } : it))
            )
          }
          onSelectDuplicateExtras={() => {
            const targetSet = new Set([...duplicateIds, ...(enableSimilarHash ? similarIds : [])]);
            setItems((prev) =>
              prev.map((it) => ({
                ...it,
                selected: targetSet.has(it.id),
              }))
            );
            showToast(`Selected ${targetSet.size} duplicate/similar extra(s) for review or removal.`);
          }}
          onRemoveSelected={() => {
            const keep: ImageQueueItem[] = [];
            for (const it of items) {
              if (it.selected) {
                if (it.previewUrl.startsWith('blob:')) URL.revokeObjectURL(it.previewUrl);
                if (it.afterPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(it.afterPreviewUrl);
              } else {
                keep.push(it);
              }
            }
            setItems(keep);
            setBuildResult((prev) => {
              revokeBuildUrls(prev);
              return null;
            });
            if (keep.length === 0) {
              setProgress(null);
              setActiveTab('images');
            }
          }}
          onRemoveItem={(id) => {
            const next = items.filter((it) => {
              if (it.id === id) {
                if (it.previewUrl.startsWith('blob:')) URL.revokeObjectURL(it.previewUrl);
                if (it.afterPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(it.afterPreviewUrl);
                return false;
              }
              return true;
            });
            setItems(next);
            if (next.length === 0) {
              setBuildResult((prev) => {
                revokeBuildUrls(prev);
                return null;
              });
              setProgress(null);
              setActiveTab('images');
            }
          }}
          onClearAllConfirmed={handleClearQueue}
          onReorderByIndex={(fromIndex, toIndex) => {
            if (fromIndex === toIndex || toIndex < 0 || toIndex >= items.length) return;
            setItems((prev) => {
              const copy = [...prev];
              const [moved] = copy.splice(fromIndex, 1);
              copy.splice(toIndex, 0, moved);
              return copy;
            });
          }}
          onSort={(mode) => {
            setItems((prev) => {
              const copy = [...prev];
              if (mode === 'name') {
                copy.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
              } else if (mode === 'size') {
                copy.sort((a, b) => b.size - a.size);
              } else {
                copy.sort((a, b) => b.width * b.height - a.width * a.height);
              }
              return copy;
            });
          }}
          onInspectItem={(it) => setInspectItemId(it.id)}
        />
      )}

      {hasImages && activeTab === 'optimize' && (
        <OptimizationSettingsPanel
          settings={processingSettings}
          capabilities={capabilities}
          animatedGifCount={animatedGifCount}
          transparentCount={transparentCount}
          exifHintCount={exifHintCount}
          onChange={(patch) => setProcessingSettings((prev) => ({ ...prev, ...patch }))}
        />
      )}

      {hasImages && activeTab === 'zip' && (
        <ZipAndFolderPanel
          mode="zip"
          settings={zipSettings}
          onChange={(patch) => setZipSettings((prev) => ({ ...prev, ...patch }))}
        />
      )}

      {hasImages && activeTab === 'folders' && (
        <ZipAndFolderPanel
          mode="folders"
          settings={zipSettings}
          onChange={(patch) => setZipSettings((prev) => ({ ...prev, ...patch }))}
        />
      )}

      {hasImages && activeTab === 'preview' && (
        <ArchivePreviewAndReportPanel
          mode="preview"
          previewPlan={previewPlan}
          zipSettings={zipSettings}
          buildResult={buildResult}
          onDownloadPrimary={() =>
            buildResult && triggerDownload(buildResult.archiveFilename, buildResult.primaryUrl)
          }
          onDownloadVolume={(fn, url) => triggerDownload(fn, url)}
          onDownloadManifest={() =>
            buildResult &&
            triggerDownload('manifest.json', buildResult.manifestJson, 'application/json')
          }
          onDownloadCsv={() =>
            buildResult && triggerDownload('report.csv', buildResult.reportCsv, 'text/csv')
          }
          onRetryFailed={() => runArchiveCompilation(failedItemsInQueue)}
          onCreateAnother={() => {
            setBuildResult((prev) => {
              revokeBuildUrls(prev);
              return null;
            });
            setActiveTab('images');
          }}
          onClearQueue={handleClearQueue}
        />
      )}

      {hasImages && activeTab === 'report' && (
        <ArchivePreviewAndReportPanel
          mode="report"
          previewPlan={previewPlan}
          zipSettings={zipSettings}
          buildResult={buildResult}
          onDownloadPrimary={() =>
            buildResult && triggerDownload(buildResult.archiveFilename, buildResult.primaryUrl)
          }
          onDownloadVolume={(fn, url) => triggerDownload(fn, url)}
          onDownloadManifest={() =>
            buildResult &&
            triggerDownload('manifest.json', buildResult.manifestJson, 'application/json')
          }
          onDownloadCsv={() =>
            buildResult && triggerDownload('report.csv', buildResult.reportCsv, 'text/csv')
          }
          onRetryFailed={() => runArchiveCompilation(failedItemsInQueue)}
          onCreateAnother={() => {
            setBuildResult((prev) => {
              revokeBuildUrls(prev);
              return null;
            });
            setActiveTab('images');
          }}
          onClearQueue={handleClearQueue}
        />
      )}

      {/* Preserved Value Proposition Cards & Guide (AEO / GEO) */}
      <div className="mt-10 pt-8 border-t border-zinc-200 dark:border-zinc-800 space-y-8 text-left">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="saas-card p-5 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <FileArchive className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
              AES Encryption, ZIP64 &amp; Split Volumes
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Powered by @zip.js/zip.js Web Workers for DEFLATE/STORE compression, ZIP64 large archives, optional AES-256 / ZipCrypto passwords, and multi-part volume splitting.
            </p>
          </div>

          <div className="saas-card p-5 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
              Batch Optimization &amp; Before/After Inspector
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Convert between WebP, JPEG, PNG, AVIF, and 24-bit BMP locally. Enforce Fit/Fill/Crop/Stretch dimensions, target KB caps, EXIF/GPS removal, and custom background fills.
            </p>
          </div>

          <div className="saas-card p-5 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
              SHA-256 Dedup, Folder Tree &amp; Audit Reports
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Detect exact byte duplicates via Web Crypto SHA-256 and visual lookalikes via perceptual dHash, preserve uploaded directories, and export <code className="font-mono">manifest.json</code> and <code className="font-mono">report.csv</code>.
            </p>
          </div>
        </div>

        <div className="saas-card p-6 space-y-4">
          <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Info className="w-4 h-4 text-indigo-500" />
            <span>How the Client-Side Image Archive Studio Works</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800 space-y-1.5">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold text-[11px] flex items-center justify-center">1</span>
              <h4 className="font-bold text-zinc-900 dark:text-white pt-1">Intake &amp; Deduplicate</h4>
              <p className="text-zinc-500 dark:text-zinc-400">
                Drop files, drop whole folders, upload via directory picker, or paste with <kbd className="font-mono text-[10px]">Ctrl+V</kbd>. Corrupted files &amp; SHA-256 duplicates are automatically flagged.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800 space-y-1.5">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold text-[11px] flex items-center justify-center">2</span>
              <h4 className="font-bold text-zinc-900 dark:text-white pt-1">Optimize &amp; Inspect</h4>
              <p className="text-zinc-500 dark:text-zinc-400">
                Tune global format, resize mode, KB budget, or click any thumbnail for interactive Before/After split inspection and per-image overrides.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800 space-y-1.5">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold text-[11px] flex items-center justify-center">3</span>
              <h4 className="font-bold text-zinc-900 dark:text-white pt-1">Configure ZIP &amp; Paths</h4>
              <p className="text-zinc-500 dark:text-zinc-400">
                Select DEFLATE/STORE, ZIP64, AES-256 encryption, split volumes, naming templates, and collision rules, then inspect the live Folder Tree preview.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800 space-y-1.5">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold text-[11px] flex items-center justify-center">4</span>
              <h4 className="font-bold text-zinc-900 dark:text-white pt-1">Compile &amp; Download</h4>
              <p className="text-zinc-500 dark:text-zinc-400">
                Pause, resume, or retry failed items anytime. Save your <code className="font-mono text-indigo-600">.zip</code> (or split parts), <code className="font-mono">report.csv</code>, and <code className="font-mono">manifest.json</code>.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Before / After Comparison & Override Modal */}
      {inspectedItem && (
        <BeforeAfterModal
          item={inspectedItem}
          globalSettings={processingSettings}
          useWebWorkers={zipSettings.useWebWorkers}
          onUpdateOverride={(itemId, ov: PerImageOverride | undefined) => {
            setItems((prev) =>
              prev.map((it) => (it.id === itemId ? { ...it, override: ov } : it))
            );
          }}
          onClose={() => setInspectItemId(null)}
        />
      )}
    </div>
  );
}
