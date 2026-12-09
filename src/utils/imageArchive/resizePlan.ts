import type { ResizeMode } from './types';

export interface ResizePlanInput {
  resizeMode: ResizeMode;
  targetWidth: number;
  targetHeight: number;
  resizePercent: number;
  maxPresetDimension: number;
  maintainAspectRatio: boolean;
}

export function computeCanvasDrawPlan(
  srcW: number,
  srcH: number,
  req: ResizePlanInput
): {
  canvasW: number;
  canvasH: number;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
} {
  let outW = srcW;
  let outH = srcH;

  if (req.resizeMode === 'none') {
    if (req.maxPresetDimension > 0 && (srcW > req.maxPresetDimension || srcH > req.maxPresetDimension)) {
      const scale = Math.min(req.maxPresetDimension / srcW, req.maxPresetDimension / srcH);
      outW = Math.max(1, Math.round(srcW * scale));
      outH = Math.max(1, Math.round(srcH * scale));
    }
    return { canvasW: outW, canvasH: outH, sx: 0, sy: 0, sw: srcW, sh: srcH, dx: 0, dy: 0, dw: outW, dh: outH };
  }

  if (req.resizePercent > 0 && req.targetWidth === 0 && req.targetHeight === 0 && req.maxPresetDimension === 0) {
    const pct = Math.max(0.05, req.resizePercent / 100);
    outW = Math.max(1, Math.round(srcW * pct));
    outH = Math.max(1, Math.round(srcH * pct));
    return { canvasW: outW, canvasH: outH, sx: 0, sy: 0, sw: srcW, sh: srcH, dx: 0, dy: 0, dw: outW, dh: outH };
  }

  const maxW = req.maxPresetDimension > 0
    ? req.maxPresetDimension
    : req.targetWidth > 0
      ? req.targetWidth
      : req.targetHeight > 0 && req.maintainAspectRatio
        ? Math.max(1, Math.round((srcW * req.targetHeight) / srcH))
        : srcW;

  const maxH = req.maxPresetDimension > 0
    ? req.maxPresetDimension
    : req.targetHeight > 0
      ? req.targetHeight
      : req.targetWidth > 0 && req.maintainAspectRatio
        ? Math.max(1, Math.round((srcH * req.targetWidth) / srcW))
        : srcH;

  if (req.resizeMode === 'fit') {
    const scale = Math.min(maxW / srcW, maxH / srcH);
    const canvasW = Math.max(1, Math.round(srcW * scale));
    const canvasH = Math.max(1, Math.round(srcH * scale));
    return { canvasW, canvasH, sx: 0, sy: 0, sw: srcW, sh: srcH, dx: 0, dy: 0, dw: canvasW, dh: canvasH };
  }

  if (req.resizeMode === 'fill') {
    const scale = Math.min(maxW / srcW, maxH / srcH);
    const dw = Math.max(1, Math.round(srcW * scale));
    const dh = Math.max(1, Math.round(srcH * scale));
    const dx = Math.round((maxW - dw) / 2);
    const dy = Math.round((maxH - dh) / 2);
    return { canvasW: maxW, canvasH: maxH, sx: 0, sy: 0, sw: srcW, sh: srcH, dx, dy, dw, dh };
  }

  if (req.resizeMode === 'crop') {
    const targetAspect = maxW / maxH;
    const srcAspect = srcW / srcH;
    let sw = srcW;
    let sh = srcH;
    let sx = 0;
    let sy = 0;
    if (srcAspect > targetAspect) {
      sw = Math.round(srcH * targetAspect);
      sx = Math.round((srcW - sw) / 2);
    } else {
      sh = Math.round(srcW / targetAspect);
      sy = Math.round((srcH - sh) / 2);
    }
    return { canvasW: maxW, canvasH: maxH, sx, sy, sw, sh, dx: 0, dy: 0, dw: maxW, dh: maxH };
  }

  // 'stretch'
  return { canvasW: maxW, canvasH: maxH, sx: 0, sy: 0, sw: srcW, sh: srcH, dx: 0, dy: 0, dw: maxW, dh: maxH };
}
