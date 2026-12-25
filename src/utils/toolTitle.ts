/**
 * Single source of truth for page/tool <title> and meta description text.
 * Used by the client (ToolPage + SEO component) and by the build-time shell
 * generator (scripts/generate-seo-shells.ts) so the pre-rendered HTML and the
 * hydrated page always show the same title.
 */
import type { Tool } from '../data/tools/types';

/** Brand suffix rule applied by the <SEO> component to every page title. */
export function formatPageTitle(title: string): string {
  return title.includes('Toolique') ? title : `${title} | Toolique`;
}

/** Raw tool title, before the brand suffix (what ToolPage passes to <SEO>). */
export function buildToolBaseTitle(tool: Pick<Tool, 'name' | 'metaTitle'>): string {
  return tool.metaTitle || `${tool.name} | Free Online Browser Tool`;
}

/** Final document title for a tool page, exactly as rendered in the browser tab. */
export function buildToolTitle(tool: Pick<Tool, 'name' | 'metaTitle'>): string {
  return formatPageTitle(buildToolBaseTitle(tool));
}

/** Meta description for a tool page (falls back to the short description). */
export function buildToolDescription(tool: Pick<Tool, 'metaDescription' | 'shortDescription'>): string {
  return tool.metaDescription || tool.shortDescription;
}
