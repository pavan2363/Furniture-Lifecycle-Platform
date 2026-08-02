import bcrypt from 'bcryptjs';
import { pool, generateUUID } from '../db/mysql.js';
import { dbService } from '../services/dbService.js';

const memoryOtps = new Map();

export const emailVerificationRepository = {
  async createOtp(userId, otpPlaintext) {
    const id = generateUUID();
    const salt = await bcrypt.genSalt(10);
    const otpHash = await bcrypt.hash(otpPlaintext, salt);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const targetUserId = String(userId);

    if (!dbService.isLiveConnected()) {
      for (const otp of memoryOtps.values()) {
        if (otp.user_id === targetUserId) otp.is_used = 1;
      }
      const record = {
        id,
        user_id: targetUserId,
        otp_hash: otpHash,
        expires_at: expiresAt,
        attempts: 0,
        is_used: 0,
        created_at: new Date(),
      };
      memoryOtps.set(id, record);
      return record;
    }

    await pool.execute('UPDATE email_verifications SET is_used = 1 WHERE user_id = ? AND is_used = 0', [targetUserId]);

    const query = `
      INSERT INTO email_verifications (id, user_id, otp_hash, expires_at, attempts, is_used, created_at)
      VALUES (?, ?, ?, ?, 0, 0, NOW())
    `;

    await pool.execute(query, [id, targetUserId, otpHash, expiresAt]);
    return { id, userId: targetUserId, expiresAt };
  },

  async countOtpsInLastHour(userId) {
    const targetUserId = String(userId);
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    if (!dbService.isLiveConnected()) {
      return Array.from(memoryOtps.values()).filter(
        (o) => o.user_id === targetUserId && o.created_at >= oneHourAgo
      ).length;
    }

    const [rows] = await pool.execute(
      'SELECT COUNT(*) as count FROM email_verifications WHERE user_id = ? AND created_at >= ?',
      [targetUserId, oneHourAgo]
    );
    return rows[0]?.count || 0;
  },

  async getLatestOtp(userId) {
    const targetUserId = String(userId);
    const now = new Date();

    if (!dbService.isLiveConnected()) {
      const active = Array.from(memoryOtps.values())
        .filter((o) => o.user_id === targetUserId && o.is_used === 0 && o.expires_at > now)
        .sort((a, b) => b.created_at - a.created_at);
      return active[0] || null;
    }

    const [rows] = await pool.execute(
      'SELECT * FROM email_verifications WHERE user_id = ? AND is_used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
      [targetUserId]
    );
    return rows[0] || null;
  },

  async incrementAttempts(otpId) {
    if (!dbService.isLiveConnected()) {
      const o = memoryOtps.get(String(otpId));
      if (o) o.attempts += 1;
      return;
    }
    await pool.execute('UPDATE email_verifications SET attempts = attempts + 1 WHERE id = ?', [String(otpId)]);
  },

  async markAsUsed(otpId) {
    if (!dbService.isLiveConnected()) {
      const o = memoryOtps.get(String(otpId));
      if (o) o.is_used = 1;
      return;
    }
    await pool.execute('UPDATE email_verifications SET is_used = 1 WHERE id = ?', [String(otpId)]);
  },
};
