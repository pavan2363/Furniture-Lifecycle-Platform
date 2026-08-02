import { pool, generateUUID } from '../db/mysql.js';

class PickupScheduleModel {
  static async create(data) {
    const id = generateUUID();
    const now = new Date();

    const furnitureId = typeof data.furnitureId === 'object' ? String(data.furnitureId._id || data.furnitureId.id) : String(data.furnitureId);
    const requesterId = typeof data.requesterId === 'object' ? String(data.requesterId._id || data.requesterId.id) : String(data.requesterId);
    const partnerId = data.partnerId ? (typeof data.partnerId === 'object' ? String(data.partnerId._id || data.partnerId.id) : String(data.partnerId)) : null;

    const row = {
      id,
      furniture_id: furnitureId,
      requester_id: requesterId,
      partner_id: partnerId,
      pickup_date: data.pickupDate || new Date().toISOString().split('T')[0],
      time_slot: data.timeSlot || 'MORNING_9_12',
      status: data.status || 'SCHEDULED',
      manifest_url: data.manifestUrl || null,
      tax_receipt_url: data.taxReceiptUrl || null,
      notes: data.notes || '',
      created_at: now,
      updated_at: now,
    };

    const query = `
      INSERT INTO pickup_schedules (id, furniture_id, requester_id, partner_id, pickup_date, time_slot, status, manifest_url, tax_receipt_url, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await pool.execute(query, [
      row.id,
      row.furniture_id,
      row.requester_id,
      row.partner_id,
      row.pickup_date,
      row.time_slot,
      row.status,
      row.manifest_url,
      row.tax_receipt_url,
      row.notes,
      row.created_at,
      row.updated_at,
    ]);

    return {
      _id: id,
      id,
      furnitureId,
      requesterId,
      partnerId,
      pickupDate: row.pickup_date,
      timeSlot: row.time_slot,
      status: row.status,
      manifestUrl: row.manifest_url,
      taxReceiptUrl: row.tax_receipt_url,
      notes: row.notes,
      createdAt: now,
      updatedAt: now,
    };
  }

  static async findOne(query = {}) {
    const whereClauses = [];
    const values = [];

    if (query.furnitureId) {
      whereClauses.push('furniture_id = ?');
      values.push(typeof query.furnitureId === 'object' ? String(query.furnitureId._id || query.furnitureId.id) : String(query.furnitureId));
    }
    if (query.status) {
      whereClauses.push('status = ?');
      values.push(query.status);
    }

    if (whereClauses.length === 0) return null;

    const [rows] = await pool.execute(
      `SELECT * FROM pickup_schedules WHERE ${whereClauses.join(' AND ')} ORDER BY created_at DESC LIMIT 1`,
      values
    );

    if (rows.length === 0) return null;
    const r = rows[0];

    return {
      _id: r.id,
      id: r.id,
      furnitureId: r.furniture_id,
      requesterId: r.requester_id,
      partnerId: r.partner_id,
      pickupDate: r.pickup_date,
      timeSlot: r.time_slot,
      status: r.status,
      manifestUrl: r.manifest_url,
      taxReceiptUrl: r.tax_receipt_url,
      notes: r.notes,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}

export default PickupScheduleModel;
