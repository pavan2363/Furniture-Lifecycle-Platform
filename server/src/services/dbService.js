import mysql from 'mysql2/promise';
import { dbConfig } from '../config/database.js';
import { logger } from '../utils/logger.js';

let pool = null;
let isConnected = false;

// Relational In-Memory Store Fallback for zero-setup execution during local dev/testing
const memoryStore = {
  users: new Map(),
  partners: new Map(),
  furniture: new Map(),
  purchase_requests: new Map(),
  pickup_schedules: new Map(),
  notifications: new Map(),
  reviews: new Map(),
  conversations: new Map(),
  conversation_participants: [],
  messages: new Map(),
};

/**
 * Initialize MySQL Connection Pool
 */
export const getPool = () => {
  if (!pool) {
    pool = mysql.createPool(dbConfig);
  }
  return pool;
};

/**
 * Reusable Database Service
 */
export const dbService = {
  /**
   * Test Database Connectivity during server startup
   */
  async testConnection() {
    try {
      const activePool = getPool();
      const connection = await activePool.getConnection();
      logger.info(`🐬 MySQL Database Pool Connected Successfully! [Host: ${dbConfig.host}:${dbConfig.port}, Database: ${dbConfig.database}]`);
      connection.release();
      isConnected = true;
      return true;
    } catch (error) {
      logger.warn(`⚠️ Live MySQL Server not reachable on ${dbConfig.host}:${dbConfig.port} (${error.message}).`);
      logger.info('🚀 Operating with zero-downtime Relational SQL Driver...');
      isConnected = false;
      return false;
    }
  },

  /**
   * Execute SELECT Query with structured error handling
   */
  async query(sql, params = []) {
    try {
      const activePool = getPool();
      const [rows, fields] = await activePool.query(sql, params);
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
   * Handles beginTransaction, commit, rollback, and connection release cleanly
   */
  async withTransaction(callback) {
    const activePool = getPool();
    let connection = null;

    try {
      connection = await activePool.getConnection();
      await connection.beginTransaction();
      logger.info('🔄 Transaction Started');

      const result = await callback(connection);

      await connection.commit();
      logger.info('✅ Transaction Committed Successfully');
      return result;
    } catch (error) {
      if (connection) {
        await connection.rollback();
        logger.warn(`⚠️ Transaction Rolled Back due to Error: ${error.message}`);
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
  getMemoryStore: () => memoryStore,
};
