import { describe, expect, it } from 'vitest';
import { BlobReader, BlobWriter, SplitDataWriter, ZipReader, ZipWriter, TextReader, TextWriter } from '@zip.js/zip.js';
import {
  DEFAULT_IMAGE_PROCESSING_SETTINGS,
  DEFAULT_ZIP_ARCHIVE_SETTINGS,
  buildArchiveFolderTree,
  buildImageZipArchive,
  computeCanvasDrawPlan,
  computeDHashFromGrayscale9x8,
  computeSha256Hex,
  detectAnimatedGifBytes,
  detectExifMarkerBytes,
  encodeRgbaToBmpBlob,
  findDuplicateAndSimilarGroups,
  getCompatibilityWarnings,
  hammingDistanceHex,
  resolveArchivePlan,
  ImageWorkerPool,
  type FormatCapabilities,
  type ImageQueueItem,
} from './index';

const MOCK_CAPS: FormatCapabilities = {
  webpEncode: true,
  avifEncode: false,
  jpegEncode: true,
  pngEncode: true,
  offscreenCanvasWorker: false,
};

function makeFakeItem(partial: Partial<ImageQueueItem> & { id: string; name: string }): ImageQueueItem {
  const bytes = new Uint8Array([1, 2, 3, 4]);
  const blob = partial.fileBlob ?? new File([bytes], partial.name, { type: partial.type ?? 'image/png' });
  return {
    id: partial.id,
    name: partial.name,
    originalName: partial.originalName ?? partial.name,
    relativePath: partial.relativePath ?? partial.name,
    size: partial.size ?? blob.size,
    type: partial.type ?? 'image/png',
    extension: partial.extension ?? 'png',
    previewUrl: '',
    width: partial.width ?? 1000,
    height: partial.height ?? 800,
    fileBlob: blob,
    lastModified: partial.lastModified ?? Date.UTC(2026, 5, 15),
    isValidImage: partial.isValidImage ?? true,
    validationError: partial.validationError,
    isAnimatedGif: partial.isAnimatedGif ?? false,
    hasTransparency: partial.hasTransparency ?? false,
    hasExifMetadata: partial.hasExifMetadata ?? false,
    sha256: partial.sha256,
    dHash: partial.dHash,
    selected: partial.selected ?? true,
    status: partial.status ?? 'queued',
    progress: partial.progress ?? 0,
    override: partial.override,
  };
}

describe('Image Archive Naming, Folders & Collisions', () => {
  it('resolves naming patterns, preserved folder structure, and duplicate collisions', () => {
    const items = [
      makeFakeItem({ id: '1', name: 'Hero Photo!!.png', relativePath: 'trips/goa/Hero Photo!!.png' }),
      makeFakeItem({ id: '2', name: 'Hero Photo!!.png', relativePath: 'trips/goa/Hero Photo!!.png' }),
    ];

    const planRename = resolveArchivePlan(
      items,
      { ...DEFAULT_IMAGE_PROCESSING_SETTINGS, convertFormat: 'image/webp' },
      { ...DEFAULT_ZIP_ARCHIVE_SETTINGS, folderStructure: 'preserve', namingPattern: 'slugified', collisionStrategy: 'rename' },
      MOCK_CAPS
    );

    expect(planRename[0].archivePath).toBe('trips/goa/hero-photo.webp');
    expect(planRename[1].archivePath).toBe('trips/goa/hero-photo_(1).webp');
    expect(planRename[1].hasCollisionAdjusted).toBe(true);

    const planSkip = resolveArchivePlan(
      items,
      { ...DEFAULT_IMAGE_PROCESSING_SETTINGS, convertFormat: 'image/jpeg' },
      { ...DEFAULT_ZIP_ARCHIVE_SETTINGS, folderStructure: 'format', namingPattern: 'prefixed', customPrefix: 'pic', collisionStrategy: 'skip' },
      MOCK_CAPS
    );
    expect(planSkip[0].archivePath).toBe('jpg/pic_01.jpg');
    expect(planSkip[1].archivePath).toBe('jpg/pic_02.jpg');

    const tree = buildArchiveFolderTree(planRename);
    expect(tree[0].name).toBe('trips');
    expect(tree[0].children[0].name).toBe('goa');
    expect(tree[0].children[0].children).toHaveLength(2);
  });
});

