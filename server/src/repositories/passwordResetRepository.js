import bcrypt from 'bcryptjs';
import { pool, generateUUID } from '../db/mysql.js';

export const passwordResetRepository = {
  /**
   * Create hashed password reset token (1 hour expiry)
   */
  async createToken(userId, tokenPlaintext) {
    const id = generateUUID();
    const salt = await bcrypt.genSalt(10);
    const tokenHash = await bcrypt.hash(tokenPlaintext, salt);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Invalidate previous reset tokens for user
    await pool.execute('UPDATE password_reset_tokens SET is_used = 1 WHERE user_id = ? AND is_used = 0', [userId]);

    const query = `
      INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, is_used, created_at)
      VALUES (?, ?, ?, ?, 0, NOW())
    `;

    await pool.execute(query, [id, userId, tokenHash, expiresAt]);
    return { id, userId, expiresAt };
  },

  /**
   * Find active token by plain token match
   */
  async findActiveTokenByUser(userId) {
    const [rows] = await pool.execute(
      'SELECT * FROM password_reset_tokens WHERE user_id = ? AND is_used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
      [userId]
    );
    return rows[0] || null;
  },

  /**
   * Mark token as used
   */
  async markAsUsed(tokenId) {
    await pool.execute('UPDATE password_reset_tokens SET is_used = 1 WHERE id = ?', [tokenId]);
  },
};
