import { pool, isInMemoryRelational, memoryDb, generateUUID } from '../db/mysql.js';

export const purchaseRepository = {
  async create(data) {
    const id = data._id || data.id || generateUUID();
    const now = new Date();

    const row = {
      id,
      furniture_id: String(data.furnitureId || data.furniture_id),
      requester_id: String(data.requesterId || data.requester_id),
      offered_price: data.offeredPrice !== undefined ? Number(data.offeredPrice) : null,
      message: data.message || null,
      status: data.status || 'PENDING',
      payment_status: data.paymentStatus || data.payment_status || 'NOT_REQUIRED',
      payment_details_json: JSON.stringify(data.paymentDetails || {}),
      created_at: now,
      updated_at: now,
    };

    if (isInMemoryRelational) {
      memoryDb.purchase_requests.set(id, row);
      return row;
    }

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

    return row;
  },

  async findById(id) {
    if (isInMemoryRelational) {
      return memoryDb.purchase_requests.get(String(id)) || null;
    }
    const [rows] = await pool.execute('SELECT * FROM purchase_requests WHERE id = ?', [String(id)]);
    return rows[0] || null;
  },

  async findOne(query) {
    const { furnitureId, requesterId, status } = query;
    if (isInMemoryRelational) {
      for (const pr of memoryDb.purchase_requests.values()) {
        if (furnitureId && pr.furniture_id !== String(furnitureId)) continue;
        if (requesterId && pr.requester_id !== String(requesterId)) continue;
        if (status && pr.status !== status) continue;
        return pr;
      }
      return null;
    }

    const [rows] = await pool.execute(
      'SELECT * FROM purchase_requests WHERE furniture_id = ? AND requester_id = ? AND status = ? LIMIT 1',
      [String(furnitureId), String(requesterId), status]
    );
    return rows[0] || null;
  },

  async findByBuyer(buyerId) {
    if (isInMemoryRelational) {
      const results = [];
      for (const pr of memoryDb.purchase_requests.values()) {
        if (pr.requester_id === String(buyerId)) results.push(pr);
      }
      return results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    const [rows] = await pool.execute(
      'SELECT * FROM purchase_requests WHERE requester_id = ? ORDER BY created_at DESC',
      [String(buyerId)]
    );
    return rows;
  },

  async findByFurnitureIds(furnitureIds) {
    const idSet = new Set(furnitureIds.map(String));
    if (isInMemoryRelational) {
      const results = [];
      for (const pr of memoryDb.purchase_requests.values()) {
        if (idSet.has(pr.furniture_id)) results.push(pr);
      }
      return results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    if (furnitureIds.length === 0) return [];
    const placeholders = furnitureIds.map(() => '?').join(',');
    const [rows] = await pool.execute(
      `SELECT * FROM purchase_requests WHERE furniture_id IN (${placeholders}) ORDER BY created_at DESC`,
      furnitureIds.map(String)
    );
    return rows;
  },

  async update(id, updates) {
    if (isInMemoryRelational) {
      const existing = memoryDb.purchase_requests.get(String(id));
      if (!existing) return null;
      const updated = { ...existing, ...updates, updated_at: new Date() };
      memoryDb.purchase_requests.set(String(id), updated);
      return updated;
    }

    const fields = [];
    const values = [];
    for (const [key, val] of Object.entries(updates)) {
      fields.push(`${key} = ?`);
      values.push(val);
    }
    values.push(String(id));

    await pool.execute(`UPDATE purchase_requests SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
    return this.findById(id);
  },
};
