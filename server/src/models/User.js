import { userRepository } from '../repositories/userRepository.js';

class UserModel {
  static formatUser(row) {
    if (!row) return null;
    const idStr = String(row.id);

    return {
      _id: idStr,
      id: idStr,
      toString: function () {
        return idStr;
      },
      toObject: function () {
        return { ...this };
      },
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      phone: row.phone,
      address: {
        street: row.street,
        city: row.city,
        state: row.state,
        zipCode: row.zip_code,
        country: row.country || 'India',
      },
      avatarUrl: row.avatar_url,
      isVerified: Boolean(row.is_verified),
      isSuspended: Boolean(row.is_suspended),
      verificationToken: row.verification_token,
      verificationTokenExpires: row.verification_token_expires,
      resetPasswordToken: row.reset_password_token,
      resetPasswordExpires: row.reset_password_expires,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  static async create(data) {
    const row = await userRepository.create(data);
    return this.formatUser(row);
  }

  static findOne(query) {
    const executor = async () => {
      if (query.email) {
        const row = await userRepository.findByEmail(query.email);
        return this.formatUser(row);
      }
      if (query.verificationToken) {
        const row = await userRepository.findByVerificationToken(query.verificationToken);
        return this.formatUser(row);
      }
      if (query.resetPasswordToken) {
        const row = await userRepository.findByResetToken(query.resetPasswordToken);
        return this.formatUser(row);
      }
      if (query._id || query.id) {
        const row = await userRepository.findById(query._id || query.id);
        return this.formatUser(row);
      }
      return null;
    };

    const queryObj = {
      _selectFields: null,
      select: function (fields) {
        this._selectFields = fields;
        return this;
      },
      then: function (resolve, reject) {
        executor().then(resolve).catch(reject);
      },
    };

    return queryObj;
  }

  static findById(id) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    const executor = async () => {
      const row = await userRepository.findById(targetId);
      return this.formatUser(row);
    };

    const queryObj = {
      _selectFields: null,
      select: function (fields) {
        this._selectFields = fields;
        return this;
      },
      then: function (resolve, reject) {
        executor().then(resolve).catch(reject);
      },
    };

    return queryObj;
  }

  static async findByIdAndUpdate(id, updates, options = {}) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    const dbUpdates = {};
    if (updates.isSuspended !== undefined) dbUpdates.is_suspended = updates.isSuspended ? 1 : 0;
    if (updates.isVerified !== undefined) dbUpdates.is_verified = updates.isVerified ? 1 : 0;
    if (updates.name) dbUpdates.name = updates.name;
    if (updates.phone) dbUpdates.phone = updates.phone;
    if (updates.passwordHash) dbUpdates.password_hash = updates.passwordHash;
    if (updates.verificationToken !== undefined) dbUpdates.verification_token = updates.verificationToken;
    if (updates.resetPasswordToken !== undefined) dbUpdates.reset_password_token = updates.resetPasswordToken;

    const row = await userRepository.update(targetId, dbUpdates);
    return this.formatUser(row);
  }

  static async countDocuments() {
    return userRepository.countAll();
  }
}

export default UserModel;
