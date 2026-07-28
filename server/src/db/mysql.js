import { dbService, getPool } from '../services/dbService.js';
import crypto from 'crypto';

export const initMySQLDB = async () => {
  await dbService.testConnection();
};

export const generateUUID = () => crypto.randomUUID();

export const pool = getPool();
export const isInMemoryRelational = !dbService.isLiveConnected();
export const memoryDb = dbService.getMemoryStore();

export { dbService };
