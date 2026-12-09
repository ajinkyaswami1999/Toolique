import {
  BlobReader,
  BlobWriter,
  SplitDataWriter,
  TextReader,
  ZipWriter,
  configure,
} from '@zip.js/zip.js';
import { ImageWorkerPool, processSingleImage } from './imageProcessor';
import { resolveArchivePlan } from './namingAndFolders';
import type {
  ArchiveBuildResult,
  FormatCapabilities,
  ImageProcessingSettings,
  ImageQueueItem,
  ProcessingReportRow,
  SplitVolumeFile,
  ZipArchiveSettings,
} from './types';

export interface BatchExecutionControls {
  isPaused: () => boolean;
  waitWhilePaused: () => Promise<void>;
  signal: AbortSignal;
}

export interface BatchProgressUpdate {
  overallPercent: number;
  completedCount: number;
  totalCount: number;
  statusMessage: string;
  speedMBps: number;
  etaSeconds: number | null;
  itemUpdate?: {
    id: string;
    status: ImageQueueItem['status'];
    progress: number;
    processedSize?: number;
    processedWidth?: number;
    processedHeight?: number;
    processedMime?: string;
    targetSizeMet?: boolean;
    errorMessage?: string;
    afterPreviewUrl?: string;
  };
}

function csvEscape(val: string | number | undefined): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateProcessingCsvReport(rows: ProcessingReportRow[]): string {
  const header = [
    'Original Filename',
    'Archive Path',
    'Status',
    'Original Size (Bytes)',
    'Output Size (Bytes)',
    'Original Dimensions',
    'Output Dimensions',
    'Output Format',
    'Duration (ms)',
    'Warnings',
    'Error',
  ].join(',');

  const lines = rows.map((r) =>
    [
      csvEscape(r.originalName),
      csvEscape(r.archivePath),
      csvEscape(r.status),
      r.originalSize,
      r.outputSize,
      csvEscape(r.originalDimensions),
      csvEscape(r.outputDimensions),
      csvEscape(r.outputFormat),
      r.durationMs,
      csvEscape(r.warnings.join(' | ')),
      csvEscape(r.errorMessage || ''),
    ].join(',')
  );

  return [header, ...lines].join('\n');
}

