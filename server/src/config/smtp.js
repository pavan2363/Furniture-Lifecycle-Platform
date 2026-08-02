import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), 'server/.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

let transporterInstance = null;

/**
 * Configure Nodemailer Transport for Brevo SMTP from .env
 */
export const createSmtpTransporter = () => {
  if (transporterInstance) return transporterInstance;

  const host = process.env.SMTP_HOST || 'smtp-relay.brevo.com';
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';

  transporterInstance = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true for 465, false for 587/25
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  return transporterInstance;
};

/**
 * Verify SMTP Connection Credentials via transporter.verify()
 */
export const verifySmtpConnection = async () => {
  const transporter = createSmtpTransporter();

  try {
    const success = await transporter.verify();
    if (success) {
      console.log('✓ SMTP Connected Successfully');
      logger.info('✓ SMTP Connected Successfully to ' + (process.env.SMTP_HOST || 'smtp-relay.brevo.com'));
      return { success: true };
    }
  } catch (error) {
    console.error('❌ SMTP Authentication Failed');
    console.error(`Details: ${error.message}`);
    logger.error('❌ SMTP Authentication Failed', { error: error.stack || error.message });
    return { success: false, error };
  }
};

export const getSmtpConfig = () => ({
  host: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
  port: Number(process.env.SMTP_PORT) || 587,
  user: process.env.SMTP_USER || '',
  from: process.env.EMAIL_FROM || 'csai987654@gmail.com',
  supportEmail: process.env.SUPPORT_EMAIL || 'csai987654@gmail.com',
});
