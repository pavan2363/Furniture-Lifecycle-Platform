import { pool, isInMemoryRelational, memoryDb, generateUUID } from '../db/mysql.js';

export const userRepository = {
  async create(userData) {
    const id = userData._id || userData.id || generateUUID();
    const now = new Date();
    const userRow = {
      id,
      name: userData.name,
      email: userData.email.toLowerCase().trim(),
      password_hash: userData.passwordHash || userData.password_hash,
      role: userData.role || 'CUSTOMER',
      phone: userData.phone || null,
      street: userData.address?.street || null,
      city: userData.address?.city || null,
      state: userData.address?.state || null,
      zip_code: userData.address?.zipCode || null,
      country: userData.address?.country || 'India',
      avatar_url: userData.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=250&q=80',
      is_verified: userData.isVerified ? 1 : 0,
      is_suspended: userData.isSuspended ? 1 : 0,
      verification_token: userData.verificationToken || null,
      verification_token_expires: userData.verificationTokenExpires || null,
      reset_password_token: userData.resetPasswordToken || null,
      reset_password_expires: userData.resetPasswordExpires || null,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    };

    if (isInMemoryRelational) {
      memoryDb.users.set(id, userRow);
      return userRow;
    }

    const query = `
      INSERT INTO users (id, name, email, password_hash, role, phone, street, city, state, zip_code, country, avatar_url, is_verified, is_suspended, verification_token, verification_token_expires, reset_password_token, reset_password_expires, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await pool.execute(query, [
      userRow.id,
      userRow.name,
      userRow.email,
      userRow.password_hash,
      userRow.role,
      userRow.phone,
      userRow.street,
      userRow.city,
      userRow.state,
      userRow.zip_code,
      userRow.country,
      userRow.avatar_url,
      userRow.is_verified,
      userRow.is_suspended,
      userRow.verification_token,
      userRow.verification_token_expires,
      userRow.reset_password_token,
      userRow.reset_password_expires,
      userRow.created_at,
      userRow.updated_at,
    ]);

    return userRow;
  },

  async findByEmail(email) {
    const cleanEmail = email.toLowerCase().trim();
    if (isInMemoryRelational) {
      for (const user of memoryDb.users.values()) {
        if (user.email === cleanEmail && !user.deleted_at) return user;
      }
      return null;
    }

    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ? AND deleted_at IS NULL', [cleanEmail]);
    return rows[0] || null;
  },

  async findById(id) {
    if (isInMemoryRelational) {
      const u = memoryDb.users.get(String(id));
      return u && !u.deleted_at ? u : null;
    }

    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ? AND deleted_at IS NULL', [String(id)]);
    return rows[0] || null;
  },

  async findByVerificationToken(token) {
    if (isInMemoryRelational) {
      for (const user of memoryDb.users.values()) {
        if (user.verification_token === token && !user.deleted_at) return user;
      }
      return null;
    }

    const [rows] = await pool.execute('SELECT * FROM users WHERE verification_token = ? AND deleted_at IS NULL', [token]);
    return rows[0] || null;
  },

  async findByResetToken(token) {
    if (isInMemoryRelational) {
      for (const user of memoryDb.users.values()) {
        if (user.reset_password_token === token && !user.deleted_at) return user;
      }
      return null;
    }

    const [rows] = await pool.execute('SELECT * FROM users WHERE reset_password_token = ? AND deleted_at IS NULL', [token]);
    return rows[0] || null;
  },

  async update(id, updates) {
    if (isInMemoryRelational) {
      const existing = memoryDb.users.get(String(id));
      if (!existing) return null;
      const updated = { ...existing, ...updates, updated_at: new Date() };
      memoryDb.users.set(String(id), updated);
      return updated;
    }

    const fields = [];
    const values = [];
    for (const [key, val] of Object.entries(updates)) {
      fields.push(`${key} = ?`);
      values.push(val);
    }
    values.push(String(id));

    await pool.execute(`UPDATE users SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
    return this.findById(id);
  },

  async countAll() {
    if (isInMemoryRelational) {
      let count = 0;
      for (const u of memoryDb.users.values()) {
        if (!u.deleted_at) count++;
      }
      return count;
    }
    const [rows] = await pool.execute('SELECT COUNT(*) as count FROM users WHERE deleted_at IS NULL');
    return rows[0].count;
  },
};
