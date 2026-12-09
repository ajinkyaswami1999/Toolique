export * from './types';
export * from './formatSupport';
export * from './hashingAndDedup';
export * from './namingAndFolders';
export * from './bmpEncoder';
export * from './resizePlan';
export * from './imageProcessor';
export * from './zipEngine';

import type { ImageProcessingSettings, ZipArchiveSettings } from './types';

export const DEFAULT_IMAGE_PROCESSING_SETTINGS: ImageProcessingSettings = {
  preserveOriginal: false,
  convertFormat: 'original',
  lossless: false,
  quality: 85,
  resizeMode: 'none',
  resizeUnit: 'px',
  resizePercent: 100,
  targetWidth: 0,
  targetHeight: 0,
  maxPresetDimension: 0,
  maintainAspectRatio: true,
  maxFileSizeKB: 0,
  preserveTransparency: true,
  backgroundColor: '#ffffff',
  stripExifAndGps: true,
};

export const DEFAULT_ZIP_ARCHIVE_SETTINGS: ZipArchiveSettings = {
  archiveName: 'images-archive',
  compression: 'DEFLATE',
  compressionLevel: 6,
  zip64: 'auto',
  enableEncryption: false,
  password: '',
  encryptionMethod: 'aes-256',
  enableSplitArchive: false,
  splitPartSizeMB: 10,
  namingPattern: 'original',
  customPrefix: 'photo',
  customSuffix: 'opt',
  startNumber: 1,
  collisionStrategy: 'rename',
  folderStructure: 'root',
  customSubfolder: 'images',
  includeManifest: true,
  includeReportCsv: true,
  concurrency: 3,
  useWebWorkers: true,
};
