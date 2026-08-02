import { pool, generateUUID } from '../db/mysql.js';
import { dbService } from '../services/dbService.js';

const memoryConversations = new Map();
const memoryMessages = new Map();
const memoryParticipants = new Map(); // convId -> Set(userId)

export const conversationRepository = {
  async getParticipants(convId) {
    const targetId = String(convId);
    if (!dbService.isLiveConnected()) {
      const set = memoryParticipants.get(targetId);
      return set ? Array.from(set) : [];
    }
    const [rows] = await pool.execute('SELECT user_id FROM conversation_participants WHERE conversation_id = ?', [targetId]);
    return rows.map((r) => r.user_id);
  },

  async createConversation(furnitureId, participants = []) {
    const id = generateUUID();
    const now = new Date();
    const furnId = furnitureId ? String(furnitureId) : null;
    const cleanParticipants = participants.map((p) => (typeof p === 'object' && p !== null ? String(p._id || p.id) : String(p)));

    const conv = {
      id,
      furniture_id: furnId,
      last_message: null,
      last_message_at: now,
      created_at: now,
      updated_at: now,
    };

    memoryConversations.set(id, conv);
    memoryParticipants.set(id, new Set(cleanParticipants));

    if (dbService.isLiveConnected()) {
      await pool.execute('INSERT INTO conversations (id, furniture_id, created_at, updated_at) VALUES (?, ?, ?, ?)', [
        id,
        furnId,
        now,
        now,
      ]);
      for (const uid of cleanParticipants) {
        await pool.execute('INSERT INTO conversation_participants (conversation_id, user_id) VALUES (?, ?)', [id, uid]);
      }
    }

    return conv;
  },

  async findConversation(furnitureId, participants = []) {
    const furnId = furnitureId ? String(furnitureId) : null;
    const cleanParticipants = participants.map((p) => (typeof p === 'object' && p !== null ? String(p._id || p.id) : String(p)));

    if (!dbService.isLiveConnected()) {
      for (const [convId, conv] of memoryConversations.entries()) {
        if (conv.furniture_id === furnId) {
          const parts = memoryParticipants.get(convId);
          if (parts && cleanParticipants.every((p) => parts.has(p))) {
            return conv;
          }
        }
      }
      return null;
    }

    if (cleanParticipants.length < 2) return null;

    const [existingRows] = await pool.execute(
      `
      SELECT c.id FROM conversations c
      JOIN conversation_participants cp1 ON c.id = cp1.conversation_id AND cp1.user_id = ?
      JOIN conversation_participants cp2 ON c.id = cp2.conversation_id AND cp2.user_id = ?
      WHERE c.furniture_id <=> ?
    `,
      [cleanParticipants[0], cleanParticipants[1], furnId]
    );

    if (existingRows.length > 0) {
      return this.findById(existingRows[0].id);
    }
    return null;
  },

  async findOrCreate(furnitureId, p1, p2) {
    const existing = await this.findConversation(furnitureId, [p1, p2]);
    if (existing) return existing;
    return this.createConversation(furnitureId, [p1, p2]);
  },

  async findUserConversations(userId) {
    const targetId = String(userId);
    if (!dbService.isLiveConnected()) {
      const result = [];
      for (const [convId, parts] of memoryParticipants.entries()) {
        if (parts.has(targetId)) {
          const c = memoryConversations.get(convId);
          if (c) result.push(c);
        }
      }
      return result;
    }

    const [rows] = await pool.execute(
      `
      SELECT c.* FROM conversations c
      JOIN conversation_participants cp ON c.id = cp.conversation_id
      WHERE cp.user_id = ?
      ORDER BY c.last_message_at DESC
    `,
      [targetId]
    );
    return rows;
  },

  async findById(id) {
    const targetId = String(id);
    if (!dbService.isLiveConnected()) {
      return memoryConversations.get(targetId) || null;
    }
    const [rows] = await pool.execute('SELECT * FROM conversations WHERE id = ?', [targetId]);
    return rows[0] || null;
  },

  async createMessage(dataOrConvId, senderIdParam, textParam) {
    let convId, senderId, msgText;

    if (typeof dataOrConvId === 'object' && dataOrConvId !== null) {
      convId = String(dataOrConvId.conversationId || dataOrConvId.conversation_id);
      const rawSender = dataOrConvId.senderId || dataOrConvId.sender_id || dataOrConvId.sender;
      senderId = typeof rawSender === 'object' && rawSender !== null ? String(rawSender._id || rawSender.id) : String(rawSender);
      msgText = dataOrConvId.text || dataOrConvId.message || '';
    } else {
      convId = String(dataOrConvId);
      senderId = String(senderIdParam);
      msgText = String(textParam || '');
    }

    const id = generateUUID();
    const now = new Date();

    const row = {
      id,
      conversation_id: convId,
      sender_id: senderId,
      text: msgText,
      is_read: 0,
      created_at: now,
      updated_at: now,
    };

    memoryMessages.set(id, row);

    if (dbService.isLiveConnected()) {
      const query = `
        INSERT INTO messages (id, conversation_id, sender_id, text, is_read, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;
      await pool.execute(query, [id, convId, senderId, msgText, 0, now, now]);
      await pool.execute('UPDATE conversations SET last_message = ?, last_message_at = ?, updated_at = ? WHERE id = ?', [
        msgText,
        now,
        now,
        convId,
      ]);
    }

    return row;
  },

  async findMessages(conversationId) {
    const targetId = String(conversationId);
    if (!dbService.isLiveConnected()) {
      return Array.from(memoryMessages.values())
        .filter((m) => m.conversation_id === targetId)
        .sort((a, b) => a.created_at - b.created_at);
    }
    const [rows] = await pool.execute('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC', [targetId]);
    return rows;
  },
};
