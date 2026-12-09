import { encodeRgbaToBmpBlob } from './bmpEncoder';
import { computeCanvasDrawPlan } from './resizePlan';
import type { ResizeMode } from './types';

export interface WorkerProcessRequest {
  id: string;
  fileBlob: Blob;
  outputMime: string;
  quality: number; // 0.01..1.0
  lossless: boolean;
  resizeMode: ResizeMode;
  targetWidth: number;
  targetHeight: number;
  resizePercent: number;
  maxPresetDimension: number;
  maintainAspectRatio: boolean;
  maxFileSizeKB: number;
  preserveTransparency: boolean;
  backgroundColor: string;
}

export interface WorkerProcessResponse {
  id: string;
  ok: boolean;
  blob?: Blob;
  width?: number;
  height?: number;
  targetSizeMet?: boolean;
  error?: string;
}

async function encodeOffscreen(
  canvas: OffscreenCanvas,
  mime: string,
  quality: number
): Promise<Blob> {
  if (mime === 'image/bmp') {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('OffscreenCanvas 2D context unavailable for BMP encoding');
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return encodeRgbaToBmpBlob(imgData.data, canvas.width, canvas.height);
  }
  try {
    return await canvas.convertToBlob({ type: mime, quality });
  } catch {
    // Fallback to webp or png if requested encoder (e.g. avif) throws
    const fallbackMime = mime === 'image/avif' ? 'image/webp' : 'image/png';
    return await canvas.convertToBlob({ type: fallbackMime, quality });
  }
}

if (typeof window === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function') {
  self.onmessage = async (event: MessageEvent<WorkerProcessRequest>) => {
    const req = event.data;
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(req.fileBlob);
      const plan = computeCanvasDrawPlan(bitmap.width, bitmap.height, req);
      let canvas = new OffscreenCanvas(plan.canvasW, plan.canvasH);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not initialize OffscreenCanvas 2D context');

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
        bitmap,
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
      let outBlob = await encodeOffscreen(canvas, req.outputMime, effectiveQuality);
      let targetSizeMet = true;

      if (req.maxFileSizeKB > 0) {
        const targetBytes = req.maxFileSizeKB * 1024;
        if (outBlob.size > targetBytes) {
          // Binary search quality first (applicable to lossy encoders)
          if (req.outputMime === 'image/jpeg' || req.outputMime === 'image/webp' || req.outputMime === 'image/avif') {
            let low = 0.08;
            let high = effectiveQuality;
            let bestBlob = outBlob;
            for (let iter = 0; iter < 6; iter++) {
              const mid = (low + high) / 2;
              const trial = await encodeOffscreen(canvas, req.outputMime, mid);
              if (trial.size <= targetBytes) {
                bestBlob = trial;
                low = mid;
              } else {
                high = mid;
              }
            }
            outBlob = bestBlob;
          }

          // Progressive scale fallback if still above targetBytes
          let scaleAttempts = 0;
          while (outBlob.size > targetBytes && scaleAttempts < 3 && canvas.width > 120 && canvas.height > 120) {
            scaleAttempts++;
            const nextW = Math.max(64, Math.round(canvas.width * 0.78));
            const nextH = Math.max(64, Math.round(canvas.height * 0.78));
            const scaledCanvas = new OffscreenCanvas(nextW, nextH);
            const scaledCtx = scaledCanvas.getContext('2d');
            if (!scaledCtx) break;
            if (opaqueTarget) {
              scaledCtx.fillStyle = req.backgroundColor || '#ffffff';
              scaledCtx.fillRect(0, 0, nextW, nextH);
            }
            scaledCtx.imageSmoothingEnabled = true;
            scaledCtx.imageSmoothingQuality = 'high';
            scaledCtx.drawImage(canvas, 0, 0, nextW, nextH);
            canvas = scaledCanvas;
            outBlob = await encodeOffscreen(canvas, req.outputMime, Math.min(0.65, effectiveQuality));
          }

          targetSizeMet = outBlob.size <= targetBytes;
        }
      }

      const resp: WorkerProcessResponse = {
        id: req.id,
        ok: true,
        blob: outBlob,
        width: canvas.width,
        height: canvas.height,
        targetSizeMet,
      };
      self.postMessage(resp);
    } catch (err) {
      const resp: WorkerProcessResponse = {
        id: req.id,
        ok: false,
        error: err instanceof Error ? err.message : 'Worker processing failed',
      };
      self.postMessage(resp);
    } finally {
      bitmap?.close();
    }
  };
}
