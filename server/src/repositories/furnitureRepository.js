import { pool, generateUUID } from '../db/mysql.js';
import { dbService } from '../services/dbService.js';

const memoryFurniture = new Map();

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

    memoryFurniture.set(id, row);

    if (dbService.isLiveConnected()) {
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
    }

    return row;
  },

  async findById(id) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    if (!dbService.isLiveConnected()) {
      const row = memoryFurniture.get(targetId);
      return row && !row.deleted_at ? row : null;
    }
    const [rows] = await pool.execute('SELECT * FROM furniture WHERE id = ? AND deleted_at IS NULL', [targetId]);
    return rows[0] || null;
  },

  async find(queryOptions = {}) {
    const { actionType, status, category, condition, city, search, ownerId } = queryOptions;
    const targetOwner = typeof ownerId === 'object' && ownerId !== null ? String(ownerId._id || ownerId.id) : ownerId ? String(ownerId) : null;

    if (!dbService.isLiveConnected()) {
      let items = Array.from(memoryFurniture.values()).filter((f) => !f.deleted_at);
      if (actionType) items = items.filter((f) => f.action_type === actionType);
      if (status) items = items.filter((f) => f.status === status);
      if (category && category !== 'All') items = items.filter((f) => f.category === category);
      if (condition) items = items.filter((f) => f.condition_state === condition);
      if (ownerId) items = items.filter((f) => f.owner_id === targetOwner);
      if (queryOptions.materialType) items = items.filter((f) => f.material_type === queryOptions.materialType);
      items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return items;
    }

    const whereClauses = ['deleted_at IS NULL'];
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
    if (condition) {
      whereClauses.push('condition_state = ?');
      values.push(condition);
    }
    if (city) {
      whereClauses.push('address LIKE ?');
      values.push(`%${city}%`);
    }
    if (ownerId) {
      whereClauses.push('owner_id = ?');
      values.push(targetOwner);
    }
    if (queryOptions.materialType) {
      whereClauses.push('material_type = ?');
      values.push(queryOptions.materialType);
    }
    if (search) {
      whereClauses.push('(title LIKE ? OR description LIKE ?)');
      values.push(`%${search}%`, `%${search}%`);
    }

    const sql = `SELECT * FROM furniture WHERE ${whereClauses.join(' AND ')} ORDER BY created_at DESC`;
    const [rows] = await pool.execute(sql, values);
    return rows;
  },

  async update(id, updates) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    if (!dbService.isLiveConnected()) {
      const row = memoryFurniture.get(targetId);
      if (row) {
        if (updates.status) row.status = updates.status;
        if (updates.title) row.title = updates.title;
        row.updated_at = new Date();
      }
      return row || null;
    }

    const fields = [];
    const values = [];
    for (const [key, val] of Object.entries(updates)) {
      fields.push(`${key} = ?`);
      values.push(val);
    }
    values.push(targetId);

    await pool.execute(`UPDATE furniture SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
    return this.findById(targetId);
  },

  async count(queryOptions = {}) {
    const rows = await this.find(queryOptions);
    return rows.length;
  },
};
