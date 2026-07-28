import { pool, isInMemoryRelational, memoryDb, generateUUID } from '../db/mysql.js';

class ReviewModel {
  static formatReview(row) {
    if (!row) return null;
    return {
      _id: row.id,
      id: row.id,
      targetUserId: row.target_user_id,
      reviewerId: row.reviewer_id,
      furnitureId: row.furniture_id,
      rating: Number(row.rating),
      comment: row.comment,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  static async create(data) {
    const id = data._id || data.id || generateUUID();
    const now = new Date();
    const row = {
      id,
      target_user_id: String(data.targetUserId || data.target_user_id),
      reviewer_id: String(data.reviewerId || data.reviewer_id),
      furniture_id: data.furnitureId ? String(data.furnitureId) : null,
      rating: Number(data.rating),
      comment: data.comment || null,
      created_at: now,
      updated_at: now,
    };

    if (isInMemoryRelational) {
      memoryDb.reviews.set(id, row);
      return this.formatReview(row);
    }

    await pool.execute(
      'INSERT INTO reviews (id, target_user_id, reviewer_id, furniture_id, rating, comment, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [row.id, row.target_user_id, row.reviewer_id, row.furniture_id, row.rating, row.comment, row.created_at, row.updated_at]
    );

    return this.formatReview(row);
  }

  static find(query = {}) {
    const executor = async () => {
      if (isInMemoryRelational) {
        const list = [];
        for (const r of memoryDb.reviews.values()) {
          if (query.targetUserId && r.target_user_id === String(query.targetUserId)) list.push(r);
        }
        return list.map((r) => this.formatReview(r));
      }

      const [rows] = await pool.execute(
        'SELECT * FROM reviews WHERE target_user_id = ? ORDER BY created_at DESC',
        [String(query.targetUserId)]
      );
      return rows.map((r) => this.formatReview(r));
    };

    const queryObj = {
      sort: function () {
        return this;
      },
      then: function (resolve, reject) {
        executor().then(resolve).catch(reject);
      },
    };

    return queryObj;
  }
}

export default ReviewModel;
