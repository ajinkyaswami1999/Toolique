import { describe, it, expect } from 'vitest';
import { compareDob, parseDob } from './dobMatch';

describe('parseDob', () => {
  it('parses supported formats', () => {
    expect(parseDob('15-08-1992')).toEqual({ year: 1992, month: 8, day: 15 });
    expect(parseDob('15/08/1992')).toEqual({ year: 1992, month: 8, day: 15 });
    expect(parseDob('1992-08-15')).toEqual({ year: 1992, month: 8, day: 15 });
    expect(parseDob('1992')).toEqual({ year: 1992 });
  });
  it('rejects invalid dates', () => {
    expect(parseDob('31-02-1992')).toBeNull();
    expect(parseDob('08/15/92')).toBeNull();
    expect(parseDob('')).toBeNull();
  });
});

describe('compareDob', () => {
  it('matches the same date across formats', () => {
    expect(compareDob('15-08-1992', '1992-08-15').kind).toBe('match');
  });
  it('year-only is partial, not match', () => {
    expect(compareDob('1975', '1975-06-18').kind).toBe('partial');
    expect(compareDob('1975', '1975').kind).toBe('partial');
  });
  it('same year different date is mismatch', () => {
    expect(compareDob('1975-01-01', '1975-06-18').kind).toBe('mismatch');
  });
  it('detects day/month swap', () => {
    expect(compareDob('1996-03-05', '1996-05-03').kind).toBe('possible_swap');
  });
  it('different year is mismatch; invalid input flagged', () => {
    expect(compareDob('1990-01-01', '1991-01-01').kind).toBe('mismatch');
    expect(compareDob('abc', '1991').kind).toBe('invalid');
  });
});
