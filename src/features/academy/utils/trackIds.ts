/**
 * Academy question ids use short track prefixes ("py-1", "js-3") that don't
 * always match the track/category id ("python", "javascript"). Every place that
 * maps a question id to a track, or counts solved questions per track, should go
 * through these helpers so progress keys stay consistent.
 */
export const TRACK_QUESTION_PREFIX: Record<string, string> = {
  sql: 'sql-',
  python: 'py-',
  javascript: 'js-',
  react: 'react-',
  qa: 'qa-',
};

/** Track id ('sql', 'python', ...) for a question id, or null if it isn't a track question. */
export function trackForQuestionId(questionId: string): string | null {
  for (const [track, prefix] of Object.entries(TRACK_QUESTION_PREFIX)) {
    if (questionId.startsWith(prefix)) return track;
  }
  return null;
}

/** True when the question id belongs to the given track. */
export function isQuestionInTrack(questionId: string, trackId: string): boolean {
  return trackForQuestionId(questionId) === trackId;
}

/** Number of solved question ids that belong to the given track. */
export function countSolvedInTrack(completedQuestionIds: readonly string[], trackId: string): number {
  return completedQuestionIds.filter((id) => isQuestionInTrack(id, trackId)).length;
}
