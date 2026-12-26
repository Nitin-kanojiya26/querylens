import pg from 'pg';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { decrypt } from '../lib/crypto';
import { validateSelectSql } from './sqlValidator';

export interface ExplainPlanNode {
  'Node Type': string;
  'Relation Name'?: string;
  'Total Cost': number;
  'Plan Rows': number;
  'Actual Rows'?: number;
  'Actual Total Time'?: number;
  Plans?: ExplainPlanNode[];
  [key: string]: unknown;
}

export interface ExplainResultRoot {
  Plan: ExplainPlanNode;
  'Planning Time'?: number;
  'Execution Time'?: number;
}

export class AnalyzerError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

export async function analyzeQuery(userId: string, connectionId: string, rawSql: string) {
  const validation = validateSelectSql(rawSql);
  if (!validation.valid) {
    throw new AnalyzerError(400, validation.error);
  }

  const conn = await prisma.dbConnection.findFirst({
    where: { id: connectionId, userId },
  });
  if (!conn) {
    throw new AnalyzerError(404, 'Database connection not found');
  }

  const client = new pg.Client({
    host: conn.host,
    port: conn.port,
    database: conn.database,
    user: conn.username,
    password: decrypt(conn.encryptedPassword),
    ssl: conn.ssl ? { rejectUnauthorized: false } : false,
    connectionTimeoutMillis: 5000,
  });

  try {
    await client.connect();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to connect to target database';
    throw new AnalyzerError(502, `Database connection error: ${msg}`);
  }

  try {
    await client.query('BEGIN READ ONLY');
    await client.query("SET LOCAL statement_timeout = '10000'");
    const result = await client.query<{ 'QUERY PLAN': ExplainResultRoot[] }>(
      `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${validation.normalizedSql}`,
    );
    await client.query('COMMIT');

    const root = result.rows[0]['QUERY PLAN'][0];
    const executionTimeMs = root['Execution Time'] ?? root.Plan['Actual Total Time'] ?? 0;
    const planningTimeMs = root['Planning Time'] ?? 0;

    const history = await prisma.queryHistory.create({
      data: {
        userId,
        connectionId: conn.id,
        sqlText: validation.normalizedSql,
        executionTimeMs,
        status: 'success',
        executionPlan: {
          create: {
            planJson: root as unknown as Prisma.InputJsonValue,
            totalCost: root.Plan['Total Cost'] ?? 0,
            planRows: root.Plan['Plan Rows'] ?? 0,
            actualTimeMs: executionTimeMs,
            detectedIssues: [],
          },
        },
      },
      include: { executionPlan: true },
    });

    return {
      queryId: history.id,
      status: 'success' as const,
      planningTimeMs,
      executionTimeMs,
      plan: root.Plan,
      detectedIssues: [],
      prediction: null,
    };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    const pgErr = err as { code?: string; message?: string };
    const message = pgErr.message || 'Query execution failed';

    await prisma.queryHistory.create({
      data: {
        userId,
        connectionId: conn.id,
        sqlText: validation.normalizedSql,
        status: 'error',
        errorMessage: message,
      },
    });

    if (pgErr.code === '57014') {
      throw new AnalyzerError(408, 'Query timed out (exceeded 10s statement_timeout)');
    }
    if (pgErr.code?.startsWith('42')) {
      throw new AnalyzerError(400, `SQL error: ${message}`);
    }
    throw new AnalyzerError(502, `Target DB error: ${message}`);
  } finally {
    await client.end().catch(() => {});
  }
}
