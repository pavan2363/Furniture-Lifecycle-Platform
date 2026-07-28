import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, isInMemoryRelational, initMySQLDB } from './mysql.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Execute DDL SQL schema migration for MySQL
 */
export const runMigrations = async () => {
  await initMySQLDB();

  if (isInMemoryRelational) {
    console.log('📦 Relational Database Memory Store initialized cleanly.');
    return;
  }

  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const sqlScript = fs.readFileSync(schemaPath, 'utf8');

    const statements = sqlScript
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (const stmt of statements) {
      await pool.query(stmt);
    }
    console.log('✅ MySQL Relational DDL Migrations Executed Successfully!');
  } catch (error) {
    console.error('❌ Migration Error:', error.message);
  }
};
