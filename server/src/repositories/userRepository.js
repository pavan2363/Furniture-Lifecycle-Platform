import { pool, generateUUID } from '../db/mysql.js';
import { dbService } from '../services/dbService.js';

const memoryUsers = new Map();

export const userRepository = {
  async create(data) {
    const id = data._id || data.id || generateUUID();
    const now = new Date();
    const cleanEmail = data.email.toLowerCase().trim();

    if (!dbService.isLiveConnected()) {
      const user = {
        id,
        _id: id,
        name: data.name,
        email: cleanEmail,
        password_hash: data.passwordHash || data.password_hash,
        role: data.role || 'CUSTOMER',
        phone: data.phone || null,
        street: data.street || null,
        city: data.city || null,
        state: data.state || null,
        zip_code: data.zipCode || data.zip_code || null,
        country: data.country || 'India',
        avatar_url: data.avatarUrl || data.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=250&q=80',
        is_verified: data.isVerified ? 1 : 0,
        is_suspended: data.isSuspended ? 1 : 0,
        created_at: now,
        updated_at: now,
      };
      memoryUsers.set(id, user);
      return user;
    }

    const query = `
      INSERT INTO users (id, name, email, password_hash, role, phone, street, city, state, zip_code, country, avatar_url, is_verified, is_suspended, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      id,
      data.name,
      cleanEmail,
      data.passwordHash || data.password_hash,
      data.role || 'CUSTOMER',
      data.phone || null,
      data.street || null,
      data.city || null,
      data.state || null,
      data.zipCode || data.zip_code || null,
      data.country || 'India',
      data.avatarUrl || data.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=250&q=80',
      data.isVerified ? 1 : 0,
      data.isSuspended ? 1 : 0,
      now,
      now,
    ];

    try {
      await pool.execute(query, values);
      const createdUser = await this.findById(id);
      return createdUser;
    } catch (error) {
      console.error('\n❌ SQL Error during registration:');
      console.error(`Exact Reason: ${error.message}`);
      throw error;
    }
  },

  async findByEmail(email) {
    const cleanEmail = email ? email.toLowerCase().trim() : '';
    if (!dbService.isLiveConnected()) {
      for (const u of memoryUsers.values()) {
        if (u.email === cleanEmail && !u.deleted_at) return u;
      }
      return null;
    }
    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ? AND deleted_at IS NULL', [cleanEmail]);
    return rows[0] || null;
  },

  async findById(id) {
    if (!dbService.isLiveConnected()) {
      const u = memoryUsers.get(String(id));
      return u && !u.deleted_at ? u : null;
    }
    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ? AND deleted_at IS NULL', [String(id)]);
    return rows[0] || null;
  },

  async update(id, updates) {
    const targetId = String(id);
    if (!dbService.isLiveConnected()) {
      const u = memoryUsers.get(targetId);
      if (u) {
        if (updates.is_verified !== undefined) u.is_verified = updates.is_verified ? 1 : 0;
        if (updates.is_suspended !== undefined) u.is_suspended = updates.is_suspended ? 1 : 0;
        u.updated_at = new Date();
      }
      return u || null;
    }

    const fields = [];
    const values = [];
    for (const [key, val] of Object.entries(updates)) {
      fields.push(`${key} = ?`);
      values.push(val);
    }
    values.push(targetId);

    await pool.execute(`UPDATE users SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
    return this.findById(targetId);
  },

  async findAll() {
    if (!dbService.isLiveConnected()) {
      return Array.from(memoryUsers.values()).filter((u) => !u.deleted_at);
    }
    const [rows] = await pool.execute('SELECT * FROM users WHERE deleted_at IS NULL ORDER BY created_at DESC');
    return rows;
  },

  async countAll() {
    if (!dbService.isLiveConnected()) {
      return Array.from(memoryUsers.values()).filter((u) => !u.deleted_at).length;
    }
    const [rows] = await pool.execute('SELECT COUNT(*) as count FROM users WHERE deleted_at IS NULL');
    return rows[0]?.count || 0;
  },
};
