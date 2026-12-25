import { describe, expect, it } from 'vitest';
import { formatLogArgs, formatValue, toCloneable, trimPythonTraceback } from './runnerFormat';

describe('runnerFormat', () => {
  it('formats primitives and objects like a console', () => {
    expect(formatLogArgs(['a', 1, true, null, undefined])).toBe('a 1 true null undefined');
    expect(formatValue({ b: [1, 2] })).toBe('{"b":[1,2]}');
    expect(formatValue(10n)).toBe('10n');
    expect(formatValue(function named() {})).toBe('[Function named]');
    expect(formatValue(new TypeError('boom'))).toBe('TypeError: boom');
  });

  it('handles circular structures', () => {
    const o: Record<string, unknown> = { a: 1 };
    o.self = o;
    expect(formatValue(o)).toBe('{"a":1,"self":"[Circular]"}');
  });

  it('falls back to a string when a value is not cloneable', () => {
    expect(toCloneable({ x: [1, 2] })).toEqual({ x: [1, 2] });
    expect(toCloneable(() => 1)).toBe('[Function anonymous]');
  });

  it('strips Pyodide runtime frames from tracebacks', () => {
    const msg = [
      'Traceback (most recent call last):',
      '  File "/lib/python312.zip/_pyodide/_base.py", line 573, in eval_code_async',
      '    await CodeRunner(',
      '  File "<exec>", line 2, in <module>',
      "NameError: name 'x' is not defined",
    ].join('\n');
    expect(trimPythonTraceback(msg)).toBe(
      'Traceback (most recent call last):\n  File "<exec>", line 2, in <module>\nNameError: name \'x\' is not defined',
    );
    expect(trimPythonTraceback('SyntaxError: bad')).toBe('SyntaxError: bad');
  });
});
