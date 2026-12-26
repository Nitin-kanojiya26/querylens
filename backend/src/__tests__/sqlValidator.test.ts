import { validateSelectSql } from '../services/sqlValidator';

describe('validateSelectSql', () => {
  it('allows a valid SELECT query', () => {
    const res = validateSelectSql('SELECT l_returnflag, count(*) FROM lineitem GROUP BY 1;');
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.normalizedSql).toBe('SELECT l_returnflag, count(*) FROM lineitem GROUP BY 1');
    }
  });

  it('allows a read-only CTE (WITH ... SELECT)', () => {
    const res = validateSelectSql(
      'WITH top_orders AS (SELECT o_orderkey FROM orders LIMIT 10) SELECT * FROM top_orders',
    );
    expect(res.valid).toBe(true);
  });

  it('allows UNION of SELECT queries', () => {
    const res = validateSelectSql(
      'SELECT r_name FROM region UNION ALL SELECT n_name FROM nation',
    );
    expect(res.valid).toBe(true);
  });

  it('blocks empty SQL', () => {
    expect(validateSelectSql('   ').valid).toBe(false);
  });

  it('blocks semicolon statement chaining (SQL injection)', () => {
    const res = validateSelectSql('SELECT 1; DROP TABLE lineitem;');
    expect(res.valid).toBe(false);
  });

  it('blocks data-modifying CTEs', () => {
    const res = validateSelectSql(
      'WITH del AS (DELETE FROM orders RETURNING *) SELECT * FROM del',
    );
    expect(res.valid).toBe(false);
  });

  it.each([
    'INSERT INTO orders VALUES (1)',
    'UPDATE orders SET o_totalprice = 0',
    'DELETE FROM lineitem',
    'DROP TABLE customer',
    'ALTER TABLE orders ADD COLUMN x INT',
    'TRUNCATE TABLE lineitem',
    'CREATE TABLE evil (id INT)',
    'SELECT * INTO new_table FROM orders',
    'SELECT * FROM orders FOR UPDATE',
  ])('blocks non-SELECT or write statement: %s', (sql) => {
    expect(validateSelectSql(sql).valid).toBe(false);
  });
});
