/** SHA-256 of zero bytes (an empty file or empty string). */
export const EMPTY_SHA256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

export async function sha256Hex(data: ArrayBuffer | Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', data as BufferSource);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export type HashStatus = 'missing' | 'invalid' | 'empty_input' | 'ok';

/** Classify a user-supplied SHA-256 value so placeholders are never shown as real hashes. */
export function classifySha256(value: string): HashStatus {
  const v = value.trim().toLowerCase();
  if (!v) return 'missing';
  if (!/^[0-9a-f]{64}$/.test(v)) return 'invalid';
  if (v === EMPTY_SHA256) return 'empty_input';
  return 'ok';
}

export function describeSha256(value: string): string {
  switch (classifySha256(value)) {
    case 'missing':
      return 'NOT COMPUTED';
    case 'invalid':
      return `${value.trim()} [not a valid SHA-256 value]`;
    case 'empty_input':
      return `${value.trim()} [WARNING: hash of EMPTY input - not evidence]`;
    default:
      return value.trim().toLowerCase();
  }
}
