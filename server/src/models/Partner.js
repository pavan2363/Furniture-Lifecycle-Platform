import { partnerRepository } from '../repositories/partnerRepository.js';
import User from './User.js';

class PartnerModel {
  static formatPartner(row) {
    if (!row) return null;
    let acceptedCategories = [];
    let documents = [];
    try {
      acceptedCategories = row.accepted_categories ? JSON.parse(row.accepted_categories) : [];
    } catch (e) {}
    try {
      documents = row.documents_json ? JSON.parse(row.documents_json) : [];
    } catch (e) {}

    return {
      _id: row.id,
      id: row.id,
      userId: row.user_id,
      partnerType: row.partner_type,
      organizationName: row.organization_name,
      registrationNumber: row.registration_number,
      taxExemptionNo: row.tax_exemption_no,
      verificationStatus: row.verification_status,
      verificationNotes: row.verification_notes,
      serviceRadiusKm: row.service_radius_km,
      acceptedCategories,
      documents,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      save: async function () {
        await partnerRepository.update(row.id, {
          verification_status: this.verificationStatus,
          verification_notes: this.verificationNotes,
        });
        return this;
      },
    };
  }

  static async create(data) {
    const row = await partnerRepository.create(data);
    return this.formatPartner(row);
  }

  static async findOne(query) {
    if (query.userId) {
      const row = await partnerRepository.findByUserId(String(query.userId));
      return this.formatPartner(row);
    }
    return null;
  }

  static async findById(id) {
    const row = await partnerRepository.findById(String(id));
    return this.formatPartner(row);
  }

  static async find(query = {}) {
    if (query.verificationStatus === 'PENDING') {
      const rows = await partnerRepository.findPending();
      const partners = [];
      for (const row of rows) {
        const p = this.formatPartner(row);
        const userObj = await User.findById(p.userId);
        p.userId = userObj; // Mongoose populate simulation
        partners.push(p);
      }

      // Support chaining `.populate('userId')` and `.sort()`
      const result = partners;
      result.populate = () => result;
      result.sort = () => result;
      return result;
    }

    return [];
  }

  static async findByIdAndUpdate(id, updates, options = {}) {
    const dbUpdates = {};
    if (updates.verificationStatus) dbUpdates.verification_status = updates.verificationStatus;
    if (updates.verificationNotes) dbUpdates.verification_notes = updates.verificationNotes;

    const row = await partnerRepository.update(String(id), dbUpdates);
    return this.formatPartner(row);
  }

  static async countDocuments(query = {}) {
    if (query.verificationStatus === 'VERIFIED') {
      return partnerRepository.countVerified();
    }
    return 0;
  }
}

export default PartnerModel;
