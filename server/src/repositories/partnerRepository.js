import { pool, generateUUID } from '../db/mysql.js';
import { dbService } from '../services/dbService.js';

const memoryPartners = new Map();

export const partnerRepository = {
  async create(data) {
    const id = data._id || data.id || generateUUID();
    const now = new Date();

    const rawUserId = data.userId || data.user_id;
    const userId = typeof rawUserId === 'object' && rawUserId !== null ? String(rawUserId._id || rawUserId.id) : String(rawUserId);

    const docs = Array.isArray(data.documents) ? JSON.stringify(data.documents) : null;
    const categories = Array.isArray(data.acceptedCategories) ? JSON.stringify(data.acceptedCategories) : null;

    const row = {
      id,
      user_id: userId,
      partner_type: data.partnerType || data.partner_type,
      organization_name: data.organizationName || data.organization_name,
      registration_number: data.registrationNumber || data.registration_number,
      tax_exemption_no: data.taxExemptionNo || data.tax_exemption_no || null,
      verification_status: data.verificationStatus || data.verification_status || 'PENDING',
      verification_notes: data.verificationNotes || data.verification_notes || null,
      service_radius_km: Number(data.serviceRadiusKm || data.service_radius_km || 25),
      accepted_categories: categories,
      documents_json: docs,
      created_at: now,
      updated_at: now,
    };

    memoryPartners.set(id, row);

    if (dbService.isLiveConnected()) {
      const query = `
        INSERT INTO partners (id, user_id, partner_type, organization_name, registration_number, tax_exemption_no, verification_status, verification_notes, service_radius_km, accepted_categories, documents_json, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      await pool.execute(query, [
        row.id,
        row.user_id,
        row.partner_type,
        row.organization_name,
        row.registration_number,
        row.tax_exemption_no,
        row.verification_status,
        row.verification_notes,
        row.service_radius_km,
        row.accepted_categories,
        row.documents_json,
        row.created_at,
        row.updated_at,
      ]);
    }

    return row;
  },

  async findByUserId(userId) {
    const targetUserId = typeof userId === 'object' && userId !== null ? String(userId._id || userId.id) : String(userId);
    if (!dbService.isLiveConnected()) {
      for (const p of memoryPartners.values()) {
        if (p.user_id === targetUserId) return p;
      }
      return null;
    }
    const [rows] = await pool.execute('SELECT * FROM partners WHERE user_id = ?', [targetUserId]);
    return rows[0] || null;
  },

  async findById(id) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    if (!dbService.isLiveConnected()) {
      for (const p of memoryPartners.values()) {
        if (p.id === targetId || p.user_id === targetId) return p;
      }
      return null;
    }
    const [rows] = await pool.execute('SELECT * FROM partners WHERE id = ? OR user_id = ?', [targetId, targetId]);
    return rows[0] || null;
  },

  async findPending() {
    if (!dbService.isLiveConnected()) {
      return Array.from(memoryPartners.values()).filter((p) => p.verification_status === 'PENDING');
    }
    const [rows] = await pool.execute("SELECT * FROM partners WHERE verification_status = 'PENDING' ORDER BY created_at DESC");
    return rows;
  },

  async update(id, updates) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    if (!dbService.isLiveConnected()) {
      const p = await this.findById(targetId);
      if (p) {
        if (updates.verification_status) p.verification_status = updates.verification_status;
        if (updates.verification_notes) p.verification_notes = updates.verification_notes;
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
    values.push(targetId, targetId);

    await pool.execute(`UPDATE partners SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? OR user_id = ?`, values);
    return this.findById(targetId);
  },

  async countVerified() {
    if (!dbService.isLiveConnected()) {
      return Array.from(memoryPartners.values()).filter((p) => p.verification_status === 'VERIFIED').length;
    }
    const [rows] = await pool.execute("SELECT COUNT(*) as count FROM partners WHERE verification_status = 'VERIFIED'");
    return rows[0].count;
  },
};
