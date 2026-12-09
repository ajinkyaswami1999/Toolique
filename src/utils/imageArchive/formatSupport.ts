import type {
  FormatCapabilities,
  ImageProcessingSettings,
  ImageQueueItem,
  SupportedOutputFormat,
} from './types';

const IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'avif',
  'gif',
  'bmp',
  'tif',
  'tiff',
  'svg',
  'ico',
  'heic',
  'heif',
]);

export function extractExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function isSupportedImageExtension(filename: string, mimeType = ''): boolean {
  const ext = extractExtension(filename);
  if (IMAGE_EXTENSIONS.has(ext)) return true;
  return mimeType.toLowerCase().startsWith('image/');
}

export function inferMimeFromFilename(filename: string, declaredMime = ''): string {
  if (declaredMime && declaredMime.startsWith('image/')) {
    if (declaredMime === 'image/jpg') return 'image/jpeg';
    return declaredMime;
  }
  const ext = extractExtension(filename);
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'avif':
      return 'image/avif';
    case 'gif':
      return 'image/gif';
    case 'bmp':
      return 'image/bmp';
    case 'tif':
    case 'tiff':
      return 'image/tiff';
    case 'svg':
      return 'image/svg+xml';
    case 'ico':
      return 'image/x-icon';
    case 'heic':
      return 'image/heic';
    case 'heif':
      return 'image/heif';
    default:
      return declaredMime || 'application/octet-stream';
  }
}

let cachedCaps: FormatCapabilities | null = null;

function checkCanvasMimeEncode(mime: string): boolean {
  if (typeof document === 'undefined') return mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/webp';
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    const dataUrl = canvas.toDataURL(mime, 0.8);
    return dataUrl.startsWith(`data:${mime}`);
  } catch {
    return false;
  }
}

export function detectFormatCapabilities(): FormatCapabilities {
  if (cachedCaps) return cachedCaps;
  cachedCaps = {
    webpEncode: checkCanvasMimeEncode('image/webp'),
    avifEncode: checkCanvasMimeEncode('image/avif'),
    jpegEncode: checkCanvasMimeEncode('image/jpeg'),
    pngEncode: checkCanvasMimeEncode('image/png'),
    offscreenCanvasWorker:
      typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined',
  };
  return cachedCaps;
}

export function formatSupportsTransparency(mime: string): boolean {
  return (
    mime === 'image/png' ||
    mime === 'image/webp' ||
    mime === 'image/avif' ||
    mime === 'image/gif' ||
    mime === 'image/svg+xml'
  );
}

/**
 * Inspects GIF header and blocks for multiple graphic control extensions (animated frames).
 * Reads at most the first 256 KB to remain fast even for multi-MB GIFs.
 */
export function detectAnimatedGifBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 14) return false;
  // GIF87a or GIF89a
  const sig = String.fromCharCode(...bytes.slice(0, 6));
  if (sig !== 'GIF87a' && sig !== 'GIF89a') return false;

  // Scan for Netscape 2.0 application extension or >= 2 Graphic Control Extension blocks (0x21 0xF9 0x04)
  let gceCount = 0;
  for (let i = 6; i < bytes.length - 4; i++) {
    if (bytes[i] === 0x21 && bytes[i + 1] === 0xf9 && bytes[i + 2] === 0x04) {
      gceCount++;
      if (gceCount >= 2) return true;
    }
    // NETSCAPE2.0 signature
    if (
      bytes[i] === 0x4e &&
      bytes[i + 1] === 0x45 &&
      bytes[i + 2] === 0x54 &&
      bytes[i + 3] === 0x53 &&
      bytes[i + 4] === 0x43 &&
      bytes[i + 5] === 0x41
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Detects whether a JPEG file likely contains EXIF (APP1 0xFF 0xE1) metadata markers.
 */
export function detectExifMarkerBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  // JPEG SOI marker: FF D8
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset + 4 < bytes.length) {
      if (bytes[offset] !== 0xff) break;
      const marker = bytes[offset + 1];
      if (marker === 0xe1) {
        // APP1 (Exif or XMP)
        return true;
      }
      if (marker === 0xda || marker === 0xd9) break; // SOS or EOI
      const segLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
      if (segLen < 2) break;
      offset += 2 + segLen;
    }
  }
  // PNG eXIf chunk
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    const textSlice = new TextDecoder('latin1').decode(bytes.slice(0, Math.min(bytes.length, 65536)));
    return textSlice.includes('eXIf') || textSlice.includes('tEXt');
  }
  return false;
}

/**
 * Inspects a sampled canvas grid to detect whether an image contains non-opaque pixels (alpha < 255).
 */
export function detectAlphaTransparencyFromImage(img: HTMLImageElement): boolean {
  try {
    const w = Math.min(64, img.naturalWidth || 1);
    const h = Math.min(64, img.naturalHeight || 1);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 250) return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function resolveEffectiveOutputMime(
  item: ImageQueueItem,
  settings: ImageProcessingSettings
): string {
  const override = item.override?.enabled ? item.override : undefined;
  const preserveOriginal = override?.preserveOriginal ?? settings.preserveOriginal;
  if (preserveOriginal) return item.type;

  const targetFmt: SupportedOutputFormat = override?.convertFormat ?? settings.convertFormat;
  if (targetFmt === 'original') return item.type;
  return targetFmt;
}

export function getCompatibilityWarnings(
  item: ImageQueueItem,
  settings: ImageProcessingSettings,
  capabilities: FormatCapabilities
): string[] {
  const warnings: string[] = [];
  const override = item.override?.enabled ? item.override : undefined;
  const preserveOriginal = override?.preserveOriginal ?? settings.preserveOriginal;
  if (!item.isValidImage) {
    warnings.push(item.validationError || 'Unreadable or non-browser-decodable image');
    return warnings;
  }
  if (preserveOriginal) return warnings;

  const outMime = resolveEffectiveOutputMime(item, settings);
  const willReencode =
    outMime !== item.type ||
    (override?.resizeMode ?? settings.resizeMode) !== 'none' ||
    settings.maxPresetDimension > 0 ||
    settings.stripExifAndGps ||
    (override?.maxFileSizeKB ?? settings.maxFileSizeKB) > 0;

  if (item.isAnimatedGif && willReencode && outMime !== 'image/gif') {
    warnings.push(
      'Animated GIF: re-encoding in canvas outputs only the first frame. Enable "Preserve Original" to keep animation intact.'
    );
  } else if (item.isAnimatedGif && willReencode) {
    warnings.push('Animated GIF: browser canvas cannot encode animated GIF frames; first frame will be exported as static PNG fallback unless "Preserve Original" is checked.');
  }

  if (item.hasTransparency && willReencode && !formatSupportsTransparency(outMime)) {
    warnings.push(
      `Transparency will be flattened against ${settings.backgroundColor} when saving as ${outMime.replace('image/', '').toUpperCase()}.`
    );
  }

  if (outMime === 'image/avif' && !capabilities.avifEncode) {
    warnings.push('Browser AVIF canvas encoder unavailable; automatically falls back to WebP/PNG.');
  }

  if (item.type === 'image/tiff' && !item.width) {
    warnings.push(
      'TIFF files are preserved as raw bytes inside ZIP because Chromium/Chrome canvas cannot natively decode TIFF.'
    );
  }

  return warnings;
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const dm = Math.max(0, decimals);
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
