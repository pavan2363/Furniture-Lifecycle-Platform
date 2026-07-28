import { conversationRepository } from '../repositories/conversationRepository.js';

class MessageModel {
  static formatMessage(row) {
    if (!row) return null;
    return {
      _id: row.id,
      id: row.id,
      conversationId: row.conversation_id,
      senderId: row.sender_id,
      text: row.text,
      read: Boolean(row.is_read),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  static async create(data) {
    const row = await conversationRepository.createMessage(data.conversationId, data.senderId, data.text);
    return this.formatMessage(row);
  }

  static find(query = {}) {
    const executor = async () => {
      const rows = await conversationRepository.findMessages(query.conversationId);
      return rows.map((r) => this.formatMessage(r));
    };

    const queryObj = {
      sort: function () {
        return this;
      },
      then: function (resolve, reject) {
        executor().then(resolve).catch(reject);
      },
    };

    return queryObj;
  }
}

export default MessageModel;
