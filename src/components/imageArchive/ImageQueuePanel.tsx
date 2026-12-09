import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  CopyCheck,
  Eye,
  FolderUp,
  GripVertical,
  Image as ImageIcon,
  LayoutGrid,
  List,
  MoveDown,
  MoveUp,
  Search,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  formatBytes,
  type DuplicateGroup,
  type ImageQueueItem,
} from '../../utils/imageArchive';
import { extractFilesFromDataTransfer } from '../../utils/imageArchive/namingAndFolders';

interface ImageQueuePanelProps {
  items: ImageQueueItem[];
  enableSimilarHash: boolean;
  onToggleSimilarHash: (val: boolean) => void;
  exactGroups: DuplicateGroup[];
  similarGroups: DuplicateGroup[];
  duplicateIds: Set<string>;
  similarIds: Set<string>;
  onAddFiles: (incoming: Array<{ file: File; relativePath: string }>) => void;
  onLoadSamples: () => void;
  onToggleSelect: (id: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onInvertSelection: () => void;
  onSelectDuplicateExtras: () => void;
  onRemoveSelected: () => void;
  onRemoveItem: (id: string) => void;
  onClearAllConfirmed: () => void;
  onReorderByIndex: (fromIndex: number, toIndex: number) => void;
  onSort: (mode: 'name' | 'size' | 'dimensions') => void;
  onInspectItem: (item: ImageQueueItem) => void;
}

export default function ImageQueuePanel({
  items,
  enableSimilarHash,
  onToggleSimilarHash,
  exactGroups,
  similarGroups,
  duplicateIds,
  similarIds,
  onAddFiles,
  onLoadSamples,
  onToggleSelect,
  onSelectAll,
  onDeselectAll,
  onInvertSelection,
  onSelectDuplicateExtras,
  onRemoveSelected,
  onRemoveItem,
  onClearAllConfirmed,
  onReorderByIndex,
  onSort,
  onInspectItem,
}: ImageQueuePanelProps) {
  const [viewMode, setViewMode] = useState<'list' | 'gallery'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState('all');
  const [dimensionFilter, setDimensionFilter] = useState('all');
  const [sizeFilter, setSizeFilter] = useState('all');
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleDropZone = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (!e.dataTransfer) return;
    const collected = await extractFilesFromDataTransfer(e.dataTransfer);
    if (collected.length > 0) {
      onAddFiles(collected);
    }
  };

  const filteredItems = items.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (q && !item.name.toLowerCase().includes(q) && !item.relativePath.toLowerCase().includes(q)) {
      return false;
    }
    if (formatFilter === 'corrupted') {
      if (item.isValidImage) return false;
    } else if (formatFilter !== 'all') {
      const normalized = item.type.toLowerCase();
      if (!normalized.includes(formatFilter)) return false;
    }
    if (dimensionFilter === '4k' && Math.max(item.width, item.height) < 3000) return false;
    if (
      dimensionFilter === 'hd' &&
      (Math.max(item.width, item.height) < 1200 || Math.max(item.width, item.height) >= 3000)
    ) {
      return false;
    }
    if (dimensionFilter === 'small' && Math.max(item.width, item.height) >= 1200) return false;

    if (sizeFilter === 'tiny' && item.size >= 100 * 1024) return false;
    if (sizeFilter === 'medium' && (item.size < 100 * 1024 || item.size > 1024 * 1024)) return false;
    if (sizeFilter === 'large' && item.size <= 1024 * 1024) return false;

