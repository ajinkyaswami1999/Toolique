import { CodeRunner, getSharedPythonRunner, type RunnerResponse, type TestSpec } from '../../../utils/codeRunner';
import { columnSet, rowsMatch, valuesEqual, type ResultRow } from './resultCompare';

export interface TestCaseResult {
  index: number;
  passed: boolean;
  expected: string;
  actual: string;
  error?: string;
}

export interface ValidationResult {
  passed: boolean;
  status: 'correct' | 'incorrect' | 'syntax_error' | 'columns_mismatch' | 'rows_mismatch' | 'optimized';
  message: string;
  details?: string;
  userRows?: ResultRow[];
  officialRows?: ResultRow[];
  testCaseResults?: TestCaseResult[];
}

/** Minimal slice of the sql.js Database / Statement API used here. */
interface SqlStatement {
  step(): boolean;
  getAsObject(): ResultRow;
  free(): boolean | void;
}
export interface SqlDatabase {
  prepare(sql: string): SqlStatement;
  exec(sql: string): unknown;
}

export interface CodeTestCase {
  input: unknown[];
  expected: unknown;
  run?: string;
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * Run one query inside a savepoint and roll it back, so checking an answer
 * (which may contain INSERT/UPDATE/DELETE/DROP) never changes the shared
 * practice database. The statement is always freed.
 */
export function queryRowsIsolated(db: SqlDatabase, sql: string): ResultRow[] {
  db.exec('SAVEPOINT academy_check;');
  try {
    const stmt = db.prepare(sql);
    try {
      const rows: ResultRow[] = [];
      while (stmt.step()) rows.push(stmt.getAsObject());
      return rows;
    } finally {
      stmt.free();
    }
  } finally {
    try {
      db.exec('ROLLBACK TO academy_check; RELEASE academy_check;');
    } catch {
      // The user's SQL ended the transaction itself (e.g. COMMIT); nothing left to roll back.
    }
  }
}

// SQL Query Result Comparison Engine
export function validateSQLQuery(
  db: SqlDatabase | null,
  userQuery: string,
  officialQuery: string,
  rules: { ignoreOrder?: boolean; matchColumns?: string[] } = {}
): ValidationResult {
  if (!db) {
    return {
      passed: false,
      status: 'syntax_error',
      message: 'SQLite database is not initialized.'
    };
  }

  let userRows: ResultRow[];
  let officialRows: ResultRow[];

  // 1. Run official query to get expected result set
  try {
    officialRows = queryRowsIsolated(db, officialQuery);
  } catch (err) {
    return {
      passed: false,
      status: 'syntax_error',
      message: `System Error: Recommended query failed to execute. Details: ${errorText(err)}`
    };
  }

  // 2. Run user query and catch syntax issues
  try {
    userRows = queryRowsIsolated(db, userQuery);
  } catch (err) {
    return {
      passed: false,
      status: 'syntax_error',
      message: `❌ SQL Syntax Error: ${errorText(err)}`,
      officialRows
    };
  }

  if (userRows.length === 0 && officialRows.length > 0) {
    return {
      passed: false,
      status: 'rows_mismatch',
      message: '❌ Empty result set. Query returned no rows.',
      userRows,
      officialRows
    };
  }

  // 3. Match column headers (by name, case-insensitive; order doesn't matter)
  const userCols = columnSet(userRows[0]);
  if (rules.matchColumns) {
    const mismatch = rules.matchColumns.some(c => !userCols.includes(c.toLowerCase()));
    if (mismatch) {
      return {
        passed: false,
        status: 'columns_mismatch',
        message: `⚠ Column Mismatch: Expected columns like: ${rules.matchColumns.join(', ')}`,
        userRows,
        officialRows
      };
    }
  } else if (officialRows.length > 0 && !valuesEqual(userCols, columnSet(officialRows[0]))) {
    return {
      passed: false,
      status: 'columns_mismatch',
      message: `⚠ Column Mismatch: Expected columns ${columnSet(officialRows[0]).join(', ')} but got ${userCols.join(', ')}.`,
      userRows,
      officialRows
    };
  }

  // 4. Match lengths
  if (userRows.length !== officialRows.length) {
    return {
      passed: false,
      status: 'rows_mismatch',
      message: `❌ Rows Mismatch: Returned ${userRows.length} rows, but expected ${officialRows.length}.`,
      userRows,
      officialRows
    };
  }

  // 5. Compare result rows content by column name
  if (!rowsMatch(userRows, officialRows, !!rules.ignoreOrder)) {
    return {
      passed: false,
      status: 'incorrect',
      message: '❌ Incorrect Output: Query result values do not match expected answer.',
      userRows,
      officialRows
    };
  }

  // 6. Simple text heuristics for common anti-patterns (not a real query planner)
  let isOptimized = true;
  let optimizationTip = '';
  const queryLower = userQuery.toLowerCase();

  if (queryLower.includes('select *')) {
    isOptimized = false;
    optimizationTip = 'Avoid SELECT *. Explicitly list columns for improved performance.';
  } else if (queryLower.includes('join') && queryLower.includes('where') && !/\bon\b/.test(queryLower)) {
    isOptimized = false;
    optimizationTip = 'Prefer explicit JOIN ... ON syntax instead of comma joins in the WHERE clause.';
  }

  return {
    passed: true,
    status: isOptimized ? 'correct' : 'optimized',
    message: isOptimized
      ? '✅ Correct Answer! Query passed all assertions.'
      : `✅ Correct Answer! But can be optimized: ${optimizationTip}`,
    userRows,
    officialRows
  };
}

function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/** Turn a worker test response into a ValidationResult. Exported for tests. */
export function buildCodeValidation(
  response: RunnerResponse,
  testCases: CodeTestCase[],
  labels: { pass: string; fail: string; crash: string }
): ValidationResult {
  if (!response.ok || !response.tests) {
    return {
      passed: false,
      status: 'syntax_error',
      message: `${labels.crash}: ${response.error ?? 'unknown error'}`
    };
  }
  const results: TestCaseResult[] = testCases.map((tc, index) => {
    const outcome = response.tests?.[index];
    if (!outcome || !outcome.ok) {
      return { index, passed: false, expected: safeJson(tc.expected), actual: 'Error', error: outcome?.error ?? 'No result' };
    }
    return {
      index,
      passed: valuesEqual(outcome.value, tc.expected),
      expected: safeJson(tc.expected),
      actual: safeJson(outcome.value)
    };
  });
  const allPassed = results.every(r => r.passed);
  return {
    passed: allPassed,
    status: allPassed ? 'correct' : 'incorrect',
    message: allPassed ? labels.pass : labels.fail,
    testCaseResults: results
  };
}

function toSpecs(testCases: CodeTestCase[]): TestSpec[] {
  return testCases.map(tc => ({ input: tc.input ?? [], run: tc.run }));
}

/** JavaScript assertions, executed in a Web Worker with a timeout. */
export async function validateJSCode(
  userCode: string,
  functionName: string,
  testCases: CodeTestCase[] = []
): Promise<ValidationResult> {
  const response = await new CodeRunner('js').runTests(userCode, functionName, toSpecs(testCases));
  return buildCodeValidation(response, testCases, {
    pass: '✅ Correct Answer! All test cases passed.',
    fail: '❌ Fail: Some test cases failed to output the expected result.',
    crash: '❌ Code failed to run'
  });
}

/** Python assertions, executed with Pyodide in a Web Worker with a timeout. */
export async function validatePythonCode(
  userCode: string,
  functionName: string,
  testCases: CodeTestCase[] = []
): Promise<ValidationResult> {
  const response = await getSharedPythonRunner().runTests(userCode, functionName, toSpecs(testCases));
  return buildCodeValidation(response, testCases, {
    pass: '✅ Correct Answer! All Python test cases passed.',
    fail: '❌ Fail: Code did not pass all assertions.',
    crash: '❌ Python error'
  });
}
