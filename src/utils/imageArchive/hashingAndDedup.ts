import type { DuplicateGroup, ImageQueueItem } from './types';

/**
 * Computes exact SHA-256 hex digest using Web Crypto API (client-side only).
 */
export async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    const view = new Uint8Array(digest);
    return Array.from(view, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Deterministic fallback FNV-1a-like signature for environments without subtle crypto
  const bytes = new Uint8Array(buffer);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < bytes.length; i++) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= bytes[i] + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Computes a 64-bit Difference Hash (dHash) returned as a 16-char hex string
 * from an RGBA buffer of size 9x8 (9 columns, 8 rows).
 */
export function computeDHashFromGrayscale9x8(luma9x8: Uint8Array | number[]): string {
  if (luma9x8.length < 72) return '';
  let hex = '';
  let nibble = 0;
  let bitCount = 0;

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const idx = y * 9 + x;
      const bit = luma9x8[idx] > luma9x8[idx + 1] ? 1 : 0;
      nibble = (nibble << 1) | bit;
      bitCount++;
      if (bitCount === 4) {
        hex += nibble.toString(16);
        nibble = 0;
        bitCount = 0;
      }
    }
  }
  return hex;
}

export function computeDHashFromImage(img: HTMLImageElement): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 9;
    canvas.height = 8;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return '';
    ctx.drawImage(img, 0, 0, 9, 8);
    const rgba = ctx.getImageData(0, 0, 9, 8).data;
    const gray = new Uint8Array(72);
    for (let i = 0; i < 72; i++) {
      const p = i * 4;
      gray[i] = Math.round(0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]);
    }
    return computeDHashFromGrayscale9x8(gray);
  } catch {
    return '';
  }
}

export function hammingDistanceHex(hexA: string, hexB: string): number {
  if (!hexA || !hexB || hexA.length !== hexB.length) return 64;
  let distance = 0;
  for (let i = 0; i < hexA.length; i++) {
    const xor = parseInt(hexA[i], 16) ^ parseInt(hexB[i], 16);
    // Popcount 4-bit value
    distance += ((xor & 1) + ((xor >> 1) & 1) + ((xor >> 2) & 1) + ((xor >> 3) & 1));
  }
  return distance;
}

/**
 * Finds exact SHA-256 duplicate groups and optional perceptual similarity groups.
 */
export function findDuplicateAndSimilarGroups(
  items: ImageQueueItem[],
  includeSimilar = false,
  similarityMaxDistance = 5
): {
  exactGroups: DuplicateGroup[];
  similarGroups: DuplicateGroup[];
  duplicateIds: Set<string>;
  similarIds: Set<string>;
} {
  const bySha = new Map<string, string[]>();
  for (const item of items) {
    if (!item.sha256) continue;
    const arr = bySha.get(item.sha256) || [];
    arr.push(item.id);
    bySha.set(item.sha256, arr);
  }

  const exactGroups: DuplicateGroup[] = [];
  const duplicateIds = new Set<string>();
  for (const [hash, ids] of bySha.entries()) {
    if (ids.length > 1) {
      exactGroups.push({ hash, kind: 'exact-sha256', itemIds: ids });
      ids.slice(1).forEach((id) => duplicateIds.add(id));
    }
  }

  const similarGroups: DuplicateGroup[] = [];
  const similarIds = new Set<string>();

  if (includeSimilar) {
    const visited = new Set<string>();
    const hashed = items.filter((it) => it.dHash && it.dHash.length === 16);

    for (let i = 0; i < hashed.length; i++) {
      const anchor = hashed[i];
      if (visited.has(anchor.id)) continue;
      const groupIds = [anchor.id];

      for (let j = i + 1; j < hashed.length; j++) {
        const cand = hashed[j];
        if (visited.has(cand.id)) continue;
        // Skip already identical sha256 pairs so groups don't overlap redundantly
        if (anchor.sha256 && anchor.sha256 === cand.sha256) continue;
        const dist = hammingDistanceHex(anchor.dHash!, cand.dHash!);
        if (dist <= similarityMaxDistance) {
          groupIds.push(cand.id);
          visited.add(cand.id);
        }
      }

      if (groupIds.length > 1) {
        visited.add(anchor.id);
        similarGroups.push({
          hash: anchor.dHash!,
          kind: 'similar-dhash',
          itemIds: groupIds,
        });
        groupIds.slice(1).forEach((id) => similarIds.add(id));
      }
    }
  }

  return { exactGroups, similarGroups, duplicateIds, similarIds };
}
