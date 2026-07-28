import { conversationRepository } from '../repositories/conversationRepository.js';
import User from './User.js';

class ConversationModel {
  static async formatConversation(row) {
    if (!row) return null;
    const participantIds = await conversationRepository.getParticipants(row.id);

    return {
      _id: row.id,
      id: row.id,
      furnitureId: row.furniture_id,
      participants: participantIds,
      lastMessage: row.last_message,
      lastMessageAt: row.last_message_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  static async create(data) {
    const row = await conversationRepository.createConversation(data.furnitureId, data.participants);
    return this.formatConversation(row);
  }

  static async findOne(query) {
    if (query.furnitureId && query.participants && query.participants.$all) {
      const row = await conversationRepository.findConversation(query.furnitureId, query.participants.$all);
      return this.formatConversation(row);
    }
    return null;
  }

  static async findById(id) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    const row = await conversationRepository.findById(targetId);
    return this.formatConversation(row);
  }

  static async findByIdAndUpdate(id, updates, options = {}) {
    const targetId = typeof id === 'object' && id !== null ? String(id._id || id.id) : String(id);
    const row = await conversationRepository.findById(targetId);
    if (row && updates.lastMessage) {
      row.last_message = updates.lastMessage;
      row.last_message_at = updates.lastMessageAt || new Date();
    }
    return this.formatConversation(row);
  }

  static find(query = {}) {
    const executor = async () => {
      let rows = [];
      if (query.participants && query.participants.$in) {
        rows = await conversationRepository.findUserConversations(query.participants.$in[0]);
      }
      return Promise.all(rows.map((r) => this.formatConversation(r)));
    };

    const queryObj = {
      _populateField: null,
      populate: function (field, select) {
        this._populateField = field;
        return this;
      },
      sort: function () {
        return this;
      },
      then: function (resolve, reject) {
        executor()
          .then(async (convs) => {
            if (this._populateField === 'participants') {
              for (let i = 0; i < convs.length; i++) {
                const fullParticipants = await Promise.all(
                  convs[i].participants.map((uid) => User.findById(uid))
                );
                convs[i].participants = fullParticipants;
              }
            }
            resolve(convs);
          })
          .catch(reject);
      },
    };

    return queryObj;
  }
}

export default ConversationModel;
