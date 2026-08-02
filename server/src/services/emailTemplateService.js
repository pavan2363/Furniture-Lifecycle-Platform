import { getSmtpConfig } from '../config/smtp.js';

const getBaseStyles = () => `
  body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 0; }
  .container { max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
  .header { background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: #ffffff; padding: 30px 20px; text-align: center; }
  .header h1 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
  .content { padding: 30px 24px; font-size: 15px; line-height: 1.6; }
  .otp-box { background-color: #f1f5f9; border: 2px dashed #10b981; border-radius: 8px; font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #047857; text-align: center; padding: 16px; margin: 24px 0; }
  .btn { display: inline-block; background-color: #10b981; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 6px; font-weight: 600; margin: 20px 0; }
  .footer { background-color: #f1f5f9; padding: 20px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  .footer a { color: #10b981; text-decoration: none; }
`;

export const emailTemplateService = {
  /**
   * Welcome Email Template
   */
  getWelcomeTemplate({ userName }) {
    const { supportEmail } = getSmtpConfig();
    return `
      <!DOCTYPE html>
      <html>
      <head><style>${getBaseStyles()}</style></head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🌿 Welcome to ReHome Platform</h1>
          </div>
          <div class="content">
            <p>Hi <strong>${userName}</strong>,</p>
            <p>Thank you for joining <strong>ReHome</strong> – the sustainable Furniture LifeCycle Platform!</p>
            <p>Whether you want to sell pre-loved furniture, donate to NGO community shelters, recycle metal/wood feedstock, or arrange eco-disposal, your actions reduce landfill waste and build a circular economy.</p>
            <p>Explore listings near you or list your first furniture item today!</p>
          </div>
          <div class="footer">
            <p>Need support? Contact us at <a href="mailto:${supportEmail}">${supportEmail}</a></p>
            <p>&copy; ${new Date().getFullYear()} ReHome Platform. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  /**
   * Email Verification OTP Template
   */
  getOtpTemplate({ userName, otp }) {
    const { supportEmail } = getSmtpConfig();
    return `
      <!DOCTYPE html>
      <html>
      <head><style>${getBaseStyles()}</style></head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔐 Verify Your Email Address</h1>
          </div>
          <div class="content">
            <p>Hi <strong>${userName}</strong>,</p>
            <p>Use the following 6-digit One-Time Password (OTP) to complete your email verification. This OTP is valid for <strong>10 minutes</strong>:</p>
            <div class="otp-box">${otp}</div>
            <p>If you did not request this OTP, please ignore this message or contact support.</p>
          </div>
          <div class="footer">
            <p>Need help? Contact <a href="mailto:${supportEmail}">${supportEmail}</a></p>
            <p>&copy; ${new Date().getFullYear()} ReHome Platform. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  /**
   * Password Reset Template
   */
  getPasswordResetTemplate({ userName, resetUrl, resetToken }) {
    const { supportEmail } = getSmtpConfig();
    return `
      <!DOCTYPE html>
      <html>
      <head><style>${getBaseStyles()}</style></head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔑 Reset Your Password</h1>
          </div>
          <div class="content">
            <p>Hi <strong>${userName}</strong>,</p>
            <p>We received a request to reset your password for your ReHome account.</p>
            <p>Click the button below to set a new password. This link is valid for 1 hour:</p>
            <p style="text-align: center;"><a href="${resetUrl}" class="btn">Reset Password</a></p>
            <p>Or use your reset token: <code>${resetToken}</code></p>
            <p>If you did not request a password reset, your password will remain unchanged.</p>
          </div>
          <div class="footer">
            <p>Questions? Reach out to <a href="mailto:${supportEmail}">${supportEmail}</a></p>
            <p>&copy; ${new Date().getFullYear()} ReHome Platform. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  /**
   * Furniture Sold / Escrow Confirmation Template
   */
  getFurnitureSoldTemplate({ userName, title, amount, buyerName }) {
    const { supportEmail } = getSmtpConfig();
    return `
      <!DOCTYPE html>
      <html>
      <head><style>${getBaseStyles()}</style></head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Furniture Sold / Payment Secured!</h1>
          </div>
          <div class="content">
            <p>Hi <strong>${userName}</strong>,</p>
            <p>Great news! Your listing <strong>"${title}"</strong> has been purchased by <strong>${buyerName}</strong> for <strong>₹${amount}</strong>.</p>
            <p>The funds are safely secured in <strong>Escrow Hold</strong> and will be released to your account once pickup inspection is complete.</p>
          </div>
          <div class="footer">
            <p>Support: <a href="mailto:${supportEmail}">${supportEmail}</a></p>
            <p>&copy; ${new Date().getFullYear()} ReHome Platform.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  /**
   * Donation Accepted Template
   */
  getDonationAcceptedTemplate({ userName, title, ngoName }) {
    const { supportEmail } = getSmtpConfig();
    return `
      <!DOCTYPE html>
      <html>
      <head><style>${getBaseStyles()}</style></head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🤝 Donation Accepted by NGO</h1>
          </div>
          <div class="content">
            <p>Hi <strong>${userName}</strong>,</p>
            <p>Your furniture donation <strong>"${title}"</strong> has been accepted by accredited partner <strong>${ngoName}</strong>!</p>
            <p>An 80G tax exemption receipt will be issued upon doorstep pickup completion.</p>
          </div>
          <div class="footer">
            <p>Support: <a href="mailto:${supportEmail}">${supportEmail}</a></p>
            <p>&copy; ${new Date().getFullYear()} ReHome Platform.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  /**
   * Pickup Scheduled Template
   */
  getPickupScheduledTemplate({ userName, title, pickupDate, timeSlot }) {
    const { supportEmail } = getSmtpConfig();
    return `
      <!DOCTYPE html>
      <html>
      <head><style>${getBaseStyles()}</style></head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🚛 Logistics Pickup Scheduled</h1>
          </div>
          <div class="content">
            <p>Hi <strong>${userName}</strong>,</p>
            <p>Logistics pickup for <strong>"${title}"</strong> has been confirmed:</p>
            <ul>
              <li><strong>Date:</strong> ${pickupDate}</li>
              <li><strong>Time Slot:</strong> ${timeSlot}</li>
            </ul>
            <p>Please ensure the item is accessible at the pickup address.</p>
          </div>
          <div class="footer">
            <p>Support: <a href="mailto:${supportEmail}">${supportEmail}</a></p>
            <p>&copy; ${new Date().getFullYear()} ReHome Platform.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  },

  /**
   * Partner Approval Template
   */
  getPartnerApprovalTemplate({ userName, organizationName, partnerType }) {
    const { supportEmail } = getSmtpConfig();
    return `
      <!DOCTYPE html>
      <html>
      <head><style>${getBaseStyles()}</style></head>
      <body>
        <div class="container">
          <div class="header">
            <h1>✅ Partner Accreditation Approved!</h1>
          </div>
          <div class="content">
            <p>Congratulations <strong>${userName}</strong>,</p>
            <p>Your partner accreditation application for <strong>${organizationName}</strong> (${partnerType}) has been approved by ReHome Platform Admins!</p>
            <p>You can now access dedicated channels, claim listings, and manage pickup operations.</p>
          </div>
          <div class="footer">
            <p>Support: <a href="mailto:${supportEmail}">${supportEmail}</a></p>
            <p>&copy; ${new Date().getFullYear()} ReHome Platform.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  },
};
