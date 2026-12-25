/**
 * Prebuild step (runs before `tsc -b && vite build`, see package.json "prebuild").
 *
 * 1. Generates the lightweight tool indices consumed by the client bundle
 *    (slugMap, searchIndex, heroTools, homeTools).
 * 2. Fails if TOOL_COUNT_FLOOR in src/data/siteStats.ts overstates the registry.
 * 3. Fails if any workflow / blog / related-link / FAQ reference is broken.
 */
import fs from 'fs';
import { toolsList } from '../src/data/tools';
import { TOOL_COUNT_FLOOR, TOOL_COUNT_LABEL } from '../src/data/siteStats';
import { auditReferences } from './lib/referenceAudit';

let failed = false;

// ---------------------------------------------------------------------------
// 1. Indices
// ---------------------------------------------------------------------------
const slugMap: Record<string, string> = {};
const searchTools = toolsList.map(t => {
  slugMap[t.slug] = t.category;
  return {
    id: t.id,
    name: t.name,
    category: t.category,
    slug: t.slug,
    icon: t.icon,
    shortDescription: t.shortDescription,
    keywords: t.keywords || []
  };
});

const heroTools = toolsList.slice(0, 72).map(t => ({
  id: t.id,
  name: t.name,
  category: t.category
}));

/** Write only when content changed, so incremental tooling isn't invalidated needlessly. */
function writeIfChanged(file: string, content: string) {
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === content) return;
  fs.writeFileSync(file, content, 'utf8');
}

const slugMapContent = `// Auto-generated lightweight tool slug to category map for O(1) routing
export const TOOL_SLUG_TO_CATEGORY: Record<string, string> = ${JSON.stringify(slugMap, null, 2)};
`;
writeIfChanged('src/data/tools/slugMap.ts', slugMapContent);

const searchIndexContent = `// Auto-generated lightweight search index (~30 KB vs 1.16 MB full tools list)
export interface SearchToolItem {
  id: string;
  name: string;
  category: string;
  slug: string;
  icon: string;
  shortDescription: string;
  keywords: string[];
}

export const searchTools: SearchToolItem[] = ${JSON.stringify(searchTools, null, 2)};
`;
writeIfChanged('src/data/tools/searchIndex.ts', searchIndexContent);

const heroToolsContent = `// Auto-generated lightweight marquee tools list for decorative backgrounds (~2 KB)
export interface HeroMarqueeTool {
  id: string;
  name: string;
  category: string;
}

export const HERO_MARQUEE_TOOLS: HeroMarqueeTool[] = ${JSON.stringify(heroTools, null, 2)};
`;
writeIfChanged('src/data/tools/heroTools.ts', heroToolsContent);

const HOME_FEATURED_IDS = new Set([
  // Trending
  'BuildingFeasibilityChecker',
  'GSTCalculator',
  'SIPCalculator',
  'SQLFormatter',
  'JSONFormatter',
  'ApiTester',
  'ConstructionCostCalculator',
  'DerivativeCalculator',
  // Dev
  'JSONCompare',
  'JWTDecoder',
  'SQLMinifier',
  'TimestampConverter',
  'CronGenerator',
  'HashGenerator',
  // Finance
  'IncomeTaxCalculator',
  'InHandSalaryCalculator',
  'EMICalculator',
  'PPFCalculator',
  'FDCalculator',
  'TDSCalculator',
  // Civil
  'ConcreteCalculator',
  'PlotAreaCalculator',
  'FARFSICalculator',
  'CarpetAreaCalculator',
  'CementCalculator',
  'PlasterCalculator',
  // Spotlight workflow launch tools
  'RoomAreaCalculator',
  'RCCCalculator',
]);

const HOME_POPULAR_SLUGS = new Set([
  'car-depreciation-calculator',
  'boq-calculator',
  'biometric-device-tester',
  'rcc-calculator',
  'images-to-zip',
  'far-fsi-calculator',
]);

const knownIds = new Set(toolsList.map(t => t.id));
const knownSlugs = new Set(toolsList.map(t => t.slug));
for (const id of HOME_FEATURED_IDS) {
  if (!knownIds.has(id)) {
    console.error(`✖ HOME_FEATURED_IDS references unknown tool id "${id}"`);
    failed = true;
  }
}
for (const slug of HOME_POPULAR_SLUGS) {
  if (!knownSlugs.has(slug)) {
    console.error(`✖ HOME_POPULAR_SLUGS references unknown tool slug "${slug}"`);
    failed = true;
  }
}

const homeTools = searchTools
  .filter((t) => HOME_FEATURED_IDS.has(t.id) || HOME_POPULAR_SLUGS.has(t.slug))
  .map((t) => ({
    ...t,
    keywords: t.keywords.slice(0, 3),
  }));

const homeToolsContent = `// Auto-generated lightweight subset of tools rendered on Home (~10 KB vs 198 KB searchIndex)
import type { SearchToolItem } from './searchIndex';

export const homeTools: SearchToolItem[] = ${JSON.stringify(homeTools, null, 2)};
`;
writeIfChanged('src/data/tools/homeTools.ts', homeToolsContent);

console.log('Generated slugMap, searchIndex, heroTools, and homeTools.');
console.log('Total tools mapped:', Object.keys(slugMap).length);
console.log('Home subset tools:', homeTools.length);

// ---------------------------------------------------------------------------
// 2. Public tool-count claim must not exceed the real registry size
// ---------------------------------------------------------------------------
if (TOOL_COUNT_FLOOR > toolsList.length) {
  console.error(
    `✖ TOOL_COUNT_FLOOR (${TOOL_COUNT_FLOOR}, shown as "${TOOL_COUNT_LABEL}") exceeds the real registry count (${toolsList.length}). ` +
    'Lower it in src/data/siteStats.ts.'
  );
  failed = true;
} else {
  console.log(`Tool count claim "${TOOL_COUNT_LABEL}" OK (registry has ${toolsList.length}).`);
}

// ---------------------------------------------------------------------------
// 3. Cross-reference audit
// ---------------------------------------------------------------------------
const issues = auditReferences();
issues.forEach((i) => {
  const line = `${i.severity === 'error' ? '✖' : '⚠'} ${i.where}: ${i.message}`;
  if (i.severity === 'error') console.error(line);
  else console.warn(line);
});
const errorCount = issues.filter((i) => i.severity === 'error').length;
if (errorCount > 0) {
  console.error(`✖ ${errorCount} broken tool reference(s).`);
  failed = true;
} else {
  console.log(`Reference audit OK (${issues.length} warning(s)).`);
}

if (failed) process.exit(1);
