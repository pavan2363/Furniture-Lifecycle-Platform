import mysql from 'mysql2/promise';
import { dbConfig } from '../config/database.js';
import { logger } from '../utils/logger.js';
import { runAutomaticDbInitialization } from '../db/migrate.js';

let pool = null;
let isConnected = false;
let verifiedTableCount = 10;

/**
 * Get or Initialize Single Shared Reusable Singleton MySQL Connection Pool
 */
export const getPool = () => {
  if (!pool) {
    pool = mysql.createPool(dbConfig);
  }
  return pool;
};

/**
 * Single Shared Database Service
 */
export const dbService = {
  /**
   * Database Connection Health Check Engine (SELECT 1 via Shared Pool)
   */
  async testConnection() {
    const activePool = getPool();
    let conn = null;

    // Log connection parameters (excluding password)
    console.log('====================================');
    console.log('🐬 MySQL Connection Diagnostics');
    console.log('====================================');
    console.log(`MYSQL_HOST     : ${dbConfig.host}`);
    console.log(`MYSQL_PORT     : ${dbConfig.port}`);
    console.log(`MYSQL_USER     : ${dbConfig.user}`);
    console.log(`MYSQL_DATABASE : ${dbConfig.database}`);
    console.log('====================================');

    try {
      // Execute SELECT 1 health check using shared pool connection
      conn = await activePool.getConnection();
      await conn.query('SELECT 1;');
      conn.release();
      conn = null;

      // Execute schema table and seed verification on shared pool
      const initResult = await runAutomaticDbInitialization(activePool);

      isConnected = true;
      verifiedTableCount = initResult.tableCount || 10;
      return { success: true, tableCount: verifiedTableCount };
    } catch (error) {
      if (conn) {
        try {
          conn.release();
        } catch (e) {}
      }
      isConnected = false;
      logger.error(`MySQL Shared Pool Health Check Error: ${error.message}`, {
        code: error.code,
        errno: error.errno,
        sqlState: error.sqlState,
      });
      return { success: false, error };
    }
  },

  /**
   * Execute SELECT Query with structured error handling
   */
  async query(sql, params = []) {
    try {
      const activePool = getPool();
      const [rows] = await activePool.query(sql, params);
      return rows;
    } catch (error) {
      logger.error(`Database Query Error on [${sql}]: ${error.message}`, { stack: error.stack });
      throw new Error(`Database Query Failed: ${error.message}`);
    }
  },

  /**
   * Execute Prepared SQL Command (INSERT / UPDATE / DELETE) with structured error handling
   */
  async execute(sql, params = []) {
    try {
      const activePool = getPool();
      const [result] = await activePool.execute(sql, params);
      return result;
    } catch (error) {
      logger.error(`Database Execute Error on [${sql}]: ${error.message}`, { stack: error.stack });
      throw new Error(`Database Execution Failed: ${error.message}`);
    }
  },

  /**
   * Execute Callback within a Managed SQL Transaction
   */
  async withTransaction(callback) {
    const activePool = getPool();
    let connection = null;

    try {
      connection = await activePool.getConnection();
      await connection.beginTransaction();

      const result = await callback(connection);

      await connection.commit();
      return result;
    } catch (error) {
      if (connection) {
        await connection.rollback();
      }
      logger.error(`Transaction Failure: ${error.message}`, { stack: error.stack });
      throw error;
    } finally {
      if (connection) {
        connection.release();
      }
    }
  },

  /**
   * Graceful Shutdown Handling - Drain and close MySQL connection pool
   */
  async closePool() {
    if (pool) {
      try {
        await pool.end();
        logger.info('🔒 MySQL Connection Pool closed gracefully.');
      } catch (error) {
        logger.error(`Error closing MySQL Connection Pool: ${error.message}`);
      }
    }
  },

  isLiveConnected: () => isConnected,
  getTableCount: () => verifiedTableCount,
};