    return true;
  });

  const selectedCount = items.filter((it) => it.selected).length;

  return (
    <div className="space-y-4">
      {/* Unified Dropzone Supporting Files + Folder Trees + Clipboard */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={handleDropZone}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`relative rounded-3xl border-2 border-dashed p-6 sm:p-8 text-center transition-all cursor-pointer overflow-hidden ${
          isDraggingOver
            ? 'border-indigo-500 bg-indigo-500/10 scale-[0.995] shadow-inner'
            : 'border-indigo-200/80 dark:border-zinc-800 bg-gradient-to-b from-indigo-50/40 via-white/90 to-violet-50/30 dark:from-indigo-950/20 dark:via-zinc-900/60 dark:to-zinc-900/40 hover:border-indigo-400 hover:shadow-md'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.heic,.heif,.svg,.bmp,.ico,.tif,.tiff,.webp,.gif,.png,.jpg,.jpeg,.avif"
          onChange={(e) => {
            if (e.target.files) {
              onAddFiles(
                Array.from(e.target.files).map((file) => ({ file, relativePath: file.name }))
              );
            }
            e.target.value = '';
          }}
          className="hidden"
        />
        <input
          ref={folderInputRef}
          type="file"
          // @ts-expect-error webkitdirectory is standard in Chromium/Firefox/Safari
          webkitdirectory=""
          directory=""
          multiple
          onChange={(e) => {
            if (e.target.files) {
              onAddFiles(
                Array.from(e.target.files).map((file) => ({
                  file,
                  relativePath:
                    (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
                    file.name,
                }))
              );
            }
            e.target.value = '';
          }}
          className="hidden"
        />

        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Upload className="w-6 h-6" />
          </div>
            <div className="space-y-1.5">
            <h3 className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-white tracking-tight">
              Drop images or entire folders here, or click to select
            </h3>
            <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5">
              {['JPG', 'PNG', 'WebP', 'AVIF', 'GIF', 'BMP', 'TIFF', 'SVG', 'HEIC'].map((ext) => (
                <span
                  key={ext}
                  className="px-1.5 py-0.5 rounded-md bg-zinc-100/90 dark:bg-zinc-800/80 text-[10px] font-mono font-bold text-zinc-600 dark:text-zinc-300 border border-zinc-200/70 dark:border-zinc-700/60"
                >
                  {ext}
                </span>
              ))}
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 ml-1">
                • Paste <kbd className="font-mono px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold">Ctrl+V</kbd>
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="saas-button-secondary py-1.5 px-3.5 text-xs cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Select Files</span>
            </button>
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="saas-button-secondary py-1.5 px-3.5 text-xs cursor-pointer"
            >
              <FolderUp className="w-3.5 h-3.5" />
              <span>Upload Folder</span>
            </button>
            <button
              type="button"
              onClick={onLoadSamples}
              className="saas-button-secondary py-1.5 px-3.5 text-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>Try Sample Batch</span>
            </button>
          </div>
        </div>
      </div>

      {/* Empty Queue State */}
      {items.length === 0 ? (
        <div className="saas-card p-8 text-center space-y-2">
          <ImageIcon className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mx-auto" />
          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
            Your Studio Image Queue is Empty
          </h4>
          <p className="text-xs text-zinc-500 max-w-md mx-auto">
            Add single photos, drag whole project folders above, or click <strong>Try Sample Batch</strong> to test SHA-256 deduplication, resizing, before/after inspection, and encrypted ZIP compilation.
          </p>
        </div>
      ) : (
        <div className="saas-card p-4 sm:p-5 space-y-4">
          {/* Toolbar Row 1: Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 text-xs">
            <div className="lg:col-span-4 relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search filenames or paths..."
                className="saas-input py-1.5 pl-8 pr-3 text-xs"
              />
            </div>

            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              className="lg:col-span-2 saas-select py-1.5 px-2.5 text-xs"
              aria-label="Filter by format"
            >
              <option value="all">All Formats</option>
              <option value="jpeg">JPEG / JPG</option>
              <option value="png">PNG</option>
              <option value="webp">WebP</option>
              <option value="avif">AVIF</option>
              <option value="gif">GIF</option>
              <option value="bmp">BMP</option>
              <option value="tiff">TIFF</option>
              <option value="svg">SVG</option>
              <option value="corrupted">Corrupted / Error</option>
            </select>

            <select
              value={dimensionFilter}
              onChange={(e) => setDimensionFilter(e.target.value)}
              className="lg:col-span-2 saas-select py-1.5 px-2.5 text-xs"
              aria-label="Filter by dimensions"
            >
              <option value="all">Any Dimensions</option>
              <option value="4k">Large (3000px+)</option>
              <option value="hd">HD (1200–2999px)</option>
              <option value="small">Web / Small (&lt;1200px)</option>
            </select>

            <select
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              className="lg:col-span-2 saas-select py-1.5 px-2.5 text-xs"
              aria-label="Filter by file size"
            >
              <option value="all">Any File Size</option>
              <option value="tiny">&lt; 100 KB</option>
              <option value="medium">100 KB – 1 MB</option>
              <option value="large">&gt; 1 MB</option>
            </select>

            <div className="lg:col-span-2 flex items-center justify-end gap-1.5">
              <div className="flex rounded-lg bg-zinc-100 dark:bg-zinc-800 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-md cursor-pointer ${
                    viewMode === 'list' ? 'bg-white dark:bg-zinc-900 text-indigo-600 shadow-2xs' : 'text-zinc-500'
                  }`}
                  title="List view"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('gallery')}
                  className={`p-1.5 rounded-md cursor-pointer ${
                    viewMode === 'gallery' ? 'bg-white dark:bg-zinc-900 text-indigo-600 shadow-2xs' : 'text-zinc-500'
                  }`}
                  title="Thumbnail gallery view"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
              <select
                onChange={(e) => {
                  const v = e.target.value as 'name' | 'size' | 'dimensions';
                  if (v) onSort(v);
                }}
                defaultValue=""
                className="saas-select py-1 px-2 text-xs w-24"
                aria-label="Sort queue"
              >
                <option value="" disabled>Sort...</option>
                <option value="name">By Name</option>
                <option value="size">By Size</option>
                <option value="dimensions">By Pixels</option>
              </select>
            </div>
          </div>

          {/* Toolbar Row 2: Bulk Selection, Deduplication & Clear Confirmation */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onSelectAll}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 font-bold text-zinc-700 dark:text-zinc-200 cursor-pointer"
              >
                Select All ({items.filter((i) => i.isValidImage).length})
              </button>
              <button
                type="button"
                onClick={onDeselectAll}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 font-bold text-zinc-700 dark:text-zinc-200 cursor-pointer"
              >
                Deselect All
              </button>
              <button
                type="button"
                onClick={onInvertSelection}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 font-bold text-zinc-700 dark:text-zinc-200 cursor-pointer"
              >
                Invert
              </button>
              {selectedCount > 0 && (
                <button
                  type="button"
                  onClick={onRemoveSelected}
                  className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-100 cursor-pointer"
                >
                  Remove Selected ({selectedCount})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 font-semibold text-zinc-600 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableSimilarHash}
                  onChange={(e) => onToggleSimilarHash(e.target.checked)}
                  className="rounded accent-indigo-600"
                />
                <span>Detect Similar Images (dHash)</span>
              </label>

              {(exactGroups.length > 0 || similarGroups.length > 0) && (
                <button
                  type="button"
                  onClick={onSelectDuplicateExtras}
                  className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-bold inline-flex items-center gap-1 hover:bg-amber-100 cursor-pointer"
                >
                  <CopyCheck className="w-3.5 h-3.5" />
                  <span>
                    Select Duplicates ({duplicateIds.size} exact{enableSimilarHash ? ` / ${similarIds.size} similar` : ''})
                  </span>
                </button>
              )}

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="px-2.5 py-1 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-bold cursor-pointer"
                >
                  Clear Queue
                </button>
              ) : (
                <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-lg border border-rose-200 dark:border-rose-800">
                  <span className="font-bold text-rose-700 dark:text-rose-300">Clear all {items.length}?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmClear(false);
                      onClearAllConfirmed();
                    }}
                    className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-bold cursor-pointer"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 font-bold cursor-pointer"
                  >
                    No
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Items Render: Gallery vs List */}
          {filteredItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              No queued items matched your current search/filter criteria.
            </div>
          ) : viewMode === 'gallery' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[540px] overflow-y-auto pr-1">
              {filteredItems.map((item) => {
                const origIdx = items.findIndex((i) => i.id === item.id);
                const isDup = duplicateIds.has(item.id);
                const isSim = similarIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDraggedId(item.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedId && draggedId !== item.id) {
                        const from = items.findIndex((i) => i.id === draggedId);
                        if (from !== -1 && origIdx !== -1) {
                          onReorderByIndex(from, origIdx);
                        }
                      }
                      setDraggedId(null);
                    }}
                    className={`group rounded-2xl border p-2.5 flex flex-col gap-2 transition-all duration-150 hover:-translate-y-0.5 ${
                      !item.isValidImage
                        ? 'border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20'
                        : item.selected
                          ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 ring-2 ring-indigo-500/20 shadow-xs'
                          : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/40 hover:border-indigo-300'
                    }`}
                  >
                    <div className="relative h-32 w-full rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                      {item.previewUrl ? (
                        <img src={item.previewUrl} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <AlertTriangle className="w-6 h-6 text-rose-500" />
                      )}

                      {/* Top floating controls */}
                      <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1 z-10">
                        <button
                          type="button"
                          onClick={() => onToggleSelect(item.id)}
                          disabled={!item.isValidImage}
                          className="p-1 rounded-lg bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200/70 dark:border-zinc-700 text-indigo-600 dark:text-indigo-400 disabled:opacity-30 cursor-pointer shadow-xs"
                          aria-label={`Select ${item.name}`}
                        >
                          {item.selected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5 text-zinc-400" />}
                        </button>

                        <div className="flex items-center gap-1">
                          <span className="px-1.5 py-0.5 rounded-md bg-black/55 backdrop-blur-xs text-[9px] font-mono text-white inline-flex items-center gap-0.5 cursor-grab">
                            <GripVertical className="w-2.5 h-2.5" /> #{origIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            className="p-1 rounded-lg bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md text-zinc-500 hover:text-rose-500 cursor-pointer shadow-xs"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Bottom overlay resolution pill & hover inspect CTA */}
                      {item.width > 0 && (
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-[9px] font-mono font-bold text-white">
                          {item.width}×{item.height}
                        </span>
                      )}
                      {item.isValidImage && (
                        <button
                          type="button"
                          onClick={() => onInspectItem(item)}
                          className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[11px] font-bold gap-1 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" /> Inspect / Compare
                        </button>
                      )}
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-bold text-zinc-900 dark:text-white truncate" title={item.relativePath}>
                        {item.name}
                      </div>
                      <div className="text-[10px] text-zinc-500 font-mono flex items-center justify-between">
                        <span>{formatBytes(item.size)}</span>
                        {item.processedSize !== undefined && item.status === 'done' ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                            &rarr; {formatBytes(item.processedSize)}
                          </span>
                        ) : (
                          <span className="uppercase">{item.extension}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1 text-[9px] font-bold">
                        {!item.isValidImage && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white">CORRUPTED</span>
                        )}
                        {isDup && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white">EXACT DUP</span>
                        )}
                        {!isDup && isSim && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-500 text-white">SIMILAR</span>
                        )}
                        {item.isAnimatedGif && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300">ANIM GIF</span>
                        )}
                        {item.hasTransparency && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">ALPHA</span>
                        )}
                        {item.override?.enabled && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-500 text-white">CUSTOM</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 max-h-[540px] overflow-y-auto pr-1">
              {filteredItems.map((item) => {
                const origIdx = items.findIndex((i) => i.id === item.id);
                const isDup = duplicateIds.has(item.id);
                const isSim = similarIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDraggedId(item.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedId && draggedId !== item.id) {
                        const from = items.findIndex((i) => i.id === draggedId);
                        if (from !== -1 && origIdx !== -1) {
                          onReorderByIndex(from, origIdx);
                        }
                      }
                      setDraggedId(null);
                    }}
                    className={`py-2.5 px-2 rounded-xl flex items-center justify-between gap-3 text-xs transition ${
                      !item.isValidImage
                        ? 'bg-rose-50/40 dark:bg-rose-950/15'
                        : item.selected
                          ? 'hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20'
                          : 'opacity-65 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-zinc-400 cursor-grab shrink-0" title="Drag to reorder">
                        <GripVertical className="w-3.5 h-3.5" />
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleSelect(item.id)}
                        disabled={!item.isValidImage}
                        className="text-indigo-600 dark:text-indigo-400 disabled:opacity-30 cursor-pointer shrink-0"
                        aria-label={`Toggle select ${item.name}`}
                      >
                        {item.selected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-zinc-400" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => item.isValidImage && onInspectItem(item)}
                        className="w-11 h-11 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-zinc-100 dark:bg-zinc-800 shrink-0 flex items-center justify-center relative group cursor-pointer"
                      >
                        {item.previewUrl ? (
                          <img src={item.previewUrl} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-rose-500" />
                        )}
                        {item.isValidImage && (
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                            <Eye className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </button>

                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-zinc-900 dark:text-zinc-100 truncate max-w-[200px] sm:max-w-sm" title={item.relativePath}>
                            {item.relativePath}
                          </span>
                          {!item.isValidImage && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-500 text-white">
                              {item.validationError || 'INVALID'}
                            </span>
                          )}
                          {isDup && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500 text-white">
                              EXACT DUP
                            </span>
                          )}
                          {!isDup && isSim && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-purple-500 text-white">
                              SIMILAR
                            </span>
                          )}
                          {item.isAnimatedGif && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300">
                              ANIMATED GIF
                            </span>
                          )}
                          {item.hasTransparency && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                              ALPHA
                            </span>
                          )}
                          {item.override?.enabled && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-600 text-white">
                              OVERRIDE
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-400 font-mono flex flex-wrap items-center gap-2">
                          <span>{formatBytes(item.size)}</span>
                          {item.width > 0 && <span>• {item.width}×{item.height}px</span>}
                          <span>• {item.type}</span>
                          {item.processedSize !== undefined && item.status === 'done' && (
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                              &rarr; {formatBytes(item.processedSize)}
                            </span>
                          )}
                          {item.status === 'error' && item.errorMessage && (
                            <span className="text-rose-500 font-semibold">Error: {item.errorMessage}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {item.isValidImage && (
                        <button
                          type="button"
                          onClick={() => onInspectItem(item)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
                          title="Compare before/after & per-image override"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={origIdx <= 0}
                        onClick={() => onReorderByIndex(origIdx, origIdx - 1)}
                        className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 disabled:opacity-25 cursor-pointer"
                        title="Move up"
                      >
                        <MoveUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={origIdx >= items.length - 1}
                        onClick={() => onReorderByIndex(origIdx, origIdx + 1)}
                        className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 disabled:opacity-25 cursor-pointer"
                        title="Move down"
                      >
                        <MoveDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
