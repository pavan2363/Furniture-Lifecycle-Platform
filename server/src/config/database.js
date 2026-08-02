import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Single, deduplicated .env resolution
const envFile = [
  path.resolve(__dirname, '../../.env'),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), 'server/.env'),
].find((p) => fs.existsSync(p));

if (envFile) {
  dotenv.config({ path: envFile });
}

/**
 * Resolved MySQL Connection Pool Configuration
 */
export const getDbConfig = () => {
  const host = process.env.MYSQL_HOST;
  const port = Number(process.env.MYSQL_PORT);
  const user = process.env.MYSQL_USER;
  const password = process.env.MYSQL_PASSWORD;
  const database = process.env.MYSQL_DATABASE;

  console.log('====================================');
  console.log('🐬 MySQL Shared Pool Configuration');
  console.log('====================================');
  console.log(`Config Source        : ${envFile || 'Default Environment'}`);
  console.log(`MYSQL_HOST           : ${host}`);
  console.log(`MYSQL_PORT           : ${port}`);
  console.log(`MYSQL_USER           : ${user}`);
  console.log(`MYSQL_DATABASE       : ${database}`);
  console.log(`MYSQL_PASSWORD exists: ${password !== undefined && password !== null && password !== '' ? 'YES' : 'NO'}`);
  console.log('====================================');

  return {
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT) || 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    multipleStatements: true,
  };
};

export const dbConfig = getDbConfig();
