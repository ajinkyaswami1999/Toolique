import { Archive, FolderTree, Info, KeyRound, Split } from 'lucide-react';
import type {
  CollisionStrategy,
  FolderStructureMode,
  NamingPattern,
  ZipArchiveSettings,
} from '../../utils/imageArchive';

interface ZipAndFolderPanelProps {
  mode: 'zip' | 'folders';
  settings: ZipArchiveSettings;
  onChange: (patch: Partial<ZipArchiveSettings>) => void;
}

export default function ZipAndFolderPanel({
  mode,
  settings,
  onChange,
}: ZipAndFolderPanelProps) {
  if (mode === 'zip') {
    return (
      <div className="saas-card p-5 space-y-5">
        <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <Archive className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-zinc-950 dark:text-white">
              ZIP Compression, ZIP64, Encryption &amp; Split Volumes (@zip.js Engine)
            </h3>
            <p className="text-[11px] text-zinc-500">
              Web Worker multi-core archiving with standards-compliant AES encryption &amp; multi-part volume splitting
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Column 1: Filename & Compression */}
          <div className="p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800 space-y-4">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
              1. Container &amp; Compression
            </h4>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Output ZIP Filename
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={settings.archiveName}
                  onChange={(e) => onChange({ archiveName: e.target.value })}
                  placeholder="images-archive"
                  className="saas-input py-2 pl-3 pr-12 text-xs font-mono"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-zinc-400">
                  .zip
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Compression Method
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onChange({ compression: 'DEFLATE' })}
                  className={`py-2 px-2 rounded-xl border font-bold cursor-pointer ${
                    settings.compression === 'DEFLATE'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  DEFLATE
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ compression: 'STORE' })}
                  className={`py-2 px-2 rounded-xl border font-bold cursor-pointer ${
                    settings.compression === 'STORE'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  STORE (Fast / 0)
                </button>
              </div>
            </div>

            {settings.compression === 'DEFLATE' && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-600 dark:text-zinc-400">DEFLATE Level:</span>
                  <span className="font-mono font-bold text-indigo-600">Level {settings.compressionLevel}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="9"
                  value={settings.compressionLevel}
                  onChange={(e) => onChange({ compressionLevel: Number(e.target.value) })}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-zinc-400">
                  <span>1 Fastest</span>
                  <span>6 Standard</span>
                  <span>9 Max</span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                ZIP64 Extended Limits
              </label>
              <select
                value={settings.zip64}
                onChange={(e) => onChange({ zip64: e.target.value as 'auto' | 'force' })}
                className="saas-select py-2 px-3 text-xs"
              >
                <option value="auto">Auto (Activates automatically &gt;4GB / 65k entries)</option>
                <option value="force">Force ZIP64 Headers Always</option>
              </select>
            </div>
          </div>

          {/* Column 2: Password Protection & Split Volumes */}
          <div className="p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800 space-y-4">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-indigo-500" />
              <span>2. Password Encryption &amp; Splitting</span>
            </h4>

            <div className="space-y-2.5">
              <label className="flex items-center gap-2 text-xs font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.enableEncryption}
                  onChange={(e) => onChange({ enableEncryption: e.target.checked })}
                  className="rounded accent-indigo-600"
                />
                <span>Password-Protect ZIP Archive</span>
              </label>

              {settings.enableEncryption && (
                <div className="space-y-2.5 pl-1">
                  <input
                    type="password"
                    value={settings.password}
                    onChange={(e) => onChange({ password: e.target.value })}
                    placeholder="Enter strong archive password..."
                    className="saas-input py-1.5 px-3 text-xs"
                    autoComplete="new-password"
                  />
                  <select
                    value={settings.encryptionMethod}
                    onChange={(e) =>
                      onChange({
                        encryptionMethod: e.target.value as 'aes-256' | 'aes-128' | 'zipcrypto',
                      })
                    }
                    className="saas-select py-1.5 px-2.5 text-xs"
                  >
                    <option value="aes-256">AES-256 Encryption (Strongest — Recommended)</option>
                    <option value="aes-128">AES-128 Encryption</option>
                    <option value="zipcrypto">ZipCrypto Legacy (Compatible w/ Windows Explorer)</option>
                  </select>
                  <p className="text-[10px] text-amber-700 dark:text-amber-300 leading-relaxed bg-amber-50/70 dark:bg-amber-950/30 p-2 rounded-lg border border-amber-200/70 dark:border-amber-800/40">
                    Note: AES-256 encrypted ZIPs require 7-Zip, WinRAR, Keka, or The Unarchiver. Built-in Windows Explorer (older builds) requires ZipCrypto. Remember your password—zero recovery exists client-side.
                  </p>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800 space-y-2.5">
              <label className="flex items-center gap-2 text-xs font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.enableSplitArchive}
                  onChange={(e) => onChange({ enableSplitArchive: e.target.checked })}
                  className="rounded accent-indigo-600"
                />
                <Split className="w-3.5 h-3.5 text-indigo-500" />
                <span>Split Archive into Multi-Part Volumes</span>
              </label>

              {settings.enableSplitArchive && (
                <div className="space-y-2 pl-1">
                  <div className="flex items-center gap-2 text-xs">
                    <label className="text-zinc-600 dark:text-zinc-400 font-semibold">Part Size (MB):</label>
                    <input
                      type="number"
                      min="1"
                      max="2000"
                      value={settings.splitPartSizeMB}
                      onChange={(e) =>
                        onChange({
                          splitPartSizeMB: Math.max(1, parseInt(e.target.value, 10) || 10),
                        })
                      }
                      className="saas-input py-1 px-2 text-xs font-mono w-24"
                    />
                  </div>
                  <p className="text-[10px] text-zinc-500 leading-relaxed">
                    Creates standard PKWARE split parts (<code className="font-mono">.z01</code>, <code className="font-mono">.z02</code>, ..., <code className="font-mono">.zip</code>). Download all parts to the same folder and open the <code className="font-mono">.zip</code> file in 7-Zip / WinRAR / Keka to extract.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Column 3: Worker Concurrency & Metadata Files */}
          <div className="p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800 space-y-4">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
              3. Engine, Workers &amp; Index Files
            </h4>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-zinc-600 dark:text-zinc-400">
                  Processing Concurrency:
                </span>
                <span className="font-mono font-bold text-indigo-600">
                  {settings.concurrency} concurrent workers
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="6"
                value={settings.concurrency}
                onChange={(e) => onChange({ concurrency: Number(e.target.value) })}
                className="w-full accent-indigo-600 cursor-pointer"
              />
              <p className="text-[10px] text-zinc-400">
                Lower concurrency (1–2) reduces RAM pressure for 4K/1,000-image mobile batches.
              </p>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.useWebWorkers}
                onChange={(e) => onChange({ useWebWorkers: e.target.checked })}
                className="rounded accent-indigo-600"
              />
              <span>Use Dedicated Web Workers (OffscreenCanvas + zip.js)</span>
            </label>

            <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800 space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.includeManifest}
                  onChange={(e) => onChange({ includeManifest: e.target.checked })}
                  className="rounded accent-indigo-600"
                />
                <span>Include <code className="font-mono text-indigo-600">manifest.json</code> inside ZIP</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.includeReportCsv}
                  onChange={(e) => onChange({ includeReportCsv: e.target.checked })}
                  className="rounded accent-indigo-600"
                />
                <span>Include <code className="font-mono text-indigo-600">report.csv</code> inside ZIP</span>
              </label>
            </div>

            <div className="p-2.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/40 text-[10px] text-indigo-900 dark:text-indigo-200 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
              <span>
                Browser memory limits typically cap single in-memory Blob archives around 1–2 GB depending on device RAM. Use Split Volumes or lower concurrency for huge datasets.
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Folder Structure & Naming Configuration Mode
  return (
    <div className="saas-card p-5 space-y-5">
      <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
        <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
          <FolderTree className="w-4 h-4" />
        </div>
        <div>
          <h3 className="font-bold text-sm text-zinc-950 dark:text-white">
            Folder Hierarchy, File Naming Patterns &amp; Collision Rules
          </h3>
          <p className="text-[11px] text-zinc-500">
            Control internal directory layout and handle duplicate target paths deterministically
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Naming Pattern */}
        <div className="p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800 space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            Filename Pattern &amp; Collisions
          </h4>

          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
              Naming Template
            </label>
            <select
              value={settings.namingPattern}
              onChange={(e) => onChange({ namingPattern: e.target.value as NamingPattern })}
              className="saas-select py-2 px-3 text-xs font-semibold"
            >
              <option value="original">Keep Original Filenames (photo.jpg)</option>
              <option value="numbered">Sequential Numbering (01.jpg, 02.jpg)</option>
              <option value="prefixed">Custom Prefix + Sequence (photo_01.jpg)</option>
              <option value="suffixed">Original Name + Suffix (photo_opt.jpg)</option>
              <option value="date_prefix">Date + Sequence + Slug (2026-12-01_01_photo.jpg)</option>
              <option value="slugified">Clean URL Slug (clean-photo-name.jpg)</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Prefix</label>
              <input
                type="text"
                value={settings.customPrefix}
                disabled={settings.namingPattern !== 'prefixed'}
                onChange={(e) => onChange({ customPrefix: e.target.value })}
                className="saas-input py-1.5 px-2 text-xs font-mono disabled:opacity-40"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Suffix</label>
              <input
                type="text"
                value={settings.customSuffix}
                disabled={settings.namingPattern !== 'suffixed'}
                onChange={(e) => onChange({ customSuffix: e.target.value })}
                className="saas-input py-1.5 px-2 text-xs font-mono disabled:opacity-40"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Start #</label>
              <input
                type="number"
                min="0"
                value={settings.startNumber}
                onChange={(e) =>
                  onChange({ startNumber: Math.max(0, parseInt(e.target.value, 10) || 1) })
                }
                className="saas-input py-1.5 px-2 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
              Duplicate Path Collision Handling
            </label>
            <select
              value={settings.collisionStrategy}
              onChange={(e) => onChange({ collisionStrategy: e.target.value as CollisionStrategy })}
              className="saas-select py-2 px-3 text-xs font-semibold"
            >
              <option value="rename">Auto-Rename with Counter (file_(1).jpg) — Safest</option>
              <option value="skip">Skip Duplicate Paths</option>
              <option value="overwrite">Allow Overwrite in ZIP Index</option>
            </select>
          </div>
        </div>

        {/* Folder Organization */}
        <div className="p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800 space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            ZIP Directory Structure
          </h4>

          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
              Folder Organization Mode
            </label>
            <select
              value={settings.folderStructure}
              onChange={(e) => onChange({ folderStructure: e.target.value as FolderStructureMode })}
              className="saas-select py-2 px-3 text-xs font-semibold"
            >
              <option value="root">Flat Root (All files directly inside .zip root)</option>
              <option value="preserve">Preserve Original Uploaded Folder Hierarchy</option>
              <option value="format">Group into Folders by Output Format (/webp/, /jpg/)</option>
              <option value="date">Group into Folders by Modified Date (/2026-12-01/)</option>
              <option value="custom">Single Custom Subfolder</option>
            </select>
          </div>

          {settings.folderStructure === 'custom' && (
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">Custom Subfolder Path</label>
              <input
                type="text"
                value={settings.customSubfolder}
                onChange={(e) => onChange({ customSubfolder: e.target.value })}
                placeholder="assets/optimized"
                className="saas-input py-1.5 px-3 text-xs font-mono"
              />
            </div>
          )}

          <p className="text-[11px] text-zinc-500 leading-relaxed pt-1">
            When uploading or dropping nested folders, select <strong>Preserve Original Uploaded Folder Hierarchy</strong> to keep exact subdirectories inside the final ZIP archive.
          </p>

          {/* Live Resolved Path Example Pill */}
          {(() => {
            const padNum = String(settings.startNumber).padStart(2, '0');
            const exName =
              settings.namingPattern === 'numbered'
                ? `${padNum}.jpg`
                : settings.namingPattern === 'prefixed'
                  ? `${settings.customPrefix.trim() || 'img'}_${padNum}.jpg`
                  : settings.namingPattern === 'suffixed'
                    ? `vacation-shot_${settings.customSuffix.trim() || 'opt'}.jpg`
                    : settings.namingPattern === 'date_prefix'
                      ? `2026-12-01_${padNum}_vacation-shot.jpg`
                      : settings.namingPattern === 'slugified'
                        ? 'vacation-shot.jpg'
                        : 'Vacation Shot.jpg';
            const exFolder =
              settings.folderStructure === 'preserve'
                ? 'trips/goa/'
                : settings.folderStructure === 'format'
                  ? 'jpg/'
                  : settings.folderStructure === 'date'
                    ? '2026-12-01/'
                    : settings.folderStructure === 'custom' && settings.customSubfolder.trim()
                      ? `${settings.customSubfolder.trim().replace(/^\/+|\/+$/g, '')}/`
                      : '';
            return (
              <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/50 text-xs space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
                  Live Example Archive Entry Path
                </span>
                <code className="font-mono text-xs font-bold text-zinc-900 dark:text-white break-all block">
                  {(settings.archiveName.trim() || 'images-archive').replace(/\.zip$/i, '')}.zip/{exFolder}{exName}
                </code>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
