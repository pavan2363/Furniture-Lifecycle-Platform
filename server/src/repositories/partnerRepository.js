import { pool, isInMemoryRelational, memoryDb, generateUUID } from '../db/mysql.js';

export const partnerRepository = {
  async create(partnerData) {
    const id = partnerData._id || partnerData.id || generateUUID();
    const now = new Date();
    const partnerRow = {
      id,
      user_id: String(partnerData.userId || partnerData.user_id),
      partner_type: partnerData.partnerType || partnerData.partner_type,
      organization_name: partnerData.organizationName || partnerData.organization_name,
      registration_number: partnerData.registrationNumber || partnerData.registration_number,
      tax_exemption_no: partnerData.taxExemptionNo || partnerData.tax_exemption_no || null,
      verification_status: partnerData.verificationStatus || partnerData.verification_status || 'PENDING',
      verification_notes: partnerData.verificationNotes || partnerData.verification_notes || null,
      service_radius_km: partnerData.serviceRadiusKm || 25,
      accepted_categories: JSON.stringify(partnerData.acceptedCategories || []),
      documents_json: JSON.stringify(partnerData.documents || []),
      created_at: now,
      updated_at: now,
    };

    if (isInMemoryRelational) {
      memoryDb.partners.set(id, partnerRow);
      return partnerRow;
    }

    const query = `
      INSERT INTO partners (id, user_id, partner_type, organization_name, registration_number, tax_exemption_no, verification_status, verification_notes, service_radius_km, accepted_categories, documents_json, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await pool.execute(query, [
      partnerRow.id,
      partnerRow.user_id,
      partnerRow.partner_type,
      partnerRow.organization_name,
      partnerRow.registration_number,
      partnerRow.tax_exemption_no,
      partnerRow.verification_status,
      partnerRow.verification_notes,
      partnerRow.service_radius_km,
      partnerRow.accepted_categories,
      partnerRow.documents_json,
      partnerRow.created_at,
      partnerRow.updated_at,
    ]);

    return partnerRow;
  },

  async findByUserId(userId) {
    if (isInMemoryRelational) {
      for (const partner of memoryDb.partners.values()) {
        if (partner.user_id === String(userId)) return partner;
      }
      return null;
    }

    const [rows] = await pool.execute('SELECT * FROM partners WHERE user_id = ?', [String(userId)]);
    return rows[0] || null;
  },

  async findById(id) {
    if (isInMemoryRelational) {
      return memoryDb.partners.get(String(id)) || null;
    }

    const [rows] = await pool.execute('SELECT * FROM partners WHERE id = ?', [String(id)]);
    return rows[0] || null;
  },

  async findPending() {
    if (isInMemoryRelational) {
      const list = [];
      for (const p of memoryDb.partners.values()) {
        if (p.verification_status === 'PENDING') list.push(p);
      }
      return list;
    }

    const [rows] = await pool.execute('SELECT * FROM partners WHERE verification_status = "PENDING" ORDER BY created_at DESC');
    return rows;
  },

  async update(id, updates) {
    if (isInMemoryRelational) {
      const existing = memoryDb.partners.get(String(id));
      if (!existing) return null;
      const updated = { ...existing, ...updates, updated_at: new Date() };
      memoryDb.partners.set(String(id), updated);
      return updated;
    }

    const fields = [];
    const values = [];
    for (const [key, val] of Object.entries(updates)) {
      fields.push(`${key} = ?`);
      values.push(val);
    }
    values.push(String(id));

    await pool.execute(`UPDATE partners SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
    return this.findById(id);
  },

  async countVerified() {
    if (isInMemoryRelational) {
      let count = 0;
      for (const p of memoryDb.partners.values()) {
        if (p.verification_status === 'VERIFIED') count++;
      }
      return count;
    }

    const [rows] = await pool.execute('SELECT COUNT(*) as count FROM partners WHERE verification_status = "VERIFIED"');
    return rows[0].count;
  },
};
