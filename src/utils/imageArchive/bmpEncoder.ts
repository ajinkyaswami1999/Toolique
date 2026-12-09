/**
 * Pure client-side 24-bit uncompressed Windows BMP encoder from RGBA ImageData.
 * Enables true `image/bmp` output even on browsers where canvas.toBlob('image/bmp') falls back to PNG.
 */
export function encodeRgbaToBmpBlob(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): Blob {
  const rowSizeUnpadded = width * 3;
  const rowPadding = (4 - (rowSizeUnpadded % 4)) % 4;
  const rowStride = rowSizeUnpadded + rowPadding;
  const pixelArraySize = rowStride * height;
  const headerSize = 54;
  const fileSize = headerSize + pixelArraySize;

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // BITMAPFILEHEADER (14 bytes)
  view.setUint8(0, 0x42); // 'B'
  view.setUint8(1, 0x4d); // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint16(6, 0, true);
  view.setUint16(8, 0, true);
  view.setUint32(10, headerSize, true);

  // BITMAPINFOHEADER (40 bytes)
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true); // positive = bottom-up
  view.setUint16(26, 1, true); // planes
  view.setUint16(28, 24, true); // bpp
  view.setUint32(30, 0, true); // BI_RGB
  view.setUint32(34, pixelArraySize, true);
  view.setInt32(38, 2835, true); // 72 DPI
  view.setInt32(42, 2835, true);
  view.setUint32(46, 0, true);
  view.setUint32(50, 0, true);

  let destOffset = headerSize;
  for (let y = height - 1; y >= 0; y--) {
    const srcRow = y * width * 4;
    for (let x = 0; x < width; x++) {
      const p = srcRow + x * 4;
      bytes[destOffset++] = rgba[p + 2]; // B
      bytes[destOffset++] = rgba[p + 1]; // G
      bytes[destOffset++] = rgba[p]; // R
    }
    for (let pad = 0; pad < rowPadding; pad++) {
      bytes[destOffset++] = 0;
    }
  }

  return new Blob([buffer], { type: 'image/bmp' });
}
