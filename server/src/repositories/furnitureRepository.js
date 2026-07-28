import { pool, isInMemoryRelational, memoryDb, generateUUID } from '../db/mysql.js';

export const furnitureRepository = {
  async create(data) {
    const id = data._id || data.id || generateUUID();
    const now = new Date();

    const coordinates = data.location?.coordinates || [77.5946, 12.9716];
    const images = Array.isArray(data.images) ? data.images : [data.images || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc'];

    const rawOwner = data.ownerId || data.owner_id;
    const ownerId = typeof rawOwner === 'object' && rawOwner !== null ? String(rawOwner._id || rawOwner.id) : String(rawOwner);

    const row = {
      id,
      owner_id: ownerId,
      title: data.title,
      category: data.category,
      description: data.description,
      condition_state: data.condition || data.condition_state,
      age_years: Number(data.ageYears || data.age_years || 1),
      action_type: data.actionType || data.action_type,
      price: data.price !== undefined && data.price !== null ? Number(data.price) : null,
      status: data.status || 'AVAILABLE',
      material_type: data.materialType || data.material_type || 'mixed',
      requires_special_handling: data.requiresSpecialHandling ? 1 : 0,
      hazard_category: data.hazardCategory || data.hazard_category || null,
      longitude: Number(coordinates[0]),
      latitude: Number(coordinates[1]),
      address: data.location?.address || data.address || 'Bengaluru, India',
      images_json: JSON.stringify(images),
      est_weight_kg: Number(data.sustainabilityImpact?.estWeightKg || 15),
      co2_saved_estimate: Number(data.sustainabilityImpact?.co2SavedEstimate || 30),
      created_at: now,
      updated_at: now,
    };

    if (isInMemoryRelational) {
      memoryDb.furniture.set(id, row);
      return row;
    }

    const query = `
      INSERT INTO furniture (id, owner_id, title, category, description, condition_state, age_years, action_type, price, status, material_type, requires_special_handling, hazard_category, longitude, latitude, address, images_json, est_weight_kg, co2_saved_estimate, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await pool.execute(query, [
      row.id,
      row.owner_id,
      row.title,
      row.category,
      row.description,
      row.condition_state,
      row.age_years,
      row.action_type,
      row.price,
      row.status,
      row.material_type,
      row.requires_special_handling,
      row.hazard_category,
      row.longitude,
      row.latitude,
      row.address,
      row.images_json,
      row.est_weight_kg,
      row.co2_saved_estimate,
      row.created_at,
      row.updated_at,
    ]);

    return row;
  },

  async findById(id) {
    if (isInMemoryRelational) {
      return memoryDb.furniture.get(String(id)) || null;
    }

    const [rows] = await pool.execute('SELECT * FROM furniture WHERE id = ?', [String(id)]);
    return rows[0] || null;
  },

  async find(queryOptions = {}) {
    const { actionType, status, category, condition, city, minPrice, maxPrice, search, ownerId } = queryOptions;
    const targetOwner = typeof ownerId === 'object' && ownerId !== null ? String(ownerId._id || ownerId.id) : ownerId ? String(ownerId) : null;

    if (isInMemoryRelational) {
      const results = [];
      for (const item of memoryDb.furniture.values()) {
        if (actionType && item.action_type !== actionType) continue;
        if (status && item.status !== status) continue;
        if (category && category !== 'All' && item.category !== category) continue;
        if (condition && condition !== 'All' && item.condition_state !== condition) continue;
        if (targetOwner && item.owner_id !== targetOwner) continue;
        if (city && !item.address.toLowerCase().includes(city.toLowerCase())) continue;
        if (minPrice && (item.price === null || item.price < Number(minPrice))) continue;
        if (maxPrice && (item.price === null || item.price > Number(maxPrice))) continue;
        if (search) {
          const s = search.toLowerCase();
          const matchTitle = item.title.toLowerCase().includes(s);
          const matchDesc = item.description.toLowerCase().includes(s);
          if (!matchTitle && !matchDesc) continue;
        }
        results.push(item);
      }
      return results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    const whereClauses = [];
    const values = [];

    if (actionType) {
      whereClauses.push('action_type = ?');
      values.push(actionType);
    }
    if (status) {
      whereClauses.push('status = ?');
      values.push(status);
    }
    if (category && category !== 'All') {
      whereClauses.push('category = ?');
      values.push(category);
    }
    if (condition && condition !== 'All') {
      whereClauses.push('condition_state = ?');
      values.push(condition);
    }
    if (targetOwner) {
      whereClauses.push('owner_id = ?');
      values.push(targetOwner);
    }
    if (city) {
      whereClauses.push('address LIKE ?');
      values.push(`%${city}%`);
    }
    if (minPrice) {
      whereClauses.push('price >= ?');
      values.push(Number(minPrice));
    }
    if (maxPrice) {
      whereClauses.push('price <= ?');
      values.push(Number(maxPrice));
    }
    if (search) {
      whereClauses.push('(title LIKE ? OR description LIKE ?)');
      values.push(`%${search}%`, `%${search}%`);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const sql = `SELECT * FROM furniture ${whereSql} ORDER BY created_at DESC`;

    const [rows] = await pool.execute(sql, values);
    return rows;
  },

  async update(id, updates) {
    if (isInMemoryRelational) {
      const existing = memoryDb.furniture.get(String(id));
      if (!existing) return null;
      const updated = { ...existing, ...updates, updated_at: new Date() };
      memoryDb.furniture.set(String(id), updated);
      return updated;
    }

    const fields = [];
    const values = [];
    for (const [key, val] of Object.entries(updates)) {
      fields.push(`${key} = ?`);
      values.push(val);
    }
    values.push(String(id));

    await pool.execute(`UPDATE furniture SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
    return this.findById(id);
  },

  async delete(id) {
    if (isInMemoryRelational) {
      return memoryDb.furniture.delete(String(id));
    }
    await pool.execute('DELETE FROM furniture WHERE id = ?', [String(id)]);
    return true;
  },

  async count(queryOptions = {}) {
    const list = await this.find(queryOptions);
    return list.length;
  },
};
