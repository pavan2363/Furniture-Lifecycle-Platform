import { pool, isInMemoryRelational, memoryDb, generateUUID } from '../db/mysql.js';

class PickupScheduleModel {
  static formatPickup(row) {
    if (!row) return null;
    return {
      _id: row.id,
      id: row.id,
      furnitureId: row.furniture_id,
      requesterId: row.requester_id,
      partnerId: row.partner_id,
      pickupDate: row.pickup_date,
      timeSlot: row.time_slot,
      status: row.status,
      manifestUrl: row.manifest_url,
      taxReceiptUrl: row.tax_receipt_url,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      save: async function () {
        if (isInMemoryRelational) {
          const item = memoryDb.pickup_schedules.get(row.id);
          if (item) {
            item.status = this.status;
            item.manifest_url = this.manifestUrl;
            item.tax_receipt_url = this.taxReceiptUrl;
          }
          return this;
        }

        await pool.execute(
          'UPDATE pickup_schedules SET status = ?, manifest_url = ?, tax_receipt_url = ?, updated_at = NOW() WHERE id = ?',
          [this.status, this.manifestUrl || null, this.taxReceiptUrl || null, row.id]
        );
        return this;
      },
    };
  }

  static async create(data) {
    const id = data._id || data.id || generateUUID();
    const now = new Date();
    const row = {
      id,
      furniture_id: String(data.furnitureId || data.furniture_id),
      requester_id: String(data.requesterId || data.requester_id),
      partner_id: data.partnerId ? String(data.partnerId) : null,
      pickup_date: data.pickupDate || now,
      time_slot: data.timeSlot || 'MORNING_9_12',
      status: data.status || 'SCHEDULED',
      manifest_url: data.manifestUrl || null,
      tax_receipt_url: data.taxReceiptUrl || null,
      notes: data.notes || null,
      created_at: now,
      updated_at: now,
    };

    if (isInMemoryRelational) {
      memoryDb.pickup_schedules.set(id, row);
      return this.formatPickup(row);
    }

    await pool.execute(
      'INSERT INTO pickup_schedules (id, furniture_id, requester_id, partner_id, pickup_date, time_slot, status, manifest_url, tax_receipt_url, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [row.id, row.furniture_id, row.requester_id, row.partner_id, row.pickup_date, row.time_slot, row.status, row.manifest_url, row.tax_receipt_url, row.notes, row.created_at, row.updated_at]
    );

    return this.formatPickup(row);
  }

  static async findById(id) {
    if (isInMemoryRelational) {
      return this.formatPickup(memoryDb.pickup_schedules.get(String(id)));
    }
    const [rows] = await pool.execute('SELECT * FROM pickup_schedules WHERE id = ?', [String(id)]);
    return this.formatPickup(rows[0]);
  }

  static find(query = {}) {
    const executor = async () => {
      if (isInMemoryRelational) {
        const list = [];
        for (const p of memoryDb.pickup_schedules.values()) {
          if (query.furnitureId && p.furniture_id === String(query.furnitureId)) list.push(p);
          else if (query.requesterId && p.requester_id === String(query.requesterId)) list.push(p);
        }
        return list.map((p) => this.formatPickup(p));
      }

      let sql = 'SELECT * FROM pickup_schedules WHERE 1=1';
      const vals = [];
      if (query.furnitureId) {
        sql += ' AND furniture_id = ?';
        vals.push(String(query.furnitureId));
      }
      if (query.requesterId) {
        sql += ' AND requester_id = ?';
        vals.push(String(query.requesterId));
      }
      sql += ' ORDER BY created_at DESC';

      const [rows] = await pool.execute(sql, vals);
      return rows.map((p) => this.formatPickup(p));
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

export default PickupScheduleModel;
