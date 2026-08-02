import { createSmtpTransporter, getSmtpConfig } from '../config/smtp.js';
import { emailLogRepository } from '../repositories/emailLogRepository.js';
import { logger } from '../utils/logger.js';

class EmailQueueService {
  constructor() {
    this.queue = [];
    this.isProcessing = false;
  }

  getTransporter() {
    return createSmtpTransporter();
  }

  /**
   * Send Email Directly & Synchronously via Brevo SMTP
   */
  async sendDirect({ to, subject, html, template = 'CUSTOM' }) {
    const { from } = getSmtpConfig();
    const transporter = this.getTransporter();

    console.log('SMTP request sent');
    logger.info(`SMTP request sent to ${to} (Subject: "${subject}")`);

    try {
      const info = await transporter.sendMail({
        from,
        to,
        subject,
        html,
      });

      console.log('SMTP response received');
      console.log(`Email accepted: ${info.messageId}`);

      logger.info(`SMTP response received for ${to} - messageId: ${info.messageId}`);

      await emailLogRepository.logEmail({
        recipient: to,
        subject,
        template,
        status: 'SENT',
        provider: 'Brevo/SMTP',
      });

      return {
        success: true,
        messageId: info.messageId,
        response: info.response,
        accepted: info.accepted,
      };
    } catch (error) {
      console.error('❌ SMTP Delivery Failed:');
      console.error(error);
      logger.error(`❌ SMTP Delivery Failed for ${to}: ${error.message}`, { stack: error.stack });

      await emailLogRepository.logEmail({
        recipient: to,
        subject,
        template,
        status: 'FAILED',
        provider: 'Brevo/SMTP',
        errorMessage: error.message,
      });

      throw error;
    }
  }

  /**
   * Enqueue email job for non-blocking background dispatch
   */
  enqueue({ to, subject, html, template = 'CUSTOM', retries = 1 }) {
    const job = {
      id: `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      to,
      subject,
      html,
      template,
      retriesLeft: retries,
      createdAt: new Date(),
    };

    this.queue.push(job);
    logger.info(`📥 Enqueued Email Job [${job.id}] to ${to} (Subject: "${subject}")`);

    // Trigger queue processing asynchronously
    setImmediate(() => this.processNext());
    return job.id;
  }

  /**
   * Process next item in background queue
   */
  async processNext() {
    if (this.isProcessing || this.queue.length === 0) return;

    this.isProcessing = true;
    const job = this.queue.shift();

    try {
      await this.sendDirect({
        to: job.to,
        subject: job.subject,
        html: job.html,
        template: job.template,
      });
    } catch (error) {
      if (job.retriesLeft > 0) {
        job.retriesLeft -= 1;
        logger.warn(`🔁 Retrying Email Job [${job.id}] (${job.retriesLeft} retries remaining)...`);
        this.queue.push(job);
      }
    } finally {
      this.isProcessing = false;
      if (this.queue.length > 0) {
        setImmediate(() => this.processNext());
      }
    }
  }
}

export const emailQueueService = new EmailQueueService();
