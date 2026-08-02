import { dbService, getPool } from '../services/dbService.js';
import crypto from 'crypto';

export const initMySQLDB = async () => {
  await dbService.testConnection();
};

export const generateUUID = () => crypto.randomUUID();

export const pool = getPool();

export { dbService };
