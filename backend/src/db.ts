import { Pool, type QueryResultRow } from 'pg';
import { config } from './config.js';
export const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.nodeEnv === 'production' ? { rejectUnauthorized: false } : undefined
});

export const query = async <T extends QueryResultRow>(text: string, values: unknown[] = []): Promise<T[]> => {
  const result = await pool.query<T>(text, values);
  return result.rows;
};

export const healthCheck = async (): Promise<boolean> => {
  await pool.query('SELECT 1');
  return true;
};
