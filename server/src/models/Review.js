import { pool, generateUUID } from '../db/mysql.js';

class ReviewModel {
  static async create(data) {
    const id = generateUUID();
    const now = new Date();

    const targetUserId = typeof data.targetUserId === 'object' ? String(data.targetUserId._id || data.targetUserId.id) : String(data.targetUserId);
    const reviewerId = typeof data.reviewerId === 'object' ? String(data.reviewerId._id || data.reviewerId.id) : String(data.reviewerId);
    const furnitureId = data.furnitureId ? (typeof data.furnitureId === 'object' ? String(data.furnitureId._id || data.furnitureId.id) : String(data.furnitureId)) : null;

    const row = {
      id,
      target_user_id: targetUserId,
      reviewer_id: reviewerId,
      furniture_id: furnitureId,
      rating: Number(data.rating),
      comment: data.comment || '',
      created_at: now,
      updated_at: now,
    };

    const query = `
      INSERT INTO reviews (id, target_user_id, reviewer_id, furniture_id, rating, comment, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await pool.execute(query, [
      row.id,
      row.target_user_id,
      row.reviewer_id,
      row.furniture_id,
      row.rating,
      row.comment,
      row.created_at,
      row.updated_at,
    ]);

    return {
      _id: id,
      id,
      targetUserId,
      reviewerId,
      furnitureId,
      rating: Number(data.rating),
      comment: data.comment,
      createdAt: now,
      updatedAt: now,
    };
  }

  static async find(query = {}) {
    const targetUserId = typeof query.targetUserId === 'object' ? String(query.targetUserId._id || query.targetUserId.id) : query.targetUserId ? String(query.targetUserId) : null;
    if (!targetUserId) return [];

    const [rows] = await pool.execute('SELECT * FROM reviews WHERE target_user_id = ? ORDER BY created_at DESC', [targetUserId]);
    return rows.map((r) => ({
      _id: r.id,
      id: r.id,
      targetUserId: r.target_user_id,
      reviewerId: r.reviewer_id,
      furnitureId: r.furniture_id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }
}

export default ReviewModel;
