import { pool, generateUUID } from '../db/mysql.js';
import { dbService } from '../services/dbService.js';

const memoryNotifications = new Map();

export const notificationRepository = {
  async create(data) {
    const id = data._id || data.id || generateUUID();
    const now = new Date();

    const rawUser = data.userId || data.user_id;
    const userId = typeof rawUser === 'object' && rawUser !== null ? String(rawUser._id || rawUser.id) : String(rawUser);

    const row = {
      id,
      user_id: userId,
      title: data.title,
      message: data.message,
      type: data.type || 'SYSTEM',
      is_read: data.isRead ? 1 : 0,
      link: data.link || null,
      created_at: now,
      updated_at: now,
    };

    memoryNotifications.set(id, row);

    if (dbService.isLiveConnected()) {
      const query = `
        INSERT INTO notifications (id, user_id, title, message, type, is_read, link, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      await pool.execute(query, [
        row.id,
        row.user_id,
        row.title,
        row.message,
        row.type,
        row.is_read,
        row.link,
        row.created_at,
        row.updated_at,
      ]);
    }

    return row;
  },

  async findByUserId(userId) {
    const targetUserId = typeof userId === 'object' && userId !== null ? String(userId._id || userId.id) : String(userId);
    if (!dbService.isLiveConnected()) {
      return Array.from(memoryNotifications.values())
        .filter((n) => n.user_id === targetUserId)
        .sort((a, b) => b.created_at - a.created_at);
    }
    const [rows] = await pool.execute('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC', [targetUserId]);
    return rows;
  },
};
