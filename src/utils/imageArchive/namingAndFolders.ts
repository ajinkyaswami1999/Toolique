import { formatCompatibilityExtFromMime } from './namingHelpersInternal';
import type {
  ImageProcessingSettings,
  ImageQueueItem,
  ResolvedArchiveEntry,
  ZipArchiveSettings,
} from './types';
import { getCompatibilityWarnings, resolveEffectiveOutputMime } from './formatSupport';

function splitBaseAndExt(filename: string): { base: string; ext: string } {
  const dot = filename.lastIndexOf('.');
  if (dot <= 0) return { base: filename, ext: '' };
  return {
    base: filename.slice(0, dot),
    ext: filename.slice(dot), // includes "."
  };
}

function sanitizeSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'image'
  );
}

function formatDateStamp(ms: number): string {
  const d = new Date(ms || Date.now());
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function resolveOutputExtension(
  originalName: string,
  effectiveOutputMime: string,
  originalMime: string,
  preserveOriginal: boolean
): string {
  const { ext } = splitBaseAndExt(originalName);
  if (preserveOriginal || effectiveOutputMime === originalMime) {
    return ext || `.${formatCompatibilityExtFromMime(originalMime)}`;
  }
  return `.${formatCompatibilityExtFromMime(effectiveOutputMime)}`;
}

export function generatePatternedFilename(
  item: ImageQueueItem,
  index: number,
  totalCount: number,
  zipSettings: ZipArchiveSettings,
  effectiveOutputMime: string,
  preserveOriginal: boolean
): string {
  const { base } = splitBaseAndExt(item.name);
  const outExt = resolveOutputExtension(
    item.name,
    effectiveOutputMime,
    item.type,
    preserveOriginal
  );
  const padLen = Math.max(2, String(totalCount + zipSettings.startNumber).length);
  const numStr = String(index + zipSettings.startNumber).padStart(padLen, '0');
  const prefix = zipSettings.customPrefix.trim() || 'img';
  const suffix = zipSettings.customSuffix.trim() || 'opt';

  switch (zipSettings.namingPattern) {
    case 'numbered':
      return `${numStr}${outExt}`;
    case 'prefixed':
      return `${prefix}_${numStr}${outExt}`;
    case 'suffixed':
      return `${base}_${suffix}${outExt}`;
    case 'date_prefix':
      return `${formatDateStamp(item.lastModified)}_${numStr}_${sanitizeSlug(base)}${outExt}`;
    case 'slugified':
      return `${sanitizeSlug(base)}${outExt.toLowerCase()}`;
    case 'original':
    default:
      return `${base}${outExt}`;
  }
}

export function resolveArchiveFolderPrefix(
  item: ImageQueueItem,
  zipSettings: ZipArchiveSettings,
  outExtNoDot: string
): string {
  switch (zipSettings.folderStructure) {
    case 'preserve': {
      const rel = (item.relativePath || item.name).replace(/^\/+/, '');
      const lastSlash = rel.lastIndexOf('/');
      if (lastSlash === -1) return '';
      return rel.slice(0, lastSlash);
    }
    case 'format':
      return outExtNoDot.toLowerCase() || 'other';
    case 'date':
      return formatDateStamp(item.lastModified);
    case 'custom':
      return zipSettings.customSubfolder
        .trim()
        .replace(/^\/+|\/+$/g, '')
        .replace(/\/+/g, '/');
    case 'root':
    default:
      return '';
  }
}

/**
 * Resolves exact destination paths inside the ZIP for all selected items,
 * enforcing collision handling (`rename` -> `(1)`, `(2)`, `overwrite`, or `skip`).
 */
export function resolveArchivePlan(
  selectedItems: ImageQueueItem[],
  processingSettings: ImageProcessingSettings,
  zipSettings: ZipArchiveSettings,
  capabilities: {
    webpEncode: boolean;
    avifEncode: boolean;
    jpegEncode: boolean;
    pngEncode: boolean;
    offscreenCanvasWorker: boolean;
  }
): ResolvedArchiveEntry[] {
  const seenPaths = new Set<string>();
  const resolved: ResolvedArchiveEntry[] = [];

  for (let i = 0; i < selectedItems.length; i++) {
    const item = selectedItems[i];
    const override = item.override?.enabled ? item.override : undefined;
    const preserveOriginal = override?.preserveOriginal ?? processingSettings.preserveOriginal;
    const outputMime = resolveEffectiveOutputMime(item, processingSettings);

    const filename = generatePatternedFilename(
      item,
      i,
      selectedItems.length,
      zipSettings,
      outputMime,
      preserveOriginal
    );

    const extNoDot = filename.includes('.') ? filename.split('.').pop()! : 'img';
    const folderPrefix = resolveArchiveFolderPrefix(item, zipSettings, extNoDot);
    let candidatePath = folderPrefix ? `${folderPrefix}/${filename}` : filename;
    let hasCollisionAdjusted = false;
    let wasSkippedByCollision = false;

    if (seenPaths.has(candidatePath.toLowerCase())) {
      if (zipSettings.collisionStrategy === 'skip') {
        wasSkippedByCollision = true;
      } else if (zipSettings.collisionStrategy === 'rename') {
        const { base, ext } = splitBaseAndExt(candidatePath);
        let counter = 1;
        while (seenPaths.has(`${base}_(${counter})${ext}`.toLowerCase())) {
          counter++;
        }
        candidatePath = `${base}_(${counter})${ext}`;
        hasCollisionAdjusted = true;
        seenPaths.add(candidatePath.toLowerCase());
      } else {
        // overwrite keeps identical path
        seenPaths.add(candidatePath.toLowerCase());
      }
    } else {
      seenPaths.add(candidatePath.toLowerCase());
    }

    const warnings = getCompatibilityWarnings(item, processingSettings, capabilities);
    const finalNameOnly = candidatePath.includes('/')
      ? candidatePath.split('/').pop()!
      : candidatePath;

    resolved.push({
      item,
      targetFilename: finalNameOnly,
      archivePath: candidatePath,
      outputMime,
      hasCollisionAdjusted,
      wasSkippedByCollision,
      warnings,
    });
  }

  return resolved;
}

export interface FolderTreeNode {
  name: string;
  path: string;
  isFolder: boolean;
  sizeBytes: number;
  children: FolderTreeNode[];
}

export function buildArchiveFolderTree(entries: ResolvedArchiveEntry[], extraFiles: Array<{ path: string; size: number }> = []): FolderTreeNode[] {
  const root: FolderTreeNode[] = [];

  const insertPath = (fullPath: string, sizeBytes: number) => {
    const parts = fullPath.split('/').filter(Boolean);
    let level = root;
    let accum = '';
    parts.forEach((part, idx) => {
      accum = accum ? `${accum}/${part}` : part;
      const isFolder = idx < parts.length - 1;
      let existing = level.find((n) => n.name === part && n.isFolder === isFolder);
      if (!existing) {
        existing = {
          name: part,
          path: accum,
          isFolder,
          sizeBytes: isFolder ? 0 : sizeBytes,
          children: [],
        };
        level.push(existing);
      }
      if (isFolder) {
        existing.sizeBytes += sizeBytes;
      }
      level = existing.children;
    });
  };

  for (const e of entries) {
    if (!e.wasSkippedByCollision) {
      insertPath(e.archivePath, e.item.processedSize ?? e.item.size);
    }
  }
  for (const extra of extraFiles) {
    insertPath(extra.path, extra.size);
  }

  return root;
}

/**
 * Recursively collects Files from drag-and-drop DataTransferItemList, preserving relativePath
 * when folders are dropped directly onto the dropzone.
 */
export async function extractFilesFromDataTransfer(
  dataTransfer: DataTransfer
): Promise<Array<{ file: File; relativePath: string }>> {
  const collected: Array<{ file: File; relativePath: string }> = [];

  const readEntryRecursive = async (
    entry: FileSystemEntry,
    parentPath: string
  ): Promise<void> => {
    if (entry.isFile) {
      const fileEntry = entry as FileSystemFileEntry;
      await new Promise<void>((resolve) => {
        fileEntry.file(
          (file) => {
            const rel = parentPath ? `${parentPath}/${file.name}` : file.name;
            collected.push({ file, relativePath: rel });
            resolve();
          },
          () => resolve()
        );
      });
    } else if (entry.isDirectory) {
      const dirEntry = entry as FileSystemDirectoryEntry;
      const reader = dirEntry.createReader();
      const nextParent = parentPath ? `${parentPath}/${entry.name}` : entry.name;
      // readEntries returns chunks up to 100 entries; loop until empty array!
      const readAllChunks = async (): Promise<FileSystemEntry[]> => {
        const all: FileSystemEntry[] = [];
        let batch: FileSystemEntry[];
        do {
          batch = await new Promise<FileSystemEntry[]>((resolve) => {
            reader.readEntries(
              (entries) => resolve(entries),
              () => resolve([])
            );
          });
          all.push(...batch);
        } while (batch.length > 0);
        return all;
      };

      const children = await readAllChunks();
      for (const child of children) {
        await readEntryRecursive(child, nextParent);
      }
    }
  };

  const items = Array.from(dataTransfer.items || []);
  const hasWebkitEntries = items.some(
    (it) => typeof (it as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }).webkitGetAsEntry === 'function'
  );

  if (hasWebkitEntries && items.length > 0) {
    for (const dtItem of items) {
      if (dtItem.kind !== 'file') continue;
      const entry = dtItem.webkitGetAsEntry?.();
      if (entry) {
        await readEntryRecursive(entry, '');
      } else {
        const file = dtItem.getAsFile();
        if (file) {
          collected.push({ file, relativePath: file.name });
        }
      }
    }
    return collected;
  }

  for (const file of Array.from(dataTransfer.files || [])) {
    const webkitRel = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
    collected.push({
      file,
      relativePath: webkitRel && webkitRel.length > 0 ? webkitRel : file.name,
    });
  }

  return collected;
}
