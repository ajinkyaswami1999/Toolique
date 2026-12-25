/**
 * DPDP Act 2023 s.5(3) / s.6(3): the notice and the request for consent must be
 * accessible in English or any language specified in the Eighth Schedule to the
 * Constitution (22 languages).
 */
export const EIGHTH_SCHEDULE_LANGUAGES: Record<string, string> = {
  as: 'Assamese',
  bn: 'Bengali',
  brx: 'Bodo',
  doi: 'Dogri',
  gu: 'Gujarati',
  hi: 'Hindi',
  kn: 'Kannada',
  ks: 'Kashmiri',
  kok: 'Konkani',
  gom: 'Konkani (Goan)',
  mai: 'Maithili',
  ml: 'Malayalam',
  mni: 'Manipuri',
  mr: 'Marathi',
  ne: 'Nepali',
  or: 'Odia',
  pa: 'Punjabi',
  sa: 'Sanskrit',
  sat: 'Santali',
  sd: 'Sindhi',
  ta: 'Tamil',
  te: 'Telugu',
  ur: 'Urdu',
};

/** Number of distinct Eighth Schedule languages (gom is an alias of Konkani). */
export const EIGHTH_SCHEDULE_COUNT = new Set(Object.values(EIGHTH_SCHEDULE_LANGUAGES).map((n) => n.split(' ')[0])).size;

/**
 * Resolve a language tag or name (e.g. "hi-IN", "Hindi", "en") to a permitted
 * notice language, or null if it is not English or an Eighth Schedule language.
 */
export function resolveNoticeLanguage(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const raw = input.trim().toLowerCase();
  if (!raw) return null;
  if (raw === 'english' || raw.split(/[-_]/)[0] === 'en') return 'English';
  const primary = raw.split(/[-_]/)[0];
  if (EIGHTH_SCHEDULE_LANGUAGES[primary]) return EIGHTH_SCHEDULE_LANGUAGES[primary];
  const byName = Object.values(EIGHTH_SCHEDULE_LANGUAGES).find((n) => n.toLowerCase() === raw || (raw === 'oriya' && n === 'Odia'));
  return byName ?? null;
}
