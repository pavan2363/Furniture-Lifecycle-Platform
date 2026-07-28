import { purchaseRepository } from '../repositories/purchaseRepository.js';
import Furniture from './Furniture.js';
import User from './User.js';

class PurchaseRequestModel {
  static formatRequest(row) {
    if (!row) return null;
    let paymentDetails = {};
    try {
      paymentDetails = typeof row.payment_details_json === 'string' ? JSON.parse(row.payment_details_json) : row.payment_details_json || {};
    } catch (e) {}

    return {
      _id: row.id,
      id: row.id,
      furnitureId: row.furniture_id,
      requesterId: row.requester_id,
      offeredPrice: row.offered_price !== null ? Number(row.offered_price) : undefined,
      message: row.message,
      status: row.status,
      paymentStatus: row.payment_status,
      paymentDetails,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      save: async function () {
        await purchaseRepository.update(row.id, {
          status: this.status,
          payment_status: this.paymentStatus,
        });
        return this;
      },
    };
  }

  static async create(data) {
    const row = await purchaseRepository.create(data);
    return this.formatRequest(row);
  }

  static async findOne(query) {
    const row = await purchaseRepository.findOne(query);
    return this.formatRequest(row);
  }

  static async findById(id) {
    const row = await purchaseRepository.findById(String(id));
    if (!row) return null;
    const req = this.formatRequest(row);
    req.populate = async (field) => {
      if (field === 'furnitureId') {
        req.furnitureId = await Furniture.findById(req.furnitureId);
      }
      return req;
    };
    return req;
  }

  static find(queryOptions = {}) {
    const executor = async () => {
      let rows = [];
      if (queryOptions.requesterId) {
        rows = await purchaseRepository.findByBuyer(queryOptions.requesterId);
      } else if (queryOptions.furnitureId && queryOptions.furnitureId.$in) {
        rows = await purchaseRepository.findByFurnitureIds(queryOptions.furnitureId.$in);
      } else {
        rows = await purchaseRepository.findByBuyer('');
      }
      return rows.map((r) => this.formatRequest(r));
    };

    const queryObj = {
      _populateFields: [],
      populate: function (field, select) {
        this._populateFields.push({ field, select });
        return this;
      },
      sort: function (sortOpt) {
        return this;
      },
      then: function (resolve, reject) {
        executor()
          .then(async (requests) => {
            for (const pop of this._populateFields) {
              if (pop.field === 'furnitureId') {
                for (let i = 0; i < requests.length; i++) {
                  requests[i].furnitureId = await Furniture.findById(requests[i].furnitureId);
                }
              }
              if (pop.field === 'requesterId') {
                for (let i = 0; i < requests.length; i++) {
                  requests[i].requesterId = await User.findById(requests[i].requesterId);
                }
              }
            }
            resolve(requests);
          })
          .catch(reject);
      },
    };

    return queryObj;
  }
}

export default PurchaseRequestModel;
