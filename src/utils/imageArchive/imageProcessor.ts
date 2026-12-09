import { encodeRgbaToBmpBlob } from './bmpEncoder';
import {
  detectAlphaTransparencyFromImage,
  detectAnimatedGifBytes,
  detectExifMarkerBytes,
  extractExtension,
  inferMimeFromFilename,
  isSupportedImageExtension,
  resolveEffectiveOutputMime,
} from './formatSupport';
import { computeDHashFromImage, computeSha256Hex } from './hashingAndDedup';
import { computeCanvasDrawPlan } from './resizePlan';
import type {
  WorkerProcessRequest,
  WorkerProcessResponse,
} from './imageWorker';
import type { ImageProcessingSettings, ImageQueueItem } from './types';

function encodeDomCanvas(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number
): Promise<Blob> {
  if (mime === 'image/bmp') {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return Promise.reject(new Error('Canvas context unavailable for BMP encoding'));
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return Promise.resolve(encodeRgbaToBmpBlob(data.data, canvas.width, canvas.height));
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        // Fallback if requested encoder (e.g. AVIF) returned null
        canvas.toBlob(
          (fallbackBlob) => {
            if (fallbackBlob) resolve(fallbackBlob);
            else reject(new Error(`Browser failed to encode ${mime}`));
          },
          mime === 'image/avif' ? 'image/webp' : 'image/png',
          quality
        );
      },
      mime,
      quality
    );
  });
}

