import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Partner from '../models/Partner.js';
import { emailVerificationRepository } from '../repositories/emailVerificationRepository.js';
import { userRepository } from '../repositories/userRepository.js';
import { emailService } from '../services/emailService.js';
import { emailQueueService } from '../services/emailQueueService.js';

const JWT_SECRET = process.env.JWT_SECRET || 'furniture_lifecycle_jwt_secret_key_2026';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'furniture_lifecycle_refresh_secret_key_2026';

/**
 * @desc    Send Email Verification OTP
 * @route   POST /api/v1/email/send-verification
 * @access  Public
 */
export const sendVerificationOtp = async (req, res) => {
  console.log('\n------------------------------------');
  console.log('📥 POST /api/v1/email/send-verification request received:', req.body);

  try {
    const email = req.user?.email || req.body?.email;
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required to send verification OTP.',
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this email address.',
      });
    }

    const userId = user._id || user.id;

    // Rate Limiting Security Gate: Max 3 OTPs per hour
    const otpsInLastHour = await emailVerificationRepository.countOtpsInLastHour(userId);
    if (otpsInLastHour >= 3) {
      return res.status(429).json({
        success: false,
        message: 'Rate limit exceeded. Maximum 3 OTP requests allowed per hour. Please try again later.',
      });
    }

    // Invalidate any active previous OTPs
    const activeOtp = await emailVerificationRepository.getLatestOtp(userId);
    if (activeOtp && !activeOtp.is_used) {
      await emailVerificationRepository.markAsUsed(activeOtp.id);
    }

    // Generate secure 6-digit numeric OTP
    const otpPlaintext = Math.floor(100000 + Math.random() * 900000).toString();

    // Store hashed OTP in MySQL
    await emailVerificationRepository.createOtp(userId, otpPlaintext);

    // Send HTML verification email via Brevo SMTP
    await emailService.sendVerificationOtp(user, otpPlaintext);

    console.log(`✓ Verification OTP dispatched to ${cleanEmail}`);
    console.log('------------------------------------\n');

    return res.status(200).json({
      success: true,
      message: `Verification OTP has been dispatched to ${cleanEmail}. Valid for 10 minutes.`,
    });
  } catch (error) {
    console.error('Send Verification OTP Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to dispatch verification OTP.',
      error: error.message,
    });
  }
};

/**
 * @desc    Resend Verification OTP (only for accounts still pending verification)
 * @route   POST /api/v1/email/resend
 * @access  Public
 */
export const resendVerificationOtp = async (req, res) => {
  console.log('\n------------------------------------');
  console.log('📥 POST /api/v1/email/resend request received:', req.body);

  try {
    const email = req.user?.email || req.body?.email;
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required to resend OTP.',
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this email address.',
      });
    }

    // Block resend if account is already verified
    const isVerified = Boolean(user.isVerified !== undefined ? user.isVerified : user.is_verified);
    if (isVerified) {
      return res.status(400).json({
        success: false,
        message: 'Your email address is already verified. Please log in.',
      });
    }

    const userId = user._id || user.id;

    // Rate Limiting Security Gate: Max 3 OTPs per hour
    const otpsInLastHour = await emailVerificationRepository.countOtpsInLastHour(userId);
    if (otpsInLastHour >= 3) {
      return res.status(429).json({
        success: false,
        message: 'Rate limit exceeded. Maximum 3 OTP requests allowed per hour. Please try again later.',
      });
    }

    // Invalidate all previous unused OTPs
    const activeOtp = await emailVerificationRepository.getLatestOtp(userId);
    if (activeOtp && !activeOtp.is_used) {
      await emailVerificationRepository.markAsUsed(activeOtp.id);
    }

    // Generate new secure 6-digit OTP
    const otpPlaintext = Math.floor(100000 + Math.random() * 900000).toString();

    // Store new hashed OTP in MySQL
    await emailVerificationRepository.createOtp(userId, otpPlaintext);

    // Send new OTP email via Brevo SMTP
    await emailService.sendVerificationOtp(user, otpPlaintext);

    console.log(`✓ OTP resent to ${cleanEmail}`);
    console.log('------------------------------------\n');

    return res.status(200).json({
      success: true,
      message: `New OTP sent successfully to ${cleanEmail}. Valid for 10 minutes.`,
    });
  } catch (error) {
    console.error('Resend OTP Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to resend OTP.',
      error: error.message,
    });
  }
};

/**
 * @desc    Verify 6-digit Email OTP & Issue JWT Authentication
 * @route   POST /api/v1/email/verify
 * @access  Public
 */
