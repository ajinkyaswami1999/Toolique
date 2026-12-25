/**
 * Cross-reference audit: every workflow step, blog tool link, internal blog
 * link, curated "related tool" link and extra-FAQ key must resolve to a real
 * tool / canonical route. Used by scripts/build-tool-indices.ts (prebuild),
 * which fails the build on any error.
 */
import fs from 'fs';
import path from 'path';
import { toolsList } from '../../src/data/tools';
import { workflows } from '../../src/data/workflows';
import { blogArticles } from '../../src/data/blogArticles';
import { additionalFaqs } from '../../src/data/toolFaqs';
import { buildCanonicalRouteSet, buildLegacyRedirects, resolveInternalPath, toolPath } from './siteRoutes';

export interface ReferenceIssue {
  severity: 'error' | 'warning';
  where: string;
  message: string;
}

export function auditReferences(): ReferenceIssue[] {
  const issues: ReferenceIssue[] = [];
  const byId = new Map(toolsList.map((t) => [t.id, t]));
  const bySlug = new Map(toolsList.map((t) => [t.slug, t]));
  const canonical = buildCanonicalRouteSet();
  const redirects = buildLegacyRedirects();

  const checkLink = (where: string, href: string, severity: 'error' | 'warning' = 'error') => {
    if (!href.startsWith('/') || href.startsWith('//')) return;
    const resolved = resolveInternalPath(href, canonical, redirects);
    const bare = href.split(/[?#]/)[0].replace(/(.)\/+$/, '$1');
    if (resolved === null) {
      issues.push({ severity, where, message: `link ${href} does not resolve to any route` });
    } else if (resolved !== bare) {
      issues.push({ severity, where, message: `link ${href} is not canonical (use ${resolved})` });
    }
  };

  // 1. Workflow steps: id and slug must both exist and point at the same tool.
  workflows.forEach((wf) => {
    wf.steps.forEach((step, i) => {
      const where = `src/data/workflows.ts › ${wf.id} step ${i + 1}`;
      const toolById = byId.get(step.id);
      const toolBySlug = bySlug.get(step.slug);
      if (!toolById) issues.push({ severity: 'error', where, message: `unknown tool id "${step.id}"` });
      if (!toolBySlug) issues.push({ severity: 'error', where, message: `unknown tool slug "${step.slug}"` });
      if (toolById && toolBySlug && toolById !== toolBySlug) {
        issues.push({ severity: 'error', where, message: `id "${step.id}" and slug "${step.slug}" refer to different tools` });
      }
    });
  });

  // 2. Blog articles: tool link + every internal href in the article body.
  blogArticles.forEach((article) => {
    const where = `src/data/blogArticles.ts › ${article.slug}`;
    checkLink(`${where} toolLink`, article.toolLink);
    const hrefs = [...article.contentHtml.matchAll(/href=["'](\/[^"']*)["']/g)].map((m) => m[1]);
    hrefs.forEach((href) => checkLink(`${where} contentHtml`, href));
  });

  // 3. Extra FAQ keys must be tool ids.
  Object.keys(additionalFaqs).forEach((key) => {
    if (!byId.has(key)) {
      issues.push({ severity: 'error', where: 'src/data/toolFaqs.ts', message: `FAQ key "${key}" matches no tool id` });
    }
  });

  // 4. Curated related-tool links in ToolPage (read from source; the map is not exported).
  const toolPageFile = path.resolve('src/pages/ToolPage.tsx');
  if (fs.existsSync(toolPageFile)) {
    const src = fs.readFileSync(toolPageFile, 'utf8');
    for (const m of src.matchAll(/linkUrl:\s*['"](\/[^'"]*)['"]/g)) {
      checkLink('src/pages/ToolPage.tsx › related linkUrl', m[1]);
    }
  }

  // 5. Every tool must have a unique id and slug, and a canonical path.
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  toolsList.forEach((t) => {
    if (seenIds.has(t.id)) issues.push({ severity: 'error', where: 'tool registry', message: `duplicate tool id "${t.id}"` });
    if (seenSlugs.has(t.slug)) issues.push({ severity: 'error', where: 'tool registry', message: `duplicate tool slug "${t.slug}"` });
    seenIds.add(t.id);
    seenSlugs.add(t.slug);
    if (!toolPath(t)) issues.push({ severity: 'error', where: 'tool registry', message: `no canonical path for "${t.id}"` });
  });

  return issues;
}
