import { AlertTriangle, HelpCircle, Palette, Shield, Sliders } from 'lucide-react';
import type {
  FormatCapabilities,
  ImageProcessingSettings,
  ResizeMode,
} from '../../utils/imageArchive';

interface OptimizationSettingsPanelProps {
  settings: ImageProcessingSettings;
  capabilities: FormatCapabilities;
  animatedGifCount: number;
  transparentCount: number;
  exifHintCount: number;
  onChange: (patch: Partial<ImageProcessingSettings>) => void;
}

export default function OptimizationSettingsPanel({
  settings,
  capabilities,
  animatedGifCount,
  transparentCount,
  exifHintCount,
  onChange,
}: OptimizationSettingsPanelProps) {
  const isLossyFormat =
    settings.convertFormat === 'image/jpeg' ||
    settings.convertFormat === 'image/webp' ||
    settings.convertFormat === 'image/avif' ||
    settings.convertFormat === 'original';

  const opaqueOutput =
    settings.convertFormat === 'image/jpeg' ||
    settings.convertFormat === 'image/bmp' ||
    !settings.preserveTransparency;

  return (
    <div className="saas-card p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-zinc-950 dark:text-white">
              Global Image Optimization &amp; Conversion Settings
            </h3>
            <p className="text-[11px] text-zinc-500">
              Applied to all selected images unless overridden per image in the queue
            </p>
          </div>
        </div>

        {/* Preserve Originals Switch */}
        <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-bold cursor-pointer">
          <input
            type="checkbox"
            checked={settings.preserveOriginal}
            onChange={(e) => onChange({ preserveOriginal: e.target.checked })}
            className="rounded accent-indigo-600"
          />
          <span>Preserve Original Files (Zero Re-encoding)</span>
        </label>
      </div>

      {/* Preserve-Originals or Format Compatibility Advisories */}
      {settings.preserveOriginal ? (
        <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/50 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
          <Shield className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>
            <strong>Lossless Original Packaging Active:</strong> All bytes, EXIF metadata, color profiles, transparency, and GIF animations are packed untouched. Disable &ldquo;Preserve Original Files&rdquo; to convert formats, resize, compress, or strip EXIF/GPS metadata.
          </span>
        </div>
      ) : (
        <div className="space-y-2">
          {animatedGifCount > 0 && (
            <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>{animatedGifCount} Animated GIF(s) detected:</strong> Browser canvas re-encoding extracts only the first frame. Enable &ldquo;Preserve Original&rdquo; globally or per-image to keep animations intact.
              </span>
            </div>
          )}
          {transparentCount > 0 && opaqueOutput && (
            <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>{transparentCount} Transparent image(s) detected:</strong> Target settings do not support alpha transparency; transparent areas will be filled with{' '}
                <code className="font-mono font-bold">{settings.backgroundColor}</code>.
              </span>
            </div>
          )}
        </div>
      )}

      <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 ${settings.preserveOriginal ? 'opacity-50 pointer-events-none select-none' : ''}`}>
        {/* Column 1: Format, Quality & Target File Size */}
        <div className="space-y-4 p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            1. Format &amp; Compression
          </h4>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Output Format</label>
              <span className="text-[10px] font-mono text-zinc-400">
                AVIF: {capabilities.avifEncode ? 'Native' : 'Fallback->WebP'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              {(
                [
                  ['original', 'Source', 'Untouched'],
                  ['image/webp', 'WebP', 'Small+Alpha'],
                  ['image/jpeg', 'JPEG', 'Universal'],
                  ['image/png', 'PNG', 'Lossless'],
                  ['image/avif', 'AVIF', capabilities.avifEncode ? 'Ultra' : 'Fallback'],
                  ['image/bmp', 'BMP', '24-bit Raw'],
                ] as const
              ).map(([fmt, title, tag]) => {
                const active = settings.convertFormat === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => onChange({ convertFormat: fmt })}
                    className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-indigo-400'
                    }`}
                  >
                    <div className="font-extrabold leading-none">{title}</div>
                    <div className={`text-[9px] mt-1 ${active ? 'text-indigo-100' : 'text-zinc-400'}`}>{tag}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-zinc-600 dark:text-zinc-400">
                Quality (1–100%)
              </span>
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                {settings.lossless ? '100% (Lossless)' : `${settings.quality}%`}
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="100"
              disabled={settings.lossless || !isLossyFormat}
              value={settings.quality}
              onChange={(e) => onChange({ quality: Number(e.target.value) })}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.lossless}
                  onChange={(e) => onChange({ lossless: e.target.checked })}
                  className="rounded accent-indigo-600"
                />
                <span>Lossless Quality (100%)</span>
              </label>
              <span className="text-[10px] text-zinc-400" title="Lossy compression shrinks JPEG/WebP/AVIF; PNG/BMP are naturally lossless.">
                <HelpCircle className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Max File Size Target (KB)
              </label>
              <span className="text-[10px] text-zinc-400">0 = off</span>
            </div>
            <input
              type="number"
              min="0"
              step="10"
              value={settings.maxFileSizeKB}
              onChange={(e) => onChange({ maxFileSizeKB: Math.max(0, parseInt(e.target.value, 10) || 0) })}
              placeholder="e.g. 150 (0 to disable)"
              className="saas-input py-1.5 px-3 text-xs font-mono"
            />
            <p className="text-[10px] text-zinc-400 mt-1">
              Runs iterative quality search (and mild downscale if needed) to stay under your KB budget.
            </p>
          </div>
        </div>

        {/* Column 2: Resize Dimensions & Fit Mode */}
        <div className="space-y-4 p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            2. Resize &amp; Aspect Geometry
          </h4>

          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
              Resize Mode
            </label>
            <div className="grid grid-cols-5 gap-1 text-[10px]">
              {(
                [
                  ['none', 'None'],
                  ['fit', 'Fit'],
                  ['fill', 'Fill'],
                  ['crop', 'Crop'],
                  ['stretch', 'Stretch'],
                ] as const
              ).map(([rm, lbl]) => (
                <button
                  key={rm}
                  type="button"
                  onClick={() => onChange({ resizeMode: rm as ResizeMode })}
                  className={`py-1.5 px-1 rounded-lg border font-bold text-center transition cursor-pointer ${
                    settings.resizeMode === rm
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-indigo-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => onChange({ resizeUnit: 'px', maxPresetDimension: 0 })}
              className={`flex-1 py-1.5 rounded-lg border font-bold text-[11px] cursor-pointer ${
                settings.resizeUnit === 'px'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              Custom Width / Height (px)
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  resizeUnit: 'percent',
                  targetWidth: 0,
                  targetHeight: 0,
                  maxPresetDimension: 0,
                  resizeMode: settings.resizeMode === 'none' ? 'fit' : settings.resizeMode,
                })
              }
              className={`flex-1 py-1.5 rounded-lg border font-bold text-[11px] cursor-pointer ${
                settings.resizeUnit === 'percent'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              Percentage Scale (%)
            </button>
          </div>

          {settings.resizeUnit === 'percent' ? (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-600 dark:text-zinc-400">Scale Factor</span>
                <span className="font-mono font-bold text-indigo-600">{settings.resizePercent}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="200"
                step="5"
                value={settings.resizePercent}
                onChange={(e) => onChange({ resizePercent: Number(e.target.value) })}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Width (px, 0=auto)</label>
                <input
                  type="number"
                  min="0"
                  value={settings.targetWidth}
                  onChange={(e) =>
                    onChange({
                      targetWidth: Math.max(0, parseInt(e.target.value, 10) || 0),
                      maxPresetDimension: 0,
                      resizeMode: settings.resizeMode === 'none' ? 'fit' : settings.resizeMode,
                    })
                  }
                  className="saas-input py-1.5 px-2.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1">Height (px, 0=auto)</label>
                <input
                  type="number"
                  min="0"
                  value={settings.targetHeight}
                  onChange={(e) =>
                    onChange({
                      targetHeight: Math.max(0, parseInt(e.target.value, 10) || 0),
                      maxPresetDimension: 0,
                      resizeMode: settings.resizeMode === 'none' ? 'fit' : settings.resizeMode,
                    })
                  }
                  className="saas-input py-1.5 px-2.5 text-xs font-mono"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Quick Max Resolution Bound</label>
            <select
              value={settings.maxPresetDimension}
              onChange={(e) => onChange({ maxPresetDimension: Number(e.target.value) })}
              className="saas-select py-1.5 px-2.5 text-xs"
            >
              <option value={0}>Custom / Unbounded</option>
              <option value={3840}>4K UHD (max 3840px)</option>
              <option value={1920}>Full HD (max 1920px)</option>
              <option value={1280}>HD Ready (max 1280px)</option>
              <option value={800}>Web Thumb (max 800px)</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.maintainAspectRatio}
              onChange={(e) => onChange({ maintainAspectRatio: e.target.checked })}
              className="rounded accent-indigo-600"
            />
            <span>Maintain aspect ratio when single dimension is set</span>
          </label>
        </div>

        {/* Column 3: Transparency & Metadata Privacy */}
        <div className="space-y-4 p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            3. Transparency &amp; Metadata
          </h4>

          <div className="space-y-2.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.preserveTransparency}
                onChange={(e) => onChange({ preserveTransparency: e.target.checked })}
                className="rounded accent-indigo-600"
              />
              <span>Preserve Transparency (PNG / WebP / AVIF)</span>
            </label>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                <Palette className="w-3.5 h-3.5 text-indigo-500" />
                <span>Flatten Background Color (JPEG/BMP or off)</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={settings.backgroundColor}
                  onChange={(e) => onChange({ backgroundColor: e.target.value })}
                  className="w-9 h-8 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.backgroundColor}
                  onChange={(e) => onChange({ backgroundColor: e.target.value })}
                  className="saas-input py-1.5 px-2.5 text-xs font-mono flex-1"
                />
                <button
                  type="button"
                  onClick={() => onChange({ backgroundColor: '#ffffff' })}
                  className="px-2 py-1 text-[10px] rounded-md bg-white border border-zinc-200 text-zinc-700 font-bold cursor-pointer"
                >
                  White
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ backgroundColor: '#000000' })}
                  className="px-2 py-1 text-[10px] rounded-md bg-zinc-900 border border-zinc-700 text-white font-bold cursor-pointer"
                >
                  Black
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800 space-y-2">
            <label className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.stripExifAndGps}
                onChange={(e) => onChange({ stripExifAndGps: e.target.checked })}
                className="rounded accent-indigo-600 mt-0.5"
              />
              <div>
                <span className="font-bold block">Strip EXIF, GPS &amp; Camera Metadata</span>
                <span className="text-[11px] text-zinc-500 block mt-0.5">
                  Re-encodes pixels cleanly through canvas so GPS coordinates, camera serials, and thumbnails are removed.
                </span>
              </div>
            </label>
            {exifHintCount > 0 && (
              <div className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                Detected EXIF/metadata headers in {exifHintCount} queued file(s).
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
