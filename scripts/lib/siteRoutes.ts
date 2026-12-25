/**
 * Shared route knowledge for the build-time SEO pipeline (indices, redirects,
 * shells, sitemap, audits). Everything here is derived from the tool registry
 * and the shared canonical helpers in src/utils/canonicalRouting.ts so the
 * scripts and the client can never disagree about a URL.
 */
import { toolsList } from '../../src/data/tools';
import type { Tool } from '../../src/data/tools';
import { categories } from '../../src/data/categories';
import { academyCategories } from '../../src/features/academy/data/categories';
import { sqlQuestions } from '../../src/features/academy/data/questions/sql';
import { pythonQuestions } from '../../src/features/academy/data/questions/python';
import { javascriptQuestions } from '../../src/features/academy/data/questions/javascript';
import { reactQuestions } from '../../src/features/academy/data/questions/react';
import { qaQuestions } from '../../src/features/academy/data/questions/qa';
import { getToolCanonicalPath, getCategoryCanonicalPath } from '../../src/utils/canonicalRouting';

export const SITE_ORIGIN = 'https://www.toolique.in';

/** Absolute URL for a site path ('' or '/' is the homepage). */
export function absoluteUrl(routePath: string): string {
  const clean = routePath.replace(/^\/+|\/+$/g, '');
  return clean === '' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}/${clean}`;
}

/** Canonical path for a tool, always with a leading slash. */
export function toolPath(tool: Pick<Tool, 'category' | 'slug'>): string {
  return getToolCanonicalPath(tool.category, tool.slug);
}

export { getToolCanonicalPath, getCategoryCanonicalPath };

/**
 * Top-level static / hub pages that get a pre-rendered shell. Must match the
 * `staticPages` list in scripts/generate-seo-shells.ts (the generator asserts
 * this) and the routes in src/routes/AppRoutes.tsx.
 */
export const STATIC_PAGE_PATHS = [
  '404', 'about', 'why-toolique', 'contact', 'privacy-policy', 'terms-conditions', 'disclaimer', 'status',
  'finance', 'math-studio', '3d-printing-tools', 'calculators', 'architecture', 'developer', 'qa', 'economics',
  'pdf', 'compliance', 'about-founder', 'academy', 'academy/bookmarks', 'academy/learn', 'academy/playgrounds',
  'ai', 'playground', 'blog', 'dashboard', 'tools', 'workflows',
] as const;

/** Thin, personal or utility pages that render but should not be in the sitemap. */
export const SITEMAP_EXCLUDED_PATHS = new Set<string>(['404', 'dashboard', 'academy/bookmarks', 'status']);

export const academyQuestions = [
  ...sqlQuestions,
  ...pythonQuestions,
  ...javascriptQuestions,
  ...reactQuestions,
  ...qaQuestions,
];

export type AcademyQuestion = (typeof academyQuestions)[number];

/** Track id for a question, derived from its id prefix (same rule the shells always used). */
export function academyTrackId(q: Pick<AcademyQuestion, 'id'>): string {
  if (q.id.startsWith('sql')) return 'sql';
  if (q.id.startsWith('py')) return 'python';
  if (q.id.startsWith('js')) return 'javascript';
  if (q.id.startsWith('react')) return 'react';
  return 'qa';
}

export function academyQuestionPath(q: Pick<AcademyQuestion, 'id' | 'slug'>): string {
  return `/academy/${academyTrackId(q)}/question/${q.slug}`;
}

export function academyTrackQuestionCount(trackId: string): number {
  return academyQuestions.filter((q) => academyTrackId(q) === trackId).length;
}

/**
 * Category landing pages under /tools/<id>. A category whose canonical hub is
 * a dedicated page (e.g. /finance, /developer, /pdf) is a duplicate of that hub;
 * only categories without a dedicated hub (they fall back to /calculators)
 * are treated as their own canonical landing page.
 */
const DEDICATED_HUB_FOR_CATEGORY: Record<string, string> = {
  'math-studio': '/math-studio',
};

export function categoryLandingCanonicalPath(categoryId: string): string {
  if (DEDICATED_HUB_FOR_CATEGORY[categoryId]) return DEDICATED_HUB_FOR_CATEGORY[categoryId];
  const hub = getCategoryCanonicalPath(categoryId);
  return hub === '/calculators' ? `/tools/${categoryId}` : hub;
}

export function toolCountByCategory(categoryId: string): number {
  return toolsList.filter((t) => t.category === categoryId).length;
}

/** Every canonical, indexable-or-not route that has a generated shell. */
export function buildCanonicalRouteSet(): Set<string> {
  const routes = new Set<string>(['/']);
  STATIC_PAGE_PATHS.forEach((p) => routes.add(`/${p}`));
  toolsList.forEach((t) => routes.add(toolPath(t)));
  categories.forEach((c) => routes.add(`/tools/${c.id}`));
  academyCategories.forEach((c) => routes.add(`/academy/${c.id}`));
  academyQuestions.forEach((q) => routes.add(academyQuestionPath(q)));
  return routes;
}

/** Static files that live at the site root and are valid link targets. */
export const STATIC_FILE_PATHS = new Set<string>(['/sitemap.xml', '/robots.txt', '/llms.txt', '/llms-full.txt']);

export interface LegacyRedirect {
  source: string;
  destination: string;
}

/**
 * Hand-maintained aliases (old hub names, renamed tools, client-side
 * <Navigate> aliases from AppRoutes). Exact paths only; wildcards are listed
 * separately and always come last.
 */
const STATIC_ALIASES: LegacyRedirect[] = [
  // Old hub names
  { source: '/civil', destination: '/architecture' },
  { source: '/architecture-tools', destination: '/architecture' },
  { source: '/qa-tools', destination: '/qa' },
  { source: '/finance-tools', destination: '/finance' },
  { source: '/developer-tools', destination: '/developer' },
  { source: '/economics-tools', destination: '/economics' },
  { source: '/project-workflows', destination: '/workflows' },
  { source: '/pdf-tools', destination: '/pdf' },
  { source: '/3d-printing', destination: '/3d-printing-tools' },
  { source: '/3d-print-studio', destination: '/3d-printing-tools' },
  // Speed test vanity URLs
  { source: '/internet-speed-test', destination: '/developer/internet-speed-test' },
  { source: '/speedtest', destination: '/developer/internet-speed-test' },
  { source: '/speed-test', destination: '/developer/internet-speed-test' },
  // Renamed / merged tools
  { source: '/3d-printing/image-to-filament-art-maker', destination: '/3d-printing-tools/filament-art-maker' },
  { source: '/tools/image-to-filament-art-maker', destination: '/3d-printing-tools/filament-art-maker' },
  { source: '/developer/biometric-device-tester', destination: '/compliance/biometric-device-tester' },
  { source: '/calculators/vehicle-depreciation-calculator', destination: '/calculators/car-depreciation-calculator' },
  { source: '/automobile/vehicle-depreciation-calculator', destination: '/calculators/car-depreciation-calculator' },
  { source: '/automobile/car-depreciation-calculator', destination: '/calculators/car-depreciation-calculator' },
  { source: '/calculators/image-compressor', destination: '/calculators/image-studio' },
  { source: '/calculators/image-cropper', destination: '/calculators/image-studio' },
  { source: '/calculators/image-resizer', destination: '/calculators/image-studio' },
  { source: '/image/image-studio', destination: '/calculators/image-studio' },
  { source: '/image/image-compressor', destination: '/calculators/image-studio' },
  { source: '/image/image-cropper', destination: '/calculators/image-studio' },
  { source: '/image/image-resizer', destination: '/calculators/image-studio' },
  { source: '/tools/image-compressor', destination: '/calculators/image-studio' },
  { source: '/tools/image-cropper', destination: '/calculators/image-studio' },
  { source: '/tools/image-resizer', destination: '/calculators/image-studio' },
  { source: '/developer/javascript-minifier', destination: '/developer/js-minifier' },
  { source: '/web/js-minifier', destination: '/developer/js-minifier' },
  { source: '/developer/stylesheet-minifier', destination: '/developer/css-minifier' },
  { source: '/web/css-minifier', destination: '/developer/css-minifier' },
  { source: '/web/robots-txt-generator', destination: '/developer/robots-txt-generator' },
  { source: '/seo/robots-txt-generator', destination: '/developer/robots-txt-generator' },
  { source: '/developer/robots-generator', destination: '/developer/robots-txt-generator' },
];

/** Prefix aliases whose slug maps 1:1 onto a canonical prefix. Always emitted last. */
export const WILDCARD_ALIASES: LegacyRedirect[] = [
  { source: '/3d-printing/:slug', destination: '/3d-printing-tools/:slug' },
  { source: '/3d-print-studio/:slug', destination: '/3d-printing-tools/:slug' },
  { source: '/pdf-tools/:slug', destination: '/pdf/:slug' },
  { source: '/math-studio/:slug', destination: '/calculators/:slug' },
  { source: '/finance/:slug', destination: '/calculators/:slug' },
];

/**
 * Exact legacy redirects generated from the registry:
 *  - /tool/<slug>  -> canonical (every tool; the old wildcard sent ~2/3 of them to /calculators)
 *  - /tools/<slug> -> canonical (unless the slug is a category id)
 *  - /calculators/<slug> -> canonical (tools whose canonical prefix is not /calculators)
 * followed by STATIC_ALIASES. Throws on conflicting duplicates or loops.
 */
export function buildLegacyRedirects(): LegacyRedirect[] {
  const categoryIds = new Set(categories.map((c) => c.id));
  const canonical = buildCanonicalRouteSet();
  const bySource = new Map<string, string>();
  const ordered: LegacyRedirect[] = [];

  const add = (source: string, destination: string) => {
    if (source === destination) return;
    const existing = bySource.get(source);
    if (existing !== undefined) {
      if (existing !== destination) {
        throw new Error(`Conflicting legacy redirect for ${source}: ${existing} vs ${destination}`);
      }
      return;
    }
    if (canonical.has(source)) {
      throw new Error(`Legacy redirect source ${source} is itself a canonical route`);
    }
    bySource.set(source, destination);
    ordered.push({ source, destination });
  };

  STATIC_ALIASES.forEach((r) => add(r.source, r.destination));
  toolsList.forEach((t) => {
    const dest = toolPath(t);
    add(`/tool/${t.slug}`, dest);
    if (!categoryIds.has(t.slug)) add(`/tools/${t.slug}`, dest);
    if (dest !== `/calculators/${t.slug}`) add(`/calculators/${t.slug}`, dest);
  });

  // Every destination must be a real canonical route.
  ordered.forEach((r) => {
    if (!canonical.has(r.destination)) {
      throw new Error(`Legacy redirect ${r.source} points to unknown route ${r.destination}`);
    }
  });

  return [...ordered, ...WILDCARD_ALIASES];
}

/**
 * Resolve an internal path to its canonical form: returns the path itself if
 * canonical, the redirect target if it is a known legacy alias, or null if
 * it resolves to nothing (a broken link).
 */
export function resolveInternalPath(
  rawPath: string,
  canonical: Set<string> = buildCanonicalRouteSet(),
  redirects: LegacyRedirect[] = buildLegacyRedirects()
): string | null {
  const pathOnly = rawPath.split(/[?#]/)[0];
  const p = pathOnly === '/' ? '/' : pathOnly.replace(/\/+$/, '');
  if (canonical.has(p) || STATIC_FILE_PATHS.has(p)) return p;
  for (const r of redirects) {
    if (!r.source.includes(':')) {
      if (r.source === p) return canonical.has(r.destination) ? r.destination : null;
      continue;
    }
    const prefix = r.source.replace(/:slug$/, '');
    if (p.startsWith(prefix) && !p.slice(prefix.length).includes('/')) {
      const dest = r.destination.replace(':slug', p.slice(prefix.length));
      return canonical.has(dest) ? dest : null;
    }
  }
  return null;
}
