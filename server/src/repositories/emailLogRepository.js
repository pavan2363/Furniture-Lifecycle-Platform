import { pool, generateUUID } from '../db/mysql.js';
import { dbService } from '../services/dbService.js';

const memoryLogs = new Map();

export const emailLogRepository = {
  async logEmail({ recipient, subject, template, status = 'SENT', provider = 'SMTP', errorMessage = null }) {
    const id = generateUUID();
    const now = new Date();

    const record = {
      id,
      recipient,
      subject,
      template,
      status,
      provider,
      sent_at: now,
      error_message: errorMessage,
    };

    memoryLogs.set(id, record);

    if (dbService.isLiveConnected()) {
      const query = `
        INSERT INTO email_logs (id, recipient, subject, template, status, provider, sent_at, error_message)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;
      try {
        await pool.execute(query, [id, recipient, subject, template, status, provider, now, errorMessage]);
      } catch (e) {
        console.error('Failed writing to email_logs table:', e.message);
      }
    }

    return id;
  },

  async findAll({ page = 1, limit = 20, status } = {}) {
    if (!dbService.isLiveConnected()) {
      let logs = Array.from(memoryLogs.values());
      if (status) logs = logs.filter((l) => l.status === status);
      logs.sort((a, b) => b.sent_at - a.sent_at);
      return {
        logs: logs.slice((Number(page) - 1) * Number(limit), Number(page) * Number(limit)),
        total: logs.length,
      };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const whereClauses = [];
    const values = [];

    if (status) {
      whereClauses.push('status = ?');
      values.push(status);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const sql = `SELECT * FROM email_logs ${whereSql} ORDER BY sent_at DESC LIMIT ${Number(limit)} OFFSET ${skip}`;

    const [rows] = await pool.execute(sql, values);
    const [countRows] = await pool.execute(`SELECT COUNT(*) as total FROM email_logs ${whereSql}`, values);

    return {
      logs: rows,
      total: countRows[0]?.total || 0,
    };
  },
};
