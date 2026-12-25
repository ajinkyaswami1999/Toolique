import { beforeAll, describe, expect, it } from 'vitest';
import initSqlJs from 'sql.js';
import { buildCodeValidation, queryRowsIsolated, validateSQLQuery, type SqlDatabase } from './validation';

let db: SqlDatabase;

beforeAll(async () => {
  const SQL = await initSqlJs();
  const database = new SQL.Database();
  database.run(`
    CREATE TABLE People (id INT PRIMARY KEY, name TEXT, city TEXT);
    INSERT INTO People VALUES (1, 'Asha', 'Pune'), (2, 'Ravi', 'Delhi'), (3, 'Meera', 'Pune');
  `);
  db = database as unknown as SqlDatabase;
});

const count = () => queryRowsIsolated(db, 'SELECT COUNT(*) AS n FROM People')[0].n;

describe('validateSQLQuery', () => {
  it('accepts a correct answer with columns in a different order', () => {
    const res = validateSQLQuery(db, 'SELECT name, id FROM People ORDER BY id', 'SELECT id, name FROM People ORDER BY id');
    expect(res.passed).toBe(true);
  });

  it('honours ignoreOrder', () => {
    const user = 'SELECT id, name FROM People ORDER BY id DESC';
    const official = 'SELECT id, name FROM People ORDER BY id';
    expect(validateSQLQuery(db, user, official).passed).toBe(false);
    expect(validateSQLQuery(db, user, official, { ignoreOrder: true }).passed).toBe(true);
  });

  it('reports a column mismatch by name', () => {
    const res = validateSQLQuery(db, 'SELECT id, city FROM People', 'SELECT id, name FROM People');
    expect(res.status).toBe('columns_mismatch');
  });

  it('never mutates the shared database', () => {
    expect(count()).toBe(3);
    validateSQLQuery(db, 'DELETE FROM People', 'SELECT id FROM People');
    validateSQLQuery(db, 'DROP TABLE People', 'SELECT id FROM People');
    expect(count()).toBe(3);
  });

  it('reports syntax errors', () => {
    const res = validateSQLQuery(db, 'SELEC nope', 'SELECT id FROM People');
    expect(res.status).toBe('syntax_error');
    expect(count()).toBe(3);
  });
});

describe('buildCodeValidation', () => {
  const labels = { pass: 'pass', fail: 'fail', crash: 'crash' };

  it('compares worker results by value, ignoring key order', () => {
    const res = buildCodeValidation(
      { id: 1, ok: true, logs: [], tests: [{ ok: true, value: { b: 2, a: 1 } }, { ok: false, error: 'boom' }] },
      [
        { input: [], expected: { a: 1, b: 2 } },
        { input: [], expected: 3 },
      ],
      labels,
    );
    expect(res.testCaseResults?.[0].passed).toBe(true);
    expect(res.testCaseResults?.[1]).toMatchObject({ passed: false, error: 'boom' });
    expect(res.passed).toBe(false);
  });

  it('surfaces timeouts and crashes', () => {
    const res = buildCodeValidation({ id: 1, ok: false, logs: [], error: 'Execution stopped after 8s' }, [], labels);
    expect(res).toMatchObject({ passed: false, status: 'syntax_error', message: 'crash: Execution stopped after 8s' });
  });
});
