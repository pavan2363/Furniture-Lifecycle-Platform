import { pool, generateUUID } from '../db/mysql.js';
import { dbService } from '../services/dbService.js';

const memoryPurchases = new Map();

export const purchaseRepository = {
  async create(data) {
    const id = data._id || data.id || generateUUID();
    const now = new Date();

    const rawFurniture = data.furnitureId || data.furniture_id;
    const furnitureId = typeof rawFurniture === 'object' && rawFurniture !== null ? String(rawFurniture._id || rawFurniture.id) : String(rawFurniture);

    const rawRequester = data.requesterId || data.requester_id;
    const requesterId = typeof rawRequester === 'object' && rawRequester !== null ? String(rawRequester._id || rawRequester.id) : String(rawRequester);

    const paymentDetails = data.paymentDetails ? JSON.stringify(data.paymentDetails) : null;

    const row = {
      id,
      furniture_id: furnitureId,
      requester_id: requesterId,
      offered_price: data.offeredPrice !== undefined ? Number(data.offeredPrice) : null,
      message: data.message || null,
      status: data.status || 'PENDING',
      payment_status: data.paymentStatus || data.payment_status || 'NOT_REQUIRED',
      payment_details_json: paymentDetails,
      created_at: now,
      updated_at: now,
    };

    memoryPurchases.set(id, row);

    if (dbService.isLiveConnected()) {
      const query = `
        INSERT INTO purchase_requests (id, furniture_id, requester_id, offered_price, message, status, payment_status, payment_details_json, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      await pool.execute(query, [
        row.id,
        row.furniture_id,
        row.requester_id,
        row.offered_price,
        row.message,
        row.status,
        row.payment_status,
        row.payment_details_json,
        row.created_at,
        row.updated_at,
      ]);
    }

    return row;
  },

  async findById(id) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    if (!dbService.isLiveConnected()) {
      const p = memoryPurchases.get(targetId);
      return p && !p.deleted_at ? p : null;
    }
    const [rows] = await pool.execute('SELECT * FROM purchase_requests WHERE id = ? AND deleted_at IS NULL', [targetId]);
    return rows[0] || null;
  },

  async findOne(query = {}) {
    const furnId = query.furnitureId || query.furniture_id;
    const reqId = query.requesterId || query.requester_id;
    const targetFurn = furnId ? String(furnId) : null;
    const targetReq = reqId ? String(reqId) : null;

    if (!dbService.isLiveConnected()) {
      for (const p of memoryPurchases.values()) {
        if (!p.deleted_at) {
          if (targetFurn && p.furniture_id !== targetFurn) continue;
          if (targetReq && p.requester_id !== targetReq) continue;
          return p;
        }
      }
      return null;
    }

    const whereClauses = ['deleted_at IS NULL'];
    const values = [];
    if (targetFurn) {
      whereClauses.push('furniture_id = ?');
      values.push(targetFurn);
    }
    if (targetReq) {
      whereClauses.push('requester_id = ?');
      values.push(targetReq);
    }

    const [rows] = await pool.execute(`SELECT * FROM purchase_requests WHERE ${whereClauses.join(' AND ')} LIMIT 1`, values);
    return rows[0] || null;
  },

  async findByBuyer(requesterId) {
    const targetId = String(requesterId);
    if (!dbService.isLiveConnected()) {
      return Array.from(memoryPurchases.values()).filter((p) => p.requester_id === targetId && !p.deleted_at);
    }
    const [rows] = await pool.execute('SELECT * FROM purchase_requests WHERE requester_id = ? AND deleted_at IS NULL', [targetId]);
    return rows;
  },

  async findByFurnitureIds(furnitureIds = []) {
    const ids = furnitureIds.map((id) => String(id));
    if (!dbService.isLiveConnected()) {
      return Array.from(memoryPurchases.values()).filter((p) => ids.includes(p.furniture_id) && !p.deleted_at);
    }
    if (ids.length === 0) return [];
    const placeholders = ids.map(() => '?').join(',');
    const [rows] = await pool.execute(`SELECT * FROM purchase_requests WHERE furniture_id IN (${placeholders}) AND deleted_at IS NULL`, ids);
    return rows;
  },

  async update(id, updates) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    if (!dbService.isLiveConnected()) {
      const p = memoryPurchases.get(targetId);
      if (p) {
        if (updates.status) p.status = updates.status;
        if (updates.payment_status) p.payment_status = updates.payment_status;
        if (updates.payment_details_json) p.payment_details_json = updates.payment_details_json;
        p.updated_at = new Date();
      }
      return p || null;
    }

    const fields = [];
    const values = [];
    for (const [key, val] of Object.entries(updates)) {
      fields.push(`${key} = ?`);
      values.push(val);
    }
    values.push(targetId);

    await pool.execute(`UPDATE purchase_requests SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
    return this.findById(targetId);
  },
};