async function processWithDomCanvas(req: WorkerProcessRequest): Promise<WorkerProcessResponse> {
  const objectUrl = URL.createObjectURL(req.fileBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image in browser canvas'));
      el.src = objectUrl;
    });

    const plan = computeCanvasDrawPlan(img.naturalWidth || 1, img.naturalHeight || 1, req);
    let canvas = document.createElement('canvas');
    canvas.width = plan.canvasW;
    canvas.height = plan.canvasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const opaqueTarget =
      req.outputMime === 'image/jpeg' ||
      req.outputMime === 'image/bmp' ||
      !req.preserveTransparency;

    if (opaqueTarget) {
      ctx.fillStyle = req.backgroundColor || '#ffffff';
      ctx.fillRect(0, 0, plan.canvasW, plan.canvasH);
    }

    ctx.drawImage(
      img,
      plan.sx,
      plan.sy,
      plan.sw,
      plan.sh,
      plan.dx,
      plan.dy,
      plan.dw,
      plan.dh
    );

    const effectiveQuality = req.lossless ? 1.0 : Math.min(1, Math.max(0.05, req.quality));
    let outBlob = await encodeDomCanvas(canvas, req.outputMime, effectiveQuality);
    let targetSizeMet = true;

    if (req.maxFileSizeKB > 0) {
      const targetBytes = req.maxFileSizeKB * 1024;
      if (outBlob.size > targetBytes) {
        if (req.outputMime === 'image/jpeg' || req.outputMime === 'image/webp' || req.outputMime === 'image/avif') {
          let low = 0.08;
          let high = effectiveQuality;
          let best = outBlob;
          for (let iter = 0; iter < 6; iter++) {
            const mid = (low + high) / 2;
            const trial = await encodeDomCanvas(canvas, req.outputMime, mid);
            if (trial.size <= targetBytes) {
              best = trial;
              low = mid;
            } else {
              high = mid;
            }
          }
          outBlob = best;
        }

        let scaleAttempts = 0;
        while (outBlob.size > targetBytes && scaleAttempts < 3 && canvas.width > 120 && canvas.height > 120) {
          scaleAttempts++;
          const nextW = Math.max(64, Math.round(canvas.width * 0.78));
          const nextH = Math.max(64, Math.round(canvas.height * 0.78));
          const scaled = document.createElement('canvas');
          scaled.width = nextW;
          scaled.height = nextH;
          const sCtx = scaled.getContext('2d');
          if (!sCtx) break;
          if (opaqueTarget) {
            sCtx.fillStyle = req.backgroundColor || '#ffffff';
            sCtx.fillRect(0, 0, nextW, nextH);
          }
          sCtx.imageSmoothingEnabled = true;
          sCtx.imageSmoothingQuality = 'high';
          sCtx.drawImage(canvas, 0, 0, nextW, nextH);
          canvas = scaled;
          outBlob = await encodeDomCanvas(canvas, req.outputMime, Math.min(0.65, effectiveQuality));
        }

        targetSizeMet = outBlob.size <= targetBytes;
      }
    }

    return {
      id: req.id,
      ok: true,
      blob: outBlob,
      width: canvas.width,
      height: canvas.height,
      targetSizeMet,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export class ImageWorkerPool {
  private worker: Worker | null = null;
  private pending = new Map<string, (res: WorkerProcessResponse) => void>();
  private dead = false;

  private ensureWorker(): Worker | null {
    if (this.dead) return null;
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null;
    if (!this.worker) {
      try {
        this.worker = new Worker(new URL('./imageWorker.ts', import.meta.url), {
          type: 'module',
        });
        this.worker.onmessage = (e: MessageEvent<WorkerProcessResponse>) => {
          const cb = this.pending.get(e.data.id);
          if (cb) {
            this.pending.delete(e.data.id);
            cb(e.data);
          }
        };
        this.worker.onerror = () => {
          this.dead = true;
          for (const [, cb] of this.pending.entries()) {
            cb({ id: '', ok: false, error: 'Worker crashed; fallback active' });
          }
          this.pending.clear();
          this.worker?.terminate();
          this.worker = null;
        };
      } catch {
        this.dead = true;
        return null;
      }
    }
    return this.worker;
  }

  async run(req: WorkerProcessRequest): Promise<WorkerProcessResponse> {
    const worker = this.ensureWorker();
    if (!worker) {
      return processWithDomCanvas(req);
    }

    const workerRes = await new Promise<WorkerProcessResponse>((resolve) => {
      this.pending.set(req.id, resolve);
      worker.postMessage(req);
    });

    if (workerRes.ok && workerRes.blob) {
      return workerRes;
    }

    // Fallback cleanly to DOM canvas if OffscreenCanvas cannot decode SVG or specialized format
    return processWithDomCanvas(req);
  }

  terminate() {
    this.worker?.terminate();
    this.worker = null;
    this.pending.clear();
  }
}

/**
 * Inspects an incoming File (size, magic bytes, SHA-256, dHash, transparency, animated GIF, EXIF hint)
 * while converting HEIC/HEIF via lazy `heic2any` only when needed.
 */
export async function inspectAndBuildQueueItem(
  file: File,
  relativePath: string,
  computeSimilarityHash = false
): Promise<ImageQueueItem> {
  const id = `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const ext = extractExtension(file.name);
  const declaredMime = inferMimeFromFilename(file.name, file.type);
  const supportedExt = isSupportedImageExtension(file.name, declaredMime);

  if (file.size === 0 || !supportedExt) {
    return {
      id,
      name: file.name,
      originalName: file.name,
      relativePath: relativePath || file.name,
      size: file.size,
      type: declaredMime,
      extension: ext || 'file',
      previewUrl: '',
      width: 0,
      height: 0,
      fileBlob: file,
      lastModified: file.lastModified || Date.now(),
      isValidImage: false,
      validationError:
        file.size === 0
          ? 'Empty file (0 bytes)'
          : `Unsupported format (.${ext || 'unknown'})`,
      selected: false,
      status: 'corrupted',
      progress: 0,
    };
  }

  let workingFile = file;
  let effectiveMime = declaredMime;
  const headerSlice = await file.slice(0, Math.min(file.size, 262144)).arrayBuffer();
  const headerBytes = new Uint8Array(headerSlice);
  const fullBuffer = await file.arrayBuffer();
  const sha256 = await computeSha256Hex(fullBuffer);

  const isAnimatedGif =
    effectiveMime === 'image/gif' && detectAnimatedGifBytes(headerBytes);
  const hasExifMetadata = detectExifMarkerBytes(headerBytes);

  // Convert HEIC/HEIF previewable image if needed
  if (effectiveMime === 'image/heic' || effectiveMime === 'image/heif') {
    try {
      const mod = await import('heic2any');
      const convert = mod.default;
      const converted = await convert({ blob: file, toType: 'image/jpeg', quality: 0.92 });
      const jpegBlob = Array.isArray(converted) ? converted[0] : converted;
      workingFile = new File([jpegBlob], `${file.name.replace(/\.(heic|heif)$/i, '')}.jpg`, {
        type: 'image/jpeg',
        lastModified: file.lastModified,
      });
      effectiveMime = 'image/jpeg';
    } catch {
      return {
        id,
        name: file.name,
        originalName: file.name,
        relativePath: relativePath || file.name,
        size: file.size,
        type: declaredMime,
        extension: ext,
        previewUrl: '',
        width: 0,
        height: 0,
        fileBlob: file,
        lastModified: file.lastModified || Date.now(),
        isValidImage: false,
        validationError: 'Corrupted or undecodable HEIC/HEIF container',
        sha256,
        selected: false,
        status: 'corrupted',
        progress: 0,
      };
    }
  }

  const previewUrl = URL.createObjectURL(workingFile);

  return await new Promise<ImageQueueItem>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || 0;
      const h = img.naturalHeight || 0;
      const hasTransparency =
        effectiveMime === 'image/png' ||
        effectiveMime === 'image/webp' ||
        effectiveMime === 'image/gif' ||
        effectiveMime === 'image/avif' ||
        effectiveMime === 'image/svg+xml'
          ? detectAlphaTransparencyFromImage(img)
          : false;
      const dHash = computeSimilarityHash ? computeDHashFromImage(img) : undefined;

      resolve({
        id,
        name: workingFile.name,
        originalName: file.name,
        relativePath: relativePath || file.name,
        size: file.size,
        type: effectiveMime,
        extension: ext || 'img',
        previewUrl,
        width: w,
        height: h,
        fileBlob: workingFile,
        lastModified: file.lastModified || Date.now(),
        isValidImage: w > 0 && h > 0,
        validationError: w === 0 ? 'Zero pixel dimensions reported' : undefined,
        isAnimatedGif,
        hasTransparency,
        hasExifMetadata,
        sha256,
        dHash,
        selected: true,
        status: 'queued',
        progress: 0,
      });
    };
    img.onerror = () => {
      // Check if TIFF — Chromium doesn't decode TIFF in <img>, allow packaging raw TIFF cleanly if TIFF magic bytes match!
      const isTiffMagic =
        (headerBytes[0] === 0x49 && headerBytes[1] === 0x49 && headerBytes[2] === 0x2a && headerBytes[3] === 0x00) ||
        (headerBytes[0] === 0x4d && headerBytes[1] === 0x4d && headerBytes[2] === 0x00 && headerBytes[3] === 0x2a);

      if (effectiveMime === 'image/tiff' && isTiffMagic) {
        URL.revokeObjectURL(previewUrl);
        resolve({
          id,
          name: file.name,
          originalName: file.name,
          relativePath: relativePath || file.name,
          size: file.size,
          type: 'image/tiff',
          extension: ext || 'tif',
          previewUrl: '',
          width: 0,
          height: 0,
          fileBlob: file,
          lastModified: file.lastModified || Date.now(),
          isValidImage: true,
          hasExifMetadata,
          sha256,
          selected: true,
          status: 'queued',
          progress: 0,
        });
        return;
      }

      URL.revokeObjectURL(previewUrl);
      resolve({
        id,
        name: file.name,
        originalName: file.name,
        relativePath: relativePath || file.name,
        size: file.size,
        type: effectiveMime,
        extension: ext || 'file',
        previewUrl: '',
        width: 0,
        height: 0,
        fileBlob: file,
        lastModified: file.lastModified || Date.now(),
        isValidImage: false,
        validationError: 'Corrupted or non-decodable image stream',
        sha256,
        selected: false,
        status: 'corrupted',
        progress: 0,
      });
    };
    img.src = previewUrl;
  });
}

export async function processSingleImage(
  item: ImageQueueItem,
  settings: ImageProcessingSettings,
  workerPool: ImageWorkerPool,
  useWebWorkers: boolean
): Promise<{
  blob: Blob;
  width: number;
  height: number;
  mime: string;
  targetSizeMet: boolean;
}> {
  if (!item.isValidImage) {
    throw new Error(item.validationError || 'Invalid or corrupted image');
  }

  const override = item.override?.enabled ? item.override : undefined;
  const preserveOriginal = override?.preserveOriginal ?? settings.preserveOriginal;

  // Raw TIFF fallback — browser canvas cannot decode TIFF pixels natively
  if (item.type === 'image/tiff' && item.width === 0) {
    return {
      blob: item.fileBlob,
      width: 0,
      height: 0,
      mime: 'image/tiff',
      targetSizeMet: true,
    };
  }

  if (preserveOriginal) {
    return {
      blob: item.fileBlob,
      width: item.width,
      height: item.height,
      mime: item.type,
      targetSizeMet: true,
    };
  }

  const outMime = resolveEffectiveOutputMime(item, settings);
  const effectiveResizeMode = override?.resizeMode ?? settings.resizeMode;
  const effectiveWidth = override?.targetWidth ?? settings.targetWidth;
  const effectiveHeight = override?.targetHeight ?? settings.targetHeight;
  const effectivePercent = override?.resizePercent ?? settings.resizePercent;
  const effectiveMaxKb = override?.maxFileSizeKB ?? settings.maxFileSizeKB;
  const effectiveQuality = (override?.quality ?? settings.quality) / 100;

  const isSvg = item.type === 'image/svg+xml';
  const needsCanvasTransform =
    outMime !== item.type ||
    effectiveResizeMode !== 'none' ||
    settings.maxPresetDimension > 0 ||
    effectiveMaxKb > 0 ||
    settings.stripExifAndGps ||
    !settings.preserveTransparency;

  // Preserve original SVG vector unless user explicitly converts format / rasterizes
  if (isSvg && outMime === 'image/svg+xml') {
    return {
      blob: item.fileBlob,
      width: item.width,
      height: item.height,
      mime: 'image/svg+xml',
      targetSizeMet: true,
    };
  }

  if (!needsCanvasTransform) {
    return {
      blob: item.fileBlob,
      width: item.width,
      height: item.height,
      mime: item.type,
      targetSizeMet: true,
    };
  }

  // Browser canvas cannot encode GIF; use PNG fallback safely if animated/gif isn't preserved
  const encoderMime = outMime === 'image/gif' ? 'image/png' : outMime;

  const req: WorkerProcessRequest = {
    id: item.id,
    fileBlob: item.fileBlob,
    outputMime: encoderMime,
    quality: effectiveQuality,
    lossless: settings.lossless,
    resizeMode: effectiveResizeMode,
    targetWidth: effectiveWidth,
    targetHeight: effectiveHeight,
    resizePercent: effectivePercent,
    maxPresetDimension: settings.maxPresetDimension,
    maintainAspectRatio: settings.maintainAspectRatio,
    maxFileSizeKB: effectiveMaxKb,
    preserveTransparency: settings.preserveTransparency,
    backgroundColor: settings.backgroundColor,
  };

  // SVGs are rendered better by HTMLImageElement on DOM Canvas than createImageBitmap in worker
  const res =
    useWebWorkers && !isSvg
      ? await workerPool.run(req)
      : await processWithDomCanvas(req);

  if (!res.ok || !res.blob) {
    throw new Error(res.error || 'Image conversion failed');
  }

  return {
    blob: res.blob,
    width: res.width ?? item.width,
    height: res.height ?? item.height,
    mime: res.blob.type || encoderMime,
    targetSizeMet: res.targetSizeMet ?? true,
  };
}
