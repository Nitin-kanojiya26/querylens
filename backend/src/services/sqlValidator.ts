import { parse, SelectStatement, Statement } from 'pgsql-ast-parser';

export type SqlValidationResult =
  | { valid: true; normalizedSql: string }
  | { valid: false; error: string };

function isReadOnlySelect(stmt: Statement): boolean {
  if (stmt.type === 'select') {
    const sel = stmt as SelectStatement & { into?: unknown; for?: unknown };
    if (sel.into) return false;
    if (sel.for) return false;
    return true;
  }

  if (stmt.type === 'union' || stmt.type === 'union all') {
    return isReadOnlySelect(stmt.left) && isReadOnlySelect(stmt.right);
  }

  if (stmt.type === 'with') {
    const allCtesReadOnly = stmt.bind.every((cte) => isReadOnlySelect(cte.statement));
    return allCtesReadOnly && isReadOnlySelect(stmt.in);
  }

  return false;
}

export function validateSelectSql(rawSql: string): SqlValidationResult {
  const trimmed = rawSql.trim();
  if (!trimmed) {
    return { valid: false, error: 'SQL query cannot be empty' };
  }

  let ast: Statement[];
  try {
    ast = parse(trimmed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid SQL syntax';
    return { valid: false, error: `SQL syntax error: ${msg}` };
  }

  if (ast.length !== 1) {
    return { valid: false, error: 'Only a single SELECT statement is allowed' };
  }

  if (!isReadOnlySelect(ast[0])) {
    return {
      valid: false,
      error: 'Only read-only SELECT statements are allowed (no INSERT/UPDATE/DELETE/DDL/INTO)',
    };
  }

  return {
    valid: true,
    normalizedSql: trimmed.replace(/;+\s*$/, ''),
  };
}