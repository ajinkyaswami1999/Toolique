import { describe, expect, it } from 'vitest';
import { countSolvedInTrack, isQuestionInTrack, trackForQuestionId } from './trackIds';

describe('academy track ids', () => {
  it('maps short prefixes to track ids', () => {
    expect(trackForQuestionId('py-3')).toBe('python');
    expect(trackForQuestionId('js-1')).toBe('javascript');
    expect(trackForQuestionId('sql-12')).toBe('sql');
    expect(trackForQuestionId('react-2')).toBe('react');
    expect(trackForQuestionId('qa-9')).toBe('qa');
    expect(trackForQuestionId('reward-claim-0.12')).toBeNull();
  });

  it('counts solved questions per track using the real prefixes', () => {
    const done = ['py-1', 'py-2', 'js-1', 'sql-1', 'reward-claim-0.5'];
    expect(countSolvedInTrack(done, 'python')).toBe(2);
    expect(countSolvedInTrack(done, 'javascript')).toBe(1);
    expect(countSolvedInTrack(done, 'react')).toBe(0);
    expect(isQuestionInTrack('python-1', 'python')).toBe(false);
  });
});