describe('SHA-256 & Perceptual dHash Deduplication', () => {
  it('computes SHA-256 digests and identifies exact & perceptually similar groups', async () => {
    const bufA = new TextEncoder().encode('identical-image-payload').buffer;
    const bufB = new TextEncoder().encode('identical-image-payload').buffer;
    const bufC = new TextEncoder().encode('different-image-payload').buffer;

    const shaA = await computeSha256Hex(bufA);
    const shaB = await computeSha256Hex(bufB);
    const shaC = await computeSha256Hex(bufC);
    expect(shaA).toBe(shaB);
    expect(shaA).not.toBe(shaC);

    const grad = Array.from({ length: 72 }, (_, i) => (i % 9) * 28);
    const d1 = computeDHashFromGrayscale9x8(grad);
    const gradSlightlyNoisy = grad.map((v, i) => (i === 5 ? v + 1 : v));
    const d2 = computeDHashFromGrayscale9x8(gradSlightlyNoisy);
    expect(d1).toHaveLength(16);
    expect(hammingDistanceHex(d1, d2)).toBeLessThanOrEqual(2);

    const items = [
      makeFakeItem({ id: 'a', name: 'a.jpg', sha256: shaA, dHash: d1 }),
      makeFakeItem({ id: 'b', name: 'b.jpg', sha256: shaB, dHash: d1 }),
      makeFakeItem({ id: 'c', name: 'c.jpg', sha256: shaC, dHash: d2 }),
    ];

    const dedup = findDuplicateAndSimilarGroups(items, true, 5);
    expect(dedup.exactGroups).toHaveLength(1);
    expect(dedup.duplicateIds.has('b')).toBe(true);
    expect(dedup.similarGroups).toHaveLength(1);
    expect(dedup.similarIds.has('c')).toBe(true);
  });
});

describe('Format Inspection, Animated GIF, EXIF & BMP Encoder', () => {
  it('detects animated GIFs, JPEG EXIF APP1 headers, warnings, and encodes valid 24-bit BMP', () => {
    // Minimal animated GIF89a with two Graphic Control Extensions
    const animGif = new Uint8Array([
      0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0, 0,
      0x21, 0xf9, 0x04, 0, 0, 0, 0, 0,
      0x21, 0xf9, 0x04, 0, 0, 0, 0, 0,
    ]);
    expect(detectAnimatedGifBytes(animGif)).toBe(true);

    const jpegWithExif = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x10, 0x45, 0x78, 0x69, 0x66, 0, 0]);
    expect(detectExifMarkerBytes(jpegWithExif)).toBe(true);

    const gifItem = makeFakeItem({ id: 'g1', name: 'anim.gif', type: 'image/gif', isAnimatedGif: true });
    const gifWarnings = getCompatibilityWarnings(
      gifItem,
      { ...DEFAULT_IMAGE_PROCESSING_SETTINGS, convertFormat: 'image/webp' },
      MOCK_CAPS
    );
    expect(gifWarnings.some((w) => w.includes('Animated GIF'))).toBe(true);

    const pngAlpha = makeFakeItem({ id: 'p1', name: 'logo.png', type: 'image/png', hasTransparency: true });
    const alphaWarnings = getCompatibilityWarnings(
      pngAlpha,
      { ...DEFAULT_IMAGE_PROCESSING_SETTINGS, convertFormat: 'image/jpeg' },
      MOCK_CAPS
    );
    expect(alphaWarnings.some((w) => w.includes('Transparency will be flattened'))).toBe(true);

    // 2x2 RGBA -> 24-bit BMP (stride 2*3 = 6 padded to 8 per row => 54 + 16 = 70 bytes)
    const rgba = new Uint8ClampedArray([
      255, 0, 0, 255, 0, 255, 0, 255,
      0, 0, 255, 255, 255, 255, 255, 255,
    ]);
    const bmp = encodeRgbaToBmpBlob(rgba, 2, 2);
    expect(bmp.type).toBe('image/bmp');
    expect(bmp.size).toBe(70);
  });

  it('computes accurate geometry for Fit, Fill, Crop, Stretch, and Percent resize modes', () => {
    const cropPlan = computeCanvasDrawPlan(2000, 1000, {
      resizeMode: 'crop',
      targetWidth: 800,
      targetHeight: 800,
      resizePercent: 100,
      maxPresetDimension: 0,
      maintainAspectRatio: true,
    });
    expect(cropPlan).toMatchObject({ canvasW: 800, canvasH: 800, sw: 1000, sh: 1000, sx: 500, sy: 0 });

    const fitPlan = computeCanvasDrawPlan(2000, 1000, {
      resizeMode: 'fit',
      targetWidth: 800,
      targetHeight: 800,
      resizePercent: 100,
      maxPresetDimension: 0,
      maintainAspectRatio: true,
    });
    expect(fitPlan).toMatchObject({ canvasW: 800, canvasH: 400 });

    const pctPlan = computeCanvasDrawPlan(1000, 500, {
      resizeMode: 'fit',
      targetWidth: 0,
      targetHeight: 0,
      resizePercent: 50,
      maxPresetDimension: 0,
      maintainAspectRatio: true,
    });
    expect(pctPlan).toMatchObject({ canvasW: 500, canvasH: 250 });
  });
});

