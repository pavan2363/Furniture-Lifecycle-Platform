import { notificationRepository } from '../repositories/notificationRepository.js';

class NotificationModel {
  static formatNotification(row) {
    if (!row) return null;
    return {
      _id: row.id,
      id: row.id,
      userId: row.user_id,
      title: row.title,
      message: row.message,
      type: row.type,
      read: Boolean(row.is_read),
      link: row.link,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  static async create(data) {
    const row = await notificationRepository.create(data);
    return this.formatNotification(row);
  }

  static find(queryOptions = {}) {
    const executor = async () => {
      const rows = await notificationRepository.findByUserId(queryOptions.userId);
      return rows.map((r) => this.formatNotification(r));
    };

    const queryObj = {
      sort: function () {
        return this;
      },
      limit: function () {
        return this;
      },
      then: function (resolve, reject) {
        executor().then(resolve).catch(reject);
      },
    };

    return queryObj;
  }

  static async updateMany(query, updates) {
    if (query.userId && updates.read !== undefined) {
      await notificationRepository.markAllAsRead(query.userId);
      return { acknowledged: true, modifiedCount: 1 };
    }
    return { acknowledged: true, modifiedCount: 0 };
  }

  static async findByIdAndUpdate(id, updates, options = {}) {
    if (updates.read !== undefined) {
      const row = await notificationRepository.markAsRead(id, updates.userId || '');
      return this.formatNotification(row);
    }
    return null;
  }
}

export default NotificationModel;