export async function buildImageZipArchive(params: {
  selectedItems: ImageQueueItem[];
  processingSettings: ImageProcessingSettings;
  zipSettings: ZipArchiveSettings;
  capabilities: FormatCapabilities;
  controls: BatchExecutionControls;
  workerPool: ImageWorkerPool;
  onProgress: (update: BatchProgressUpdate) => void;
}): Promise<ArchiveBuildResult> {
  const {
    selectedItems,
    processingSettings,
    zipSettings,
    capabilities,
    controls,
    workerPool,
    onProgress,
  } = params;

  const startTime = performance.now();
  const cleanBaseArchiveName =
    zipSettings.archiveName.trim().replace(/\.zip$/i, '') || 'images-archive';

  configure({
    useWebWorkers: zipSettings.useWebWorkers,
    maxWorkers: Math.max(1, Math.min(8, zipSettings.concurrency)),
  });

  const plan = resolveArchivePlan(
    selectedItems,
    processingSettings,
    zipSettings,
    capabilities
  );

  const compressionLevel =
    zipSettings.compression === 'STORE'
      ? 0
      : Math.max(1, Math.min(9, zipSettings.compressionLevel));

  const writerOptions: Record<string, unknown> = {
    level: compressionLevel,
    zip64: zipSettings.zip64 === 'force',
    bufferedWrite: true,
    keepOrder: true,
  };

  if (zipSettings.enableEncryption && zipSettings.password.trim().length > 0) {
    writerOptions.password = zipSettings.password;
    if (zipSettings.encryptionMethod === 'zipcrypto') {
      writerOptions.zipCrypto = true;
    } else if (zipSettings.encryptionMethod === 'aes-128') {
      writerOptions.encryptionStrength = 1;
    } else {
      writerOptions.encryptionStrength = 3; // AES-256
    }
  }

  // Configure single BlobWriter or multi-volume SplitDataWriter
  const singleWriter = new BlobWriter('application/zip');
  const splitVolumeWriters: BlobWriter[] = [];
  let zipWriter: ZipWriter<Blob | void>;

  if (zipSettings.enableSplitArchive) {
    const partBytes = Math.max(1, zipSettings.splitPartSizeMB) * 1024 * 1024;
    const splitGenerator = function* () {
      while (true) {
        const w = new BlobWriter('application/zip');
        splitVolumeWriters.push(w);
        yield w;
      }
    };
    const splitWriter = new SplitDataWriter(splitGenerator(), partBytes);
    zipWriter = new ZipWriter(splitWriter, writerOptions);
  } else {
    zipWriter = new ZipWriter(singleWriter, writerOptions);
  }

  const reportRows: ProcessingReportRow[] = [];
  const batchWarnings: string[] = [];
  let completedCount = 0;
  let processedBytesSoFar = 0;
  let optimizedTotalBytes = 0;
  let originalSelectedBytes = 0;
  let processedCount = 0;
  let failedCount = 0;
  let skippedCount = 0;

  if (zipSettings.enableEncryption && !zipSettings.password.trim()) {
    batchWarnings.push('Encryption was enabled with an empty password; archive generated unencrypted.');
  }

  const totalCount = plan.length;
  const concurrency = Math.max(1, Math.min(6, zipSettings.concurrency));

  let cursor = 0;

  const processNext = async (): Promise<void> => {
    while (cursor < plan.length) {
      if (controls.signal.aborted) {
        throw new DOMException('Batch cancelled by user', 'AbortError');
      }
      if (controls.isPaused()) {
        onProgress({
          overallPercent: Math.round((completedCount / Math.max(1, totalCount)) * 85),
          completedCount,
          totalCount,
          statusMessage: 'Processing paused — click Resume to continue',
          speedMBps: 0,
          etaSeconds: null,
        });
        await controls.waitWhilePaused();
        if (controls.signal.aborted) {
          throw new DOMException('Batch cancelled by user', 'AbortError');
        }
      }

      const idx = cursor++;
      const entry = plan[idx];
      const itemStart = performance.now();
      originalSelectedBytes += entry.item.size;

      if (entry.wasSkippedByCollision) {
        skippedCount++;
        completedCount++;
        reportRows.push({
          id: entry.item.id,
          originalName: entry.item.originalName,
          archivePath: entry.archivePath,
          status: 'skipped',
          originalSize: entry.item.size,
          outputSize: 0,
          originalDimensions: `${entry.item.width}x${entry.item.height}`,
          outputDimensions: '0x0',
          outputFormat: entry.outputMime,
          warnings: [...entry.warnings, 'Skipped due to filename collision strategy'],
          durationMs: 0,
        });
        onProgress({
          overallPercent: Math.round((completedCount / totalCount) * 82),
          completedCount,
          totalCount,
          statusMessage: `Skipped duplicate path ${entry.archivePath}`,
          speedMBps: 0,
          etaSeconds: null,
          itemUpdate: {
            id: entry.item.id,
            status: 'skipped',
            progress: 100,
          },
        });
        continue;
      }

      onProgress({
        overallPercent: Math.round((completedCount / totalCount) * 82),
        completedCount,
        totalCount,
        statusMessage: `Processing ${entry.item.name} (${completedCount + 1}/${totalCount})`,
        speedMBps: 0,
        etaSeconds: null,
        itemUpdate: {
          id: entry.item.id,
          status: 'processing',
          progress: 25,
        },
      });

      try {
        const processed = await processSingleImage(
          entry.item,
          processingSettings,
          workerPool,
          zipSettings.useWebWorkers
        );

        if (controls.signal.aborted) {
          throw new DOMException('Batch cancelled by user', 'AbortError');
        }

        // Stream entry straight into ZipWriter and release reference promptly
        await zipWriter.add(entry.archivePath, new BlobReader(processed.blob), {
          ...writerOptions,
          signal: controls.signal,
          lastModDate: new Date(entry.item.lastModified || Date.now()),
        });

        const afterPreviewUrl =
          totalCount <= 150 && processed.mime.startsWith('image/') && processed.mime !== 'image/tiff'
            ? URL.createObjectURL(processed.blob)
            : undefined;

        processedCount++;
        completedCount++;
        processedBytesSoFar += entry.item.size;
        optimizedTotalBytes += processed.blob.size;

        const elapsedSec = Math.max(0.05, (performance.now() - startTime) / 1000);
        const speedMBps = processedBytesSoFar / (1024 * 1024) / elapsedSec;
        const remainingCount = totalCount - completedCount;
        const avgSecPerItem = elapsedSec / Math.max(1, completedCount);
        const etaSeconds = Math.max(0, Math.round(remainingCount * avgSecPerItem));

        const itemWarnings = [...entry.warnings];
        if (!processed.targetSizeMet && processingSettings.maxFileSizeKB > 0) {
          itemWarnings.push(
            `Could not compress below ${processingSettings.maxFileSizeKB} KB (best: ${Math.round(processed.blob.size / 1024)} KB).`
          );
        }

        reportRows.push({
          id: entry.item.id,
          originalName: entry.item.originalName,
          archivePath: entry.archivePath,
          status: 'done',
          originalSize: entry.item.size,
          outputSize: processed.blob.size,
          originalDimensions: entry.item.width ? `${entry.item.width}x${entry.item.height}` : 'raw',
          outputDimensions: processed.width ? `${processed.width}x${processed.height}` : 'raw',
          outputFormat: processed.mime,
          warnings: itemWarnings,
          durationMs: Math.round(performance.now() - itemStart),
        });

        onProgress({
          overallPercent: Math.round((completedCount / totalCount) * 82),
          completedCount,
          totalCount,
          statusMessage: `Packed ${entry.archivePath} (${completedCount}/${totalCount})`,
          speedMBps,
          etaSeconds,
          itemUpdate: {
            id: entry.item.id,
            status: 'done',
            progress: 100,
            processedSize: processed.blob.size,
            processedWidth: processed.width,
            processedHeight: processed.height,
            processedMime: processed.mime,
            targetSizeMet: processed.targetSizeMet,
            afterPreviewUrl,
          },
        });
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          throw err;
        }
        failedCount++;
        completedCount++;
        const msg = err instanceof Error ? err.message : 'Failed to encode or add image';

        reportRows.push({
          id: entry.item.id,
          originalName: entry.item.originalName,
          archivePath: entry.archivePath,
          status: 'error',
          originalSize: entry.item.size,
          outputSize: 0,
          originalDimensions: `${entry.item.width}x${entry.item.height}`,
          outputDimensions: '0x0',
          outputFormat: entry.outputMime,
          warnings: entry.warnings,
          errorMessage: msg,
          durationMs: Math.round(performance.now() - itemStart),
        });

        onProgress({
          overallPercent: Math.round((completedCount / totalCount) * 82),
          completedCount,
          totalCount,
          statusMessage: `Error processing ${entry.item.name}: ${msg}`,
          speedMBps: 0,
          etaSeconds: null,
          itemUpdate: {
            id: entry.item.id,
            status: 'error',
            progress: 0,
            errorMessage: msg,
          },
        });
      }
    }
  };

  try {
    await Promise.all(
      Array.from({ length: Math.min(concurrency, Math.max(1, plan.length)) }, () =>
        processNext()
      )
    );

    const manifestPayload = {
      archiveName: `${cleanBaseArchiveName}.zip`,
      generatedAt: new Date().toISOString(),
      generator: 'Toolique Image Archive Studio (Client-Side Web Worker + @zip.js)',
      compression: zipSettings.compression,
      compressionLevel,
      zip64Mode: zipSettings.zip64,
      encrypted: Boolean(zipSettings.enableEncryption && zipSettings.password.trim()),
      splitVolumesEnabled: zipSettings.enableSplitArchive,
      privacyNote: 'Generated locally in browser memory. EXIF/GPS binaries excluded.',
      totals: {
        processedCount,
        failedCount,
        skippedCount,
        originalSelectedBytes,
        optimizedTotalBytes,
      },
      files: reportRows,
    };

    const manifestJson = JSON.stringify(manifestPayload, null, 2);
    const reportCsv = generateProcessingCsvReport(reportRows);

    if (zipSettings.includeManifest) {
      await zipWriter.add('manifest.json', new TextReader(manifestJson), {
        level: compressionLevel,
        zip64: zipSettings.zip64 === 'force',
      });
    }

    if (zipSettings.includeReportCsv) {
      await zipWriter.add('report.csv', new TextReader(reportCsv), {
        level: compressionLevel,
        zip64: zipSettings.zip64 === 'force',
      });
    }

    onProgress({
      overallPercent: 90,
      completedCount,
      totalCount,
      statusMessage: 'Finalizing ZIP central directory...',
      speedMBps: 0,
      etaSeconds: 1,
    });

    await zipWriter.close();

    let volumes: SplitVolumeFile[] = [];
    let primaryBlob: Blob;

    if (zipSettings.enableSplitArchive && splitVolumeWriters.length > 0) {
      const volumeBlobs = await Promise.all(splitVolumeWriters.map((w) => w.getData()));
      const totalParts = volumeBlobs.length;
      volumes = volumeBlobs.map((blob, i) => {
        const isLast = i === totalParts - 1;
        const filename = isLast
          ? `${cleanBaseArchiveName}.zip`
          : `${cleanBaseArchiveName}.z${String(i + 1).padStart(2, '0')}`;
        return {
          partNumber: i + 1,
          filename,
          size: blob.size,
          blob,
          url: URL.createObjectURL(blob),
        };
      });
      primaryBlob = volumes[volumes.length - 1].blob;
    } else {
      primaryBlob = await singleWriter.getData();
      volumes = [
        {
          partNumber: 1,
          filename: `${cleanBaseArchiveName}.zip`,
          size: primaryBlob.size,
          blob: primaryBlob,
          url: URL.createObjectURL(primaryBlob),
        },
      ];
    }

    const totalZipSize = volumes.reduce((acc, v) => acc + v.size, 0);
    const durationMs = Math.max(1, Math.round(performance.now() - startTime));
    const avgSpeedMBps =
      originalSelectedBytes > 0
        ? Number(((originalSelectedBytes / (1024 * 1024)) / (durationMs / 1000)).toFixed(2))
        : 0;

    onProgress({
      overallPercent: 100,
      completedCount,
      totalCount,
      statusMessage: 'Archive compiled successfully!',
      speedMBps: avgSpeedMBps,
      etaSeconds: 0,
    });

    return {
      archiveFilename: `${cleanBaseArchiveName}.zip`,
      primaryBlob,
      primaryUrl: volumes[volumes.length - 1].url,
      volumes,
      isSplit: zipSettings.enableSplitArchive && volumes.length > 1,
      totalZipSize,
      originalSelectedBytes,
      optimizedTotalBytes,
      processedCount,
      failedCount,
      skippedCount,
      durationMs,
      avgSpeedMBps,
      manifestJson,
      reportCsv,
      rows: reportRows,
      warnings: batchWarnings,
    };
  } catch (err) {
    try {
      await zipWriter.close();
    } catch {
      // ignore close errors on abort
    }
    throw err;
  }
}
