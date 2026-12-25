import { describe, it, expect } from 'vitest';
import { toolsList } from './index';
import { civilTools } from './civil';
import { financeTools } from './finance';
import { devTools } from './dev';
import { mediaTools } from './media';
import { threedTools } from './threed';
import { mathTools } from './math';
import { electricalTools } from './electrical';
import { complianceTools } from './compliance';
import { utilityTools } from './utilities';
import { TOOL_SLUG_TO_CATEGORY } from './slugMap';
import {
  CATEGORY_TO_MODULE,
  getModuleKeyForSlug,
  loadToolBySlug,
  mergeToolFaqs,
  type ToolModuleKey,
} from './loadTool';
import type { Tool } from './types';

const modules: Record<ToolModuleKey, Tool[]> = {
  civil: civilTools,
  finance: financeTools,
  dev: devTools,
  media: mediaTools,
  threed: threedTools,
  math: mathTools,
  electrical: electricalTools,
  compliance: complianceTools,
  utilities: utilityTools,
};

describe('loadTool category → module mapping', () => {
  it('maps every tool category to the module that actually contains it', () => {
    for (const [key, list] of Object.entries(modules)) {
      for (const tool of list) {
        expect(CATEGORY_TO_MODULE[tool.category], `${tool.slug} (${tool.category})`).toBe(key);
      }
    }
  });

  it('has a module for every category in the generated slug map', () => {
    for (const category of new Set(Object.values(TOOL_SLUG_TO_CATEGORY))) {
      expect(CATEGORY_TO_MODULE[category], category).toBeDefined();
    }
  });

  it('resolves the same record as toolsList.find for every registered slug', async () => {
    for (const tool of toolsList) {
      const loaded = await loadToolBySlug(tool.slug);
      expect(loaded?.id).toBe(tool.id);
    }
  });

  it('returns null for unknown slugs', async () => {
    expect(getModuleKeyForSlug('definitely-not-a-tool')).toBeUndefined();
    expect(await loadToolBySlug('definitely-not-a-tool')).toBeNull();
  });
});

describe('mergeToolFaqs', () => {
  it('drops empty and case-insensitive duplicate questions, keeping first', () => {
    const merged = mergeToolFaqs(
      [{ question: 'What is X?', answer: 'A' }, { question: '', answer: 'none' }],
      [{ question: ' what is x? ', answer: 'B' }, { question: 'Why?', answer: 'C' }],
    );
    expect(merged).toEqual([
      { question: 'What is X?', answer: 'A' },
      { question: 'Why?', answer: 'C' },
    ]);
  });
});
