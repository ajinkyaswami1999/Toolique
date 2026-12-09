export function formatCompatibilityExtFromMime(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
    case 'image/jpg':
      return 'jpg';
    case 'image/webp':
      return 'webp';
    case 'image/png':
      return 'png';
    case 'image/avif':
      return 'avif';
    case 'image/gif':
      return 'gif';
    case 'image/bmp':
      return 'bmp';
    case 'image/tiff':
      return 'tif';
    case 'image/svg+xml':
      return 'svg';
    case 'image/x-icon':
      return 'ico';
    default:
      return 'png';
  }
}
