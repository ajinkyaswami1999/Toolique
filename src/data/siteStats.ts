/**
 * Public, marketing-facing site statistics.
 *
 * Kept as a tiny standalone module so pages can show the tool count without
 * importing the full tools registry (which is ~1 MB). `scripts/build-tool-indices.ts`
 * checks this label against the real registry size and fails the build if it
 * overstates the count.
 */
export const TOOL_COUNT_FLOOR = 330;
export const TOOL_COUNT_LABEL = `${TOOL_COUNT_FLOOR}+`;
