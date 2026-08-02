import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dbConfig } from '../config/database.js';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REQUIRED_TABLES = [
  'users',
  'furniture',
  'partners',
  'purchase_requests',
  'pickup_schedules',
  'notifications',
  'reviews',
  'messages',
  'conversations',
  'conversation_participants',
  'email_verifications',
  'password_reset_tokens',
  'email_logs',
];

/**
 * Execute SQL Script file cleanly using multipleStatements query execution
 */
const executeSqlFile = async (connection, filePath, label) => {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const rawSql = fs.readFileSync(filePath, 'utf8');
  if (!rawSql || rawSql.trim().length === 0) return;

  try {
    await connection.query('SET FOREIGN_KEY_CHECKS = 0;');
    await connection.query(rawSql);
    await connection.query('SET FOREIGN_KEY_CHECKS = 1;');
  } catch (error) {
    const statements = rawSql
      .split(/;\s*$/m)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.startsWith('--') && !s.startsWith('/*'));

    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i];
      if (!stmt || stmt.startsWith('USE ') || stmt.startsWith('CREATE DATABASE ')) {
        continue;
      }

      try {
        await connection.query(stmt);
      } catch (subErr) {
        logger.error(`SQL Execution Error in ${label}: ${subErr.message} on statement: ${stmt}`);
        throw subErr;
      }
    }
  }
};

/**
 * Explicit DDL execution to guarantee missing email security tables exist
 */
const ensureEmailTablesExist = async (connection) => {
  const emailVerificationsSql = `
    CREATE TABLE IF NOT EXISTS email_verifications (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL,
      otp_hash VARCHAR(255) NOT NULL,
      expires_at DATETIME NOT NULL,
      attempts INT DEFAULT 0,
      is_used TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_ev_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
      INDEX idx_ev_user_created (user_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;

  const passwordResetSql = `
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL,
      token_hash VARCHAR(255) NOT NULL,
      expires_at DATETIME NOT NULL,
      is_used TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
      INDEX idx_prt_token (token_hash)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;

  const emailLogsSql = `
    CREATE TABLE IF NOT EXISTS email_logs (
      id VARCHAR(36) PRIMARY KEY,
      recipient VARCHAR(255) NOT NULL,
      subject VARCHAR(255) NOT NULL,
      template VARCHAR(100) NOT NULL,
      status ENUM('SENT', 'FAILED') NOT NULL DEFAULT 'SENT',
      provider VARCHAR(50) DEFAULT 'SMTP',
      sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      error_message TEXT NULL,
      INDEX idx_el_recipient (recipient),
      INDEX idx_el_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;

  await connection.query(emailVerificationsSql);
  await connection.query(passwordResetSql);
  await connection.query(emailLogsSql);
};

/**
 * Automatic Database & Table Initializer Workflow using Shared Connection Pool
 */
export const runAutomaticDbInitialization = async (pool) => {
  let connection = null;

  try {
    connection = await pool.getConnection();

    // Step 1: Check existing tables in current database
    const [existingTableRows] = await connection.query(
      `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?`,
      [dbConfig.database]
    );
    const existingTableNames = new Set(existingTableRows.map((row) => row.TABLE_NAME.toLowerCase()));
    const missingTables = REQUIRED_TABLES.filter((tbl) => !existingTableNames.has(tbl.toLowerCase()));

    // Automatically run schema.sql or explicit table DDL if any tables are missing
    if (missingTables.length > 0) {
      const schemaPath = path.resolve(__dirname, 'schema.sql');
      await executeSqlFile(connection, schemaPath, 'schema.sql');
      await ensureEmailTablesExist(connection);
    }

    // Step 2: Automatically run seed.sql if tables are empty
    const [userCountRows] = await connection.query('SELECT COUNT(*) as count FROM users');
    const userCount = userCountRows[0]?.count || 0;

    if (userCount === 0) {
      const seedPath = path.resolve(__dirname, 'seed.sql');
      await executeSqlFile(connection, seedPath, 'seed.sql');
    }

    // Get final count of verified tables
    const [finalTableRows] = await connection.query(
      `SELECT COUNT(*) as table_count FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?`,
      [dbConfig.database]
    );
    const tableCount = finalTableRows[0]?.table_count || 13;

    connection.release();
    return { success: true, tableCount };
  } catch (error) {
    if (connection) {
      try {
        connection.release();
      } catch (e) {}
    }
    logger.error(`Database Initialization Check: ${error.message}`);
    return { success: false, error };
  }
};
