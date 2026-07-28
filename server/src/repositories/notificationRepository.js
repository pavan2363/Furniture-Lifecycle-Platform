import { pool, isInMemoryRelational, memoryDb, generateUUID } from '../db/mysql.js';

export const notificationRepository = {
  async create(data) {
    const id = data._id || data.id || generateUUID();
    const now = new Date();

    const row = {
      id,
      user_id: String(data.userId || data.user_id),
      title: data.title,
      message: data.message,
      type: data.type || 'SYSTEM',
      is_read: data.read || data.is_read ? 1 : 0,
      link: data.link || null,
      created_at: now,
      updated_at: now,
    };

    if (isInMemoryRelational) {
      memoryDb.notifications.set(id, row);
      return row;
    }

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

    return row;
  },

  async findByUserId(userId) {
    if (isInMemoryRelational) {
      const results = [];
      for (const n of memoryDb.notifications.values()) {
        if (n.user_id === String(userId)) results.push(n);
      }
      return results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    const [rows] = await pool.execute(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC',
      [String(userId)]
    );
    return rows;
  },

  async markAsRead(id, userId) {
    if (isInMemoryRelational) {
      const n = memoryDb.notifications.get(String(id));
      if (n && n.user_id === String(userId)) {
        n.is_read = 1;
        n.updated_at = new Date();
      }
      return n;
    }

    await pool.execute(
      'UPDATE notifications SET is_read = 1, updated_at = NOW() WHERE id = ? AND user_id = ?',
      [String(id), String(userId)]
    );
    return true;
  },

  async markAllAsRead(userId) {
    if (isInMemoryRelational) {
      for (const n of memoryDb.notifications.values()) {
        if (n.user_id === String(userId)) {
          n.is_read = 1;
          n.updated_at = new Date();
        }
      }
      return true;
    }

    await pool.execute(
      'UPDATE notifications SET is_read = 1, updated_at = NOW() WHERE user_id = ?',
      [String(userId)]
    );
    return true;
  },
};
