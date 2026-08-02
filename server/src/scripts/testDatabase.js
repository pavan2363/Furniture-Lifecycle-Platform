import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server/.env first, then fallback to root .env
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const host = process.env.MYSQL_HOST || '127.0.0.1';
const port = Number(process.env.MYSQL_PORT) || 3306;
const user = process.env.MYSQL_USER || 'root';
const password = process.env.MYSQL_PASSWORD || '';
const database = process.env.MYSQL_DATABASE || 'rehome_db';

console.log('====================================');
console.log('🐬 MySQL Database Connectivity Diagnostic');
console.log('====================================');
console.log(`MYSQL_HOST     : ${host}`);
console.log(`MYSQL_PORT     : ${port}`);
console.log(`MYSQL_USER     : ${user}`);
console.log(`MYSQL_DATABASE : ${database}`);
console.log('====================================');
console.log('Attempting direct MySQL connection...\n');

async function testConnection() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host,
      port,
      user,
      password,
      database,
      connectTimeout: 5000,
    });

    const [rows] = await connection.execute('SELECT VERSION() AS version');
    const mysqlVersion = rows[0]?.version || 'Unknown';

    console.log('✓ MySQL Connected Successfully');
    console.log(`MySQL Server Version: ${mysqlVersion}`);
    console.log('------------------------------------');
  } catch (error) {
    console.error('❌ Database Connection Failed\n');
    console.error('Detailed Error Diagnostics:');
    console.error(`- code       : ${error.code || 'N/A'}`);
    console.error(`- errno      : ${error.errno || 'N/A'}`);
    console.error(`- sqlState   : ${error.sqlState || 'N/A'}`);
    console.error(`- sqlMessage : ${error.sqlMessage || error.message}`);
    console.error('------------------------------------');
    console.error('Full Error Object:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nConnection closed.');
    }
  }
}

testConnection();
