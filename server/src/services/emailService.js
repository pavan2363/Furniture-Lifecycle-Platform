import { emailQueueService } from './emailQueueService.js';
import { emailTemplateService } from './emailTemplateService.js';
import { logger } from '../utils/logger.js';

export const emailService = {
  /**
   * Send Welcome Email
   */
  async sendWelcomeEmail(user) {
    const html = emailTemplateService.getWelcomeTemplate({ userName: user.name });
    return emailQueueService.sendDirect({
      to: user.email,
      subject: '🌿 Welcome to ReHome Sustainable Platform!',
      html,
      template: 'WELCOME',
    });
  },

  /**
   * Send Email Verification OTP
   */
  async sendVerificationOtp(user, otp) {
    const html = emailTemplateService.getOtpTemplate({ userName: user.name, otp });
    return emailQueueService.sendDirect({
      to: user.email,
      subject: '🔐 Your ReHome Email Verification OTP',
      html,
      template: 'VERIFY_OTP',
    });
  },

  /**
   * Send Password Reset Token
   */
  async sendPasswordResetEmail(user, resetToken) {
    const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
    const resetUrl = `${clientOrigin}/reset-password?token=${resetToken}`;
    const html = emailTemplateService.getPasswordResetTemplate({ userName: user.name, resetUrl, resetToken });

    return emailQueueService.sendDirect({
      to: user.email,
      subject: '🔑 Reset Your ReHome Account Password',
      html,
      template: 'PASSWORD_RESET',
    });
  },

  /**
   * Send Furniture Sold / Escrow Secured Alert
   */
  async sendFurnitureSoldEmail(seller, title, price, buyerName) {
    const html = emailTemplateService.getFurnitureSoldTemplate({ userName: seller.name, title, amount: price, buyerName });
    return emailQueueService.enqueue({
      to: seller.email,
      subject: `🎉 Payment Secured for "${title}"!`,
      html,
      template: 'FURNITURE_SOLD',
    });
  },

  /**
   * Send Donation Accepted Alert
   */
  async sendDonationAcceptedEmail(donor, title, ngoName) {
    const html = emailTemplateService.getDonationAcceptedTemplate({ userName: donor.name, title, ngoName });
    return emailQueueService.enqueue({
      to: donor.email,
      subject: `🤝 Donation Accepted for "${title}"`,
      html,
      template: 'DONATION_ACCEPTED',
    });
  },

  /**
   * Send Pickup Scheduled Alert
   */
  async sendPickupScheduledEmail(recipient, title, pickupDate, timeSlot) {
    const html = emailTemplateService.getPickupScheduledTemplate({ userName: recipient.name, title, pickupDate, timeSlot });
    return emailQueueService.enqueue({
      to: recipient.email,
      subject: `🚛 Pickup Scheduled for "${title}"`,
      html,
      template: 'PICKUP_SCHEDULED',
    });
  },

  /**
   * Send Partner Approval Alert
   */
  async sendPartnerApprovalEmail(user, partner) {
    const html = emailTemplateService.getPartnerApprovalTemplate({
      userName: user.name,
      organizationName: partner.organizationName || partner.organization_name,
      partnerType: partner.partnerType || partner.partner_type,
    });
    return emailQueueService.enqueue({
      to: user.email,
      subject: '✅ ReHome Partner Accreditation Approved!',
      html,
      template: 'PARTNER_APPROVED',
    });
  },
};
