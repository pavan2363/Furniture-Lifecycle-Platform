import { furnitureRepository } from '../repositories/furnitureRepository.js';
import User from './User.js';

class FurnitureModel {
  static async formatFurniture(row) {
    if (!row) return null;
    const idStr = String(row.id);

    let images = [];
    try {
      images = typeof row.images_json === 'string' ? JSON.parse(row.images_json) : row.images_json;
    } catch (e) {
      images = [row.images_json];
    }

    const item = {
      _id: idStr,
      id: idStr,
      toString: function () {
        return idStr;
      },
      toObject: function () {
        return { ...this };
      },
      ownerId: row.owner_id,
      title: row.title,
      category: row.category,
      description: row.description,
      condition: row.condition_state,
      ageYears: row.age_years,
      actionType: row.action_type,
      price: row.price !== null ? Number(row.price) : undefined,
      status: row.status,
      materialType: row.material_type,
      requiresSpecialHandling: Boolean(row.requires_special_handling),
      hazardCategory: row.hazard_category,
      location: {
        type: 'Point',
        coordinates: [Number(row.longitude), Number(row.latitude)],
        address: row.address,
      },
      images,
      sustainabilityImpact: {
        estWeightKg: row.est_weight_kg,
        co2SavedEstimate: row.co2_saved_estimate,
      },
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      save: async function () {
        await furnitureRepository.update(row.id, {
          status: this.status,
          price: this.price,
          title: this.title,
          description: this.description,
        });
        return this;
      },
    };

    return item;
  }

  static async create(data) {
    const row = await furnitureRepository.create(data);
    return this.formatFurniture(row);
  }

  static async findById(id) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    const row = await furnitureRepository.findById(targetId);
    if (!row) return null;
    const item = await this.formatFurniture(row);

    item.populate = async (field, select) => {
      if (field === 'ownerId') {
        const owner = await User.findById(item.ownerId);
        item.ownerId = owner;
      }
      return item;
    };

    return item;
  }

  static find(queryOptions = {}) {
    const executor = async () => {
      const rows = await furnitureRepository.find(queryOptions);
      const items = await Promise.all(rows.map((r) => this.formatFurniture(r)));

      return items;
    };

    const queryObj = {
      _populateField: null,
      populate: function (field, select) {
        this._populateField = field;
        return this;
      },
      sort: function (sortOption) {
        this._sortOption = sortOption;
        return this;
      },
      skip: function (skipVal) {
        this._skipVal = skipVal;
        return this;
      },
      limit: function (limitVal) {
        this._limitVal = limitVal;
        return this;
      },
      distinct: async function (field) {
        const items = await executor();
        const set = new Set();
        for (const item of items) {
          if (item[field]) set.add(item[field]);
        }
        return Array.from(set);
      },
      then: function (resolve, reject) {
        executor()
          .then(async (items) => {
            if (this._populateField === 'ownerId') {
              for (let i = 0; i < items.length; i++) {
                const owner = await User.findById(items[i].ownerId);
                items[i].ownerId = owner;
              }
            }
            resolve(items);
          })
          .catch(reject);
      },
    };

    return queryObj;
  }

  static async findByIdAndUpdate(id, updates, options = {}) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    const dbUpdates = {};
    if (updates.status) dbUpdates.status = updates.status;
    if (updates.title) dbUpdates.title = updates.title;
    if (updates.price !== undefined) dbUpdates.price = updates.price;

    const row = await furnitureRepository.update(targetId, dbUpdates);
    return this.formatFurniture(row);
  }

  static async findByIdAndDelete(id) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    return furnitureRepository.delete(targetId);
  }

  static async countDocuments(queryOptions = {}) {
    return furnitureRepository.count(queryOptions);
  }
}

export default FurnitureModel;
