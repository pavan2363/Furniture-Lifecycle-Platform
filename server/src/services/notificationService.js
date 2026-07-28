import Notification from '../models/Notification.js';

/**
 * Multi-Channel Notification Service (In-App + Email Dispatch)
 */
export const notificationService = {
  /**
   * Create an in-app notification & dispatch email
   */
  async notify({ userId, title, message, type, link, email }) {
    try {
      // 1. Create In-App Notification document
      const notification = await Notification.create({
        userId,
        title,
        message,
        type: type || 'SYSTEM_ALERT',
        link: link || '/notifications',
        isRead: false,
      });

      // 2. Dispatch Email (Simulated Nodemailer / SMTP log output)
      if (email || userId) {
        this.sendEmailNotification({
          to: email || `user_${userId}@platform.org`,
          subject: `[Furniture LifeCycle] ${title}`,
          body: message,
          type,
        });
      }

      return notification;
    } catch (error) {
      console.error('Notification Service Error:', error);
    }
  },

  /**
   * Email Dispatcher (Simulates Nodemailer SMTP transport)
   */
  sendEmailNotification({ to, subject, body, type }) {
    console.log(`\n📧 [EMAIL DISPATCHED] To: ${to}`);
    console.log(`   Subject: ${subject}`);
    console.log(`   Body: ${body}`);
    console.log(`   Type: ${type} | Timestamp: ${new Date().toISOString()}\n`);
  },
};