export const verifyOtp = async (req, res) => {
  console.log('\n------------------------------------');
  console.log('📥 POST /api/v1/email/verify request received:', req.body);

  try {
    const email = req.user?.email || req.body?.email;
    const { otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Both email and 6-digit OTP are required.',
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
    }

    // If already verified, allow through gracefully
    const alreadyVerified = Boolean(user.isVerified !== undefined ? user.isVerified : user.is_verified);
    if (alreadyVerified) {
      return res.status(400).json({
        success: false,
        message: 'This email address is already verified. Please log in.',
      });
    }

    const userId = user._id || user.id;

    const otpRecord = await emailVerificationRepository.getLatestOtp(userId);
    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'No active verification OTP found. Please request a new OTP.',
      });
    }

    // Check expiration (10 minutes)
    if (new Date() > new Date(otpRecord.expires_at)) {
      await emailVerificationRepository.markAsUsed(otpRecord.id);
      return res.status(400).json({
        success: false,
        message: 'OTP has expired. Please request a new verification OTP.',
      });
    }

    // Security Gate: Max 5 verification attempts per OTP
    if (otpRecord.attempts >= 5) {
      await emailVerificationRepository.markAsUsed(otpRecord.id);
      return res.status(429).json({
        success: false,
        message: 'Maximum verification attempts exceeded. Please request a new OTP.',
      });
    }

    // Compare plaintext OTP with stored bcrypt hash
    const isMatch = await bcrypt.compare(String(otp).trim(), otpRecord.otp_hash);

    if (!isMatch) {
      await emailVerificationRepository.incrementAttempts(otpRecord.id);
      const remainingAttempts = 5 - (otpRecord.attempts + 1);
      return res.status(400).json({
        success: false,
        message: `Incorrect OTP. ${remainingAttempts} attempt(s) remaining.`,
      });
    }

    // ✅ OTP Correct — Mark as used
    await emailVerificationRepository.markAsUsed(otpRecord.id);

    // ✅ Activate account: is_verified = 1
    await userRepository.update(userId, { is_verified: 1 });
    console.log(`✓ users.is_verified = 1 set for ${cleanEmail}`);

    let partner = null;
    if (['NGO', 'RECYCLER', 'DISPOSAL_PARTNER'].includes(user.role)) {
      partner = await Partner.findOne({ userId: user._id || user.id });
    }

    // ✅ Issue JWT Access Token ONLY NOW upon successful verification
    const accessToken = jwt.sign(
      { id: user._id || user.id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { id: user._id || user.id },
      JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    res.cookie('refreshToken', refreshToken, {
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    // ✅ Welcome Email fires HERE and ONLY HERE — after OTP verified
    try {
      await emailService.sendWelcomeEmail(user);
      console.log(`✓ Welcome Email dispatched to ${cleanEmail}`);
    } catch (e) {
      console.error('⚠️ Welcome Email failed (non-critical):', e.message);
    }

    console.log(`✓ Email verification successful for ${cleanEmail}. Account activated & JWT issued.`);
    console.log('------------------------------------\n');

    return res.status(200).json({
      success: true,
      authenticated: true,
      message: 'Email address verified successfully! Welcome to ReHome.',
      data: {
        accessToken,
        user: {
          _id: user._id || user.id,
          id: user._id || user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatarUrl: user.avatarUrl,
          isVerified: true,
        },
        partner: partner
          ? {
              _id: partner._id || partner.id,
              id: partner._id || partner.id,
              partnerType: partner.partnerType,
              organizationName: partner.organizationName,
              verificationStatus: partner.verificationStatus,
            }
          : null,
      },
    });
  } catch (error) {
    console.error('Verify OTP Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during OTP verification.',
      error: error.message,
    });
  }
};

/**
 * @desc    Send Real Brevo SMTP Test Email (dev/debug only)
 * @route   POST /api/v1/email/test
 * @access  Public
 */
export const sendTestEmail = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Recipient email address is required.',
      });
    }

    const cleanEmail = email.toLowerCase().trim();

    const html = `
      <div style="font-family: Arial, sans-serif; padding: 24px; background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; max-width: 600px; margin: 20px auto;">
        <h2 style="color: #059669; margin-top: 0;">🌿 ReHome Platform - Brevo SMTP Test</h2>
        <p>This is a real HTML test notification dispatched via <strong>Brevo SMTP Relay</strong> using Nodemailer.</p>
        <div style="background-color: #ffffff; padding: 16px; border-radius: 8px; border-left: 4px solid #10b981; margin: 20px 0;">
          <p style="margin: 0 0 8px 0;"><strong>Recipient:</strong> ${cleanEmail}</p>
          <p style="margin: 0;"><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
        </div>
        <p style="color: #64748b; font-size: 12px; margin-bottom: 0;">&copy; ${new Date().getFullYear()} ReHome Platform. All rights reserved.</p>
      </div>
    `;

    const result = await emailQueueService.sendDirect({
      to: cleanEmail,
      subject: '🌿 ReHome Platform - Real Brevo SMTP Delivery Test',
      html,
      template: 'BREVO_TEST',
    });

    return res.status(200).json({
      success: true,
      message: 'Test email dispatched successfully via Brevo SMTP.',
      messageId: result.messageId,
      smtpResponse: result.response,
      accepted: result.accepted,
    });
  } catch (error) {
    console.error('❌ Brevo Test Email Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Brevo SMTP Delivery Failed.',
      error: error.message,
    });
  }
};
