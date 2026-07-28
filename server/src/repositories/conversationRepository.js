import { pool, isInMemoryRelational, memoryDb, generateUUID } from '../db/mysql.js';

export const conversationRepository = {
  async createConversation(furnitureId, participantIds) {
    const id = generateUUID();
    const now = new Date();

    const convRow = {
      id,
      furniture_id: furnitureId ? String(furnitureId) : null,
      last_message: null,
      last_message_at: now,
      created_at: now,
      updated_at: now,
    };

    if (isInMemoryRelational) {
      memoryDb.conversations.set(id, convRow);
      for (const uid of participantIds) {
        memoryDb.conversation_participants.push({ conversation_id: id, user_id: String(uid) });
      }
      return convRow;
    }

    await pool.execute(
      'INSERT INTO conversations (id, furniture_id, last_message, last_message_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [convRow.id, convRow.furniture_id, convRow.last_message, convRow.last_message_at, convRow.created_at, convRow.updated_at]
    );

    for (const uid of participantIds) {
      await pool.execute(
        'INSERT INTO conversation_participants (conversation_id, user_id) VALUES (?, ?)',
        [id, String(uid)]
      );
    }

    return convRow;
  },

  async findConversation(furnitureId, participantIds) {
    if (isInMemoryRelational) {
      for (const conv of memoryDb.conversations.values()) {
        if (furnitureId && conv.furniture_id !== String(furnitureId)) continue;
        const pList = memoryDb.conversation_participants
          .filter((cp) => cp.conversation_id === conv.id)
          .map((cp) => cp.user_id);
        const matchAll = participantIds.every((uid) => pList.includes(String(uid)));
        if (matchAll) return conv;
      }
      return null;
    }

    const [rows] = await pool.execute(
      `SELECT c.* FROM conversations c
       JOIN conversation_participants cp ON c.id = cp.conversation_id
       WHERE c.furniture_id = ?
       GROUP BY c.id
       HAVING COUNT(DISTINCT cp.user_id) = ?`,
      [String(furnitureId), participantIds.length]
    );
    return rows[0] || null;
  },

  async findById(id) {
    if (isInMemoryRelational) {
      return memoryDb.conversations.get(String(id)) || null;
    }
    const [rows] = await pool.execute('SELECT * FROM conversations WHERE id = ?', [String(id)]);
    return rows[0] || null;
  },

  async getParticipants(conversationId) {
    if (isInMemoryRelational) {
      return memoryDb.conversation_participants
        .filter((cp) => cp.conversation_id === String(conversationId))
        .map((cp) => cp.user_id);
    }
    const [rows] = await pool.execute(
      'SELECT user_id FROM conversation_participants WHERE conversation_id = ?',
      [String(conversationId)]
    );
    return rows.map((r) => r.user_id);
  },

  async findUserConversations(userId) {
    if (isInMemoryRelational) {
      const convIds = memoryDb.conversation_participants
        .filter((cp) => cp.user_id === String(userId))
        .map((cp) => cp.conversation_id);
      const list = [];
      for (const cid of convIds) {
        const c = memoryDb.conversations.get(cid);
        if (c) list.push(c);
      }
      return list.sort((a, b) => new Date(b.last_message_at) - new Date(a.last_message_at));
    }

    const [rows] = await pool.execute(
      `SELECT c.* FROM conversations c
       JOIN conversation_participants cp ON c.id = cp.conversation_id
       WHERE cp.user_id = ?
       ORDER BY c.last_message_at DESC`,
      [String(userId)]
    );
    return rows;
  },

  async createMessage(conversationId, senderId, text) {
    const id = generateUUID();
    const now = new Date();

    const msgRow = {
      id,
      conversation_id: String(conversationId),
      sender_id: String(senderId),
      text,
      is_read: 0,
      created_at: now,
      updated_at: now,
    };

    if (isInMemoryRelational) {
      memoryDb.messages.set(id, msgRow);
      const conv = memoryDb.conversations.get(String(conversationId));
      if (conv) {
        conv.last_message = text;
        conv.last_message_at = now;
      }
      return msgRow;
    }

    await pool.execute(
      'INSERT INTO messages (id, conversation_id, sender_id, text, is_read, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [msgRow.id, msgRow.conversation_id, msgRow.sender_id, msgRow.text, msgRow.is_read, msgRow.created_at, msgRow.updated_at]
    );

    await pool.execute(
      'UPDATE conversations SET last_message = ?, last_message_at = NOW(), updated_at = NOW() WHERE id = ?',
      [text, String(conversationId)]
    );

    return msgRow;
  },

  async findMessages(conversationId) {
    if (isInMemoryRelational) {
      const list = [];
      for (const m of memoryDb.messages.values()) {
        if (m.conversation_id === String(conversationId)) list.push(m);
      }
      return list.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    }

    const [rows] = await pool.execute(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC',
      [String(conversationId)]
    );
    return rows;
  },
};
