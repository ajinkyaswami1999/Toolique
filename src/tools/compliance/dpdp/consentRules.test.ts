import { describe, it, expect } from 'vitest';
import { resolveNoticeLanguage, EIGHTH_SCHEDULE_COUNT } from './consentRules';

describe('notice language', () => {
  it('has 22 Eighth Schedule languages', () => {
    expect(EIGHTH_SCHEDULE_COUNT).toBe(22);
  });
  it('accepts English and scheduled languages', () => {
    expect(resolveNoticeLanguage('en-IN')).toBe('English');
    expect(resolveNoticeLanguage('hi-IN')).toBe('Hindi');
    expect(resolveNoticeLanguage('sat')).toBe('Santali');
    expect(resolveNoticeLanguage('Tamil')).toBe('Tamil');
    expect(resolveNoticeLanguage('oriya')).toBe('Odia');
  });
  it('rejects other languages', () => {
    expect(resolveNoticeLanguage('fr-FR')).toBeNull();
    expect(resolveNoticeLanguage('tulu')).toBeNull();
    expect(resolveNoticeLanguage('')).toBeNull();
    expect(resolveNoticeLanguage(42)).toBeNull();
  });
});
