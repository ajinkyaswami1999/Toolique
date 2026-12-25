// Lazy, per-category loader for full tool records.
//
// The aggregated registry (./index.ts → toolsList) pulls every category module
// (~1 MB of FAQs, sections and how-to copy) into one chunk. Tool pages only
// need ONE record, so we resolve slug → category via the light generated
// slug map and dynamic-import only the module that owns that category.
import type { Tool, ToolFAQ } from './types';
import { TOOL_SLUG_TO_CATEGORY } from './slugMap';

export type ToolModuleKey =
  | 'civil'
  | 'finance'
  | 'dev'
  | 'media'
  | 'threed'
  | 'math'
  | 'electrical'
  | 'compliance'
  | 'utilities';

/** Which category module file owns each tool category. */
export const CATEGORY_TO_MODULE: Record<string, ToolModuleKey> = {
  architecture: 'civil',
  civil: 'civil',
  interior: 'civil',
  finance: 'finance',
  economics: 'finance',
  developer: 'dev',
  qa: 'dev',
  security: 'dev',
  web: 'dev',
  image: 'media',
  pdf: 'media',
  social: 'media',
  '3d-printing': 'threed',
  'math-studio': 'math',
  student: 'math',
  electrical: 'electrical',
  compliance: 'compliance',
  'dpdp-privacy': 'compliance',
  'rbi-financial': 'compliance',
  'uidai-aadhaar': 'compliance',
  'audit-evidence': 'compliance',
  automobile: 'utilities',
  business: 'utilities',
  datetime: 'utilities',
  health: 'utilities',
  text: 'utilities',
  unit: 'utilities',
};

export const MODULE_LOADERS: Record<ToolModuleKey, () => Promise<Tool[]>> = {
  civil: () => import('./civil').then((m) => m.civilTools),
  finance: () => import('./finance').then((m) => m.financeTools),
  dev: () => import('./dev').then((m) => m.devTools),
  media: () => import('./media').then((m) => m.mediaTools),
  threed: () => import('./threed').then((m) => m.threedTools),
  math: () => import('./math').then((m) => m.mathTools),
  electrical: () => import('./electrical').then((m) => m.electricalTools),
  compliance: () => import('./compliance').then((m) => m.complianceTools),
  utilities: () => import('./utilities').then((m) => m.utilityTools),
};

/** Category for a slug from the light index (undefined if unknown). */
export function getToolCategoryForSlug(slug: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(TOOL_SLUG_TO_CATEGORY, slug)
    ? TOOL_SLUG_TO_CATEGORY[slug]
    : undefined;
}

/** Module that should contain the given slug, if the light index knows it. */
export function getModuleKeyForSlug(slug: string): ToolModuleKey | undefined {
  const category = getToolCategoryForSlug(slug);
  return category ? CATEGORY_TO_MODULE[category] : undefined;
}

const toolCache = new Map<string, Tool | null>();

/**
 * Load the full Tool record for a slug, importing only its category module.
 * Falls back to the full registry only when the light index does not know the
 * slug (e.g. stale generated index), so behaviour matches toolsList.find().
 */
export async function loadToolBySlug(slug: string): Promise<Tool | null> {
  if (toolCache.has(slug)) return toolCache.get(slug) ?? null;

  const moduleKey = getModuleKeyForSlug(slug);
  let tool: Tool | undefined;
  if (moduleKey) {
    const list = await MODULE_LOADERS[moduleKey]();
    tool = list.find((t) => t.slug === slug);
  }
  if (!tool) {
    const { toolsList } = await import('./index');
    tool = toolsList.find((t) => t.slug === slug);
  }
  toolCache.set(slug, tool ?? null);
  return tool ?? null;
}

let extraFaqsPromise: Promise<Record<string, ToolFAQ[]>> | null = null;

/** Supplementary FAQs (large file) loaded on demand. */
export function loadAdditionalFaqs(): Promise<Record<string, ToolFAQ[]>> {
  if (!extraFaqsPromise) {
    extraFaqsPromise = import('../toolFaqs')
      .then((m) => m.additionalFaqs as Record<string, ToolFAQ[]>)
      .catch((err) => {
        extraFaqsPromise = null;
        throw err;
      });
  }
  return extraFaqsPromise;
}

/** Merge tool + supplementary FAQs, dropping empty and duplicate questions. */
export function mergeToolFaqs(base: ToolFAQ[] = [], extra: ToolFAQ[] = []): ToolFAQ[] {
  const seen = new Set<string>();
  return [...base, ...extra].filter((faq) => {
    if (!faq?.question || !faq?.answer) return false;
    const key = faq.question.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
