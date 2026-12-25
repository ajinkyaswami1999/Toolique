import { describe, it, expect } from 'vitest';
import { minifySql } from './sql';

describe('minifySql', () => {
  it('keeps string literals and quoted identifiers verbatim', () => {
    const { sql, errors } = minifySql(`SELECT  "First  Name", \`order  id\`, [My  Col]\nFROM t\nWHERE note = 'a = b , ( c )  -- not a comment /* nor this */'\n  AND x = 'it''s';`);
    expect(errors).toEqual([]);
    expect(sql).toBe(`SELECT "First  Name",\`order  id\`,[My  Col] FROM t WHERE note='a = b , ( c )  -- not a comment /* nor this */' AND x='it''s';`);
  });

  it('removes comments but keeps optimizer hints and MySQL executable comments', () => {
    const { sql } = minifySql(`-- header\nSELECT /*+ INDEX(t idx) */ a /* inline */ FROM t /*!40101 SQL_NO_CACHE */ -- tail`);
    expect(sql).toBe('SELECT /*+ INDEX(t idx) */ a FROM t /*!40101 SQL_NO_CACHE */');
  });

  it('never creates new comment markers or merges operators', () => {
    expect(minifySql('SELECT 1 - -1, 2 / *x, a < = b').sql).toBe('SELECT 1- -1,2/ *x,a< =b');
    expect(minifySql('SELECT a-/* c */-1').sql).toBe('SELECT a- -1');
    expect(minifySql('SELECT a <= b').sql).toBe('SELECT a<=b');
  });

  it('keeps space between prefix and string, and between adjacent literals', () => {
    expect(minifySql(`SELECT N 'x', 'a' 'b'`).sql).toBe(`SELECT N 'x','a' 'b'`);
    expect(minifySql(`SELECT N'x'`).sql).toBe(`SELECT N'x'`);
  });

  it('handles dollar quotes, backslash escapes and optional # comments', () => {
    expect(minifySql(`CREATE FUNCTION f() AS $body$ SELECT  1; -- keep\n $body$;`).sql).toBe(`CREATE FUNCTION f()AS $body$ SELECT  1; -- keep\n $body$;`);
    expect(minifySql(`SELECT 'a\\'b  c' FROM t`).sql).toBe(`SELECT 'a\\'b  c' FROM t`);
    expect(minifySql(`SELECT * FROM #temp`).sql).toBe('SELECT*FROM #temp');
    expect(minifySql(`SELECT 1 # comment\nFROM t`, { hashComments: true }).sql).toBe('SELECT 1 FROM t');
  });

  it('reports unterminated strings', () => {
    expect(minifySql(`SELECT 'oops`).errors).toHaveLength(1);
  });
});