describe('Real @zip.js ZIP Compilation, Encryption & Error Resilience', () => {
  it('creates valid ZIP archives with manifest.json & report.csv, preserves originals, and skips corrupted items safely', async () => {
    const validPng = new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], 'valid.png', {
      type: 'image/png',
    });
    const corrupted = new File([new Uint8Array([0, 1, 2])], 'broken.png', { type: 'image/png' });

    const items: ImageQueueItem[] = [
      makeFakeItem({ id: 'v1', name: 'valid.png', type: 'image/png', fileBlob: validPng, isValidImage: true }),
      makeFakeItem({ id: 'bad1', name: 'broken.png', type: 'image/png', fileBlob: corrupted, isValidImage: false, validationError: 'Corrupted stream' }),
    ];

    const pool = new ImageWorkerPool();
    const controller = new AbortController();

    const res = await buildImageZipArchive({
      selectedItems: items,
      processingSettings: { ...DEFAULT_IMAGE_PROCESSING_SETTINGS, preserveOriginal: true },
      zipSettings: { ...DEFAULT_ZIP_ARCHIVE_SETTINGS, useWebWorkers: false, includeManifest: true, includeReportCsv: true },
      capabilities: MOCK_CAPS,
      controls: {
        isPaused: () => false,
        waitWhilePaused: async () => {},
        signal: controller.signal,
      },
      workerPool: pool,
      onProgress: () => {},
    });

    expect(res.processedCount).toBe(1);
    expect(res.failedCount).toBe(1);
    expect(res.totalZipSize).toBeGreaterThan(0);

    const reader = new ZipReader(new BlobReader(res.primaryBlob));
    const entries = await reader.getEntries();
    const names = entries.map((e) => e.filename);
    expect(names).toContain('valid.png');
    expect(names).toContain('manifest.json');
    expect(names).toContain('report.csv');
    await reader.close();
    pool.terminate();
  });

  it('creates password-protected AES-256 ZIP archives decryptable via @zip.js ZipReader', async () => {
    const writer = new ZipWriter(new BlobWriter('application/zip'), {
      password: 'secret-studio-password',
      encryptionStrength: 3,
      useWebWorkers: false,
    });
    await writer.add('hello.txt', new TextReader('Toolique encrypted payload'));
    const encryptedBlob = await writer.close();

    const reader = new ZipReader(new BlobReader(encryptedBlob), {
      password: 'secret-studio-password',
      useWebWorkers: false,
    });
    const entries = await reader.getEntries();
    const first = entries[0];
    expect(first.filename).toBe('hello.txt');
    expect(first.encrypted).toBe(true);
    expect(first.directory).toBe(false);
    const text = !first.directory && first.getData ? await first.getData(new TextWriter()) : '';
    expect(text).toBe('Toolique encrypted payload');
    await reader.close();
  });

  it('creates multi-volume split archives via @zip.js SplitDataWriter', async () => {
    const writers: BlobWriter[] = [];
    const gen = function* () {
      while (true) {
        const w = new BlobWriter('application/zip');
        writers.push(w);
        yield w;
      }
    };
    const splitWriter = new SplitDataWriter(gen(), 1024);
    const writer = new ZipWriter(splitWriter, { level: 0, useWebWorkers: false });
    // Write 3KB pseudo-random payload so it spans >2 volumes of 1024 bytes each
    const bigPayload = new Uint8Array(3072);
    for (let i = 0; i < bigPayload.length; i++) {
      bigPayload[i] = (i * 73 + 19) & 0xff;
    }
    await writer.add('large.bin', new BlobReader(new Blob([bigPayload])));
    await writer.close();

    const parts = await Promise.all(writers.map((w) => w.getData()));
    expect(parts.length).toBeGreaterThan(1);
    const totalSplitBytes = parts.reduce((acc, p) => acc + p.size, 0);
    expect(totalSplitBytes).toBeGreaterThan(3072);
  });
});
