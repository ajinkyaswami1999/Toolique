export type SupportedOutputFormat =
  | 'original'
  | 'image/webp'
  | 'image/jpeg'
  | 'image/png'
  | 'image/avif'
  | 'image/bmp';

export type ResizeMode = 'none' | 'fit' | 'fill' | 'crop' | 'stretch';
export type ResizeDimensionUnit = 'px' | 'percent';

export type NamingPattern =
  | 'original'
  | 'numbered'
  | 'prefixed'
  | 'suffixed'
  | 'date_prefix'
  | 'slugified';

export type FolderStructureMode =
  | 'root'
  | 'preserve'
  | 'format'
  | 'date'
  | 'custom';

export type CollisionStrategy = 'rename' | 'overwrite' | 'skip';

export type QueueItemStatus =
  | 'queued'
  | 'processing'
  | 'done'
  | 'error'
  | 'skipped'
  | 'corrupted';

export interface PerImageOverride {
  enabled: boolean;
  preserveOriginal?: boolean;
  convertFormat?: SupportedOutputFormat;
  quality?: number; // 1..100
  resizeMode?: ResizeMode;
  targetWidth?: number;
  targetHeight?: number;
  resizePercent?: number;
  maxFileSizeKB?: number; // 0 = disabled
}

export interface ImageQueueItem {
  id: string;
  name: string;
  originalName: string;
  relativePath: string; // e.g. "vacation/day1/img.jpg" or "img.jpg"
  size: number;
  type: string; // normalized MIME
  extension: string;
  previewUrl: string;
  width: number;
  height: number;
  fileBlob: File;
  lastModified: number;
  isValidImage: boolean;
  validationError?: string;
  isAnimatedGif?: boolean;
  hasTransparency?: boolean;
  hasExifMetadata?: boolean;
  sha256?: string;
  dHash?: string; // 16-hex-char 64-bit perceptual hash
  selected: boolean;
  status: QueueItemStatus;
  progress: number; // 0..100
  errorMessage?: string;
  processedSize?: number;
  processedWidth?: number;
  processedHeight?: number;
  processedMime?: string;
  targetSizeMet?: boolean;
  beforePreviewUrl?: string;
  afterPreviewUrl?: string;
  override?: PerImageOverride;
}

export interface ImageProcessingSettings {
  preserveOriginal: boolean;
  convertFormat: SupportedOutputFormat;
  lossless: boolean; // applies to WebP/PNG where supported
  quality: number; // 1..100
  resizeMode: ResizeMode;
  resizeUnit: ResizeDimensionUnit;
  resizePercent: number; // 10..200
  targetWidth: number; // 0 = auto
  targetHeight: number; // 0 = auto
  maxPresetDimension: number; // 0 = custom/none, else 3840/1920/1280/800
  maintainAspectRatio: boolean;
  maxFileSizeKB: number; // 0 = disabled
  preserveTransparency: boolean;
  backgroundColor: string; // hex e.g. "#ffffff"
  stripExifAndGps: boolean;
}

export interface ZipArchiveSettings {
  archiveName: string;
  compression: 'DEFLATE' | 'STORE';
  compressionLevel: number; // 1..9
  zip64: 'auto' | 'force';
  enableEncryption: boolean;
  password: string;
  encryptionMethod: 'aes-256' | 'aes-128' | 'zipcrypto';
  enableSplitArchive: boolean;
  splitPartSizeMB: number; // minimum 1 MB
  namingPattern: NamingPattern;
  customPrefix: string;
  customSuffix: string;
  startNumber: number;
  collisionStrategy: CollisionStrategy;
  folderStructure: FolderStructureMode;
  customSubfolder: string;
  includeManifest: boolean;
  includeReportCsv: boolean;
  concurrency: number; // 1..6
  useWebWorkers: boolean;
}

export interface ResolvedArchiveEntry {
  item: ImageQueueItem;
  targetFilename: string;
  archivePath: string;
  outputMime: string;
  hasCollisionAdjusted: boolean;
  wasSkippedByCollision: boolean;
  warnings: string[];
}

export interface ProcessingReportRow {
  id: string;
  originalName: string;
  archivePath: string;
  status: 'done' | 'error' | 'skipped';
  originalSize: number;
  outputSize: number;
  originalDimensions: string;
  outputDimensions: string;
  outputFormat: string;
  warnings: string[];
  errorMessage?: string;
  durationMs: number;
}

export interface SplitVolumeFile {
  partNumber: number;
  filename: string;
  size: number;
  blob: Blob;
  url: string;
}

export interface ArchiveBuildResult {
  archiveFilename: string;
  primaryBlob: Blob;
  primaryUrl: string;
  volumes: SplitVolumeFile[];
  isSplit: boolean;
  totalZipSize: number;
  originalSelectedBytes: number;
  optimizedTotalBytes: number;
  processedCount: number;
  failedCount: number;
  skippedCount: number;
  durationMs: number;
  avgSpeedMBps: number;
  manifestJson: string;
  reportCsv: string;
  rows: ProcessingReportRow[];
  warnings: string[];
}

export interface FormatCapabilities {
  webpEncode: boolean;
  avifEncode: boolean;
  jpegEncode: boolean;
  pngEncode: boolean;
  offscreenCanvasWorker: boolean;
}

export interface DuplicateGroup {
  hash: string;
  kind: 'exact-sha256' | 'similar-dhash';
  itemIds: string[];
}
