import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';
import Partner from '../models/Partner.js';
import { emailService } from '../services/emailService.js';
import { emailVerificationRepository } from '../repositories/emailVerificationRepository.js';
import { passwordResetRepository } from '../repositories/passwordResetRepository.js';

const JWT_SECRET = process.env.JWT_SECRET || 'furniture_lifecycle_jwt_secret_key_2026';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'furniture_lifecycle_refresh_secret_key_2026';
const ACCESS_TOKEN_EXPIRE = '15m';
const REFRESH_TOKEN_EXPIRE = '7d';

/**
 * Generate Access and Refresh Token Pair
 */
const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user._id || user.id, role: user.role, email: user.email },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRE }
  );

  const refreshToken = jwt.sign(
    { id: user._id || user.id },
    JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRE }
  );

  console.log('✓ Generated JWT');
  return { accessToken, refreshToken };
};

/**
 * Send Auth Token Response with Cookie
 */
const sendTokenResponse = (user, partner, statusCode, res, message) => {
  const { accessToken, refreshToken } = generateTokens(user);

  const cookieOptions = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  };

  res.cookie('refreshToken', refreshToken, cookieOptions);

  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      accessToken,
      user: {
        _id: user._id || user.id,
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        isVerified: Boolean(user.isVerified),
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
};

/**
 * @desc    Register a new user (Customer or Partner) in MySQL
 * @route   POST /api/v1/auth/register
 * @access  Public
 */
export const register = async (req, res) => {
  console.log('\n------------------------------------');
  console.log('Registration request received');

  try {
    console.log('✓ Validating input');
    const { name, email, password, role, phone, organizationName, registrationNumber, taxExemptionNo } = req.body;

    if (!name || !email || !password) {
      console.error('❌ Validation Failed: Missing required fields (name, email, password).');
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password.',
      });
    }

    if (password.length < 6) {
      console.error('❌ Validation Failed: Password length less than 6 characters.');
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const userRole = role && ['CUSTOMER', 'NGO', 'RECYCLER', 'DISPOSAL_PARTNER', 'ADMIN'].includes(role)
      ? role
      : 'CUSTOMER';

    if (['NGO', 'RECYCLER', 'DISPOSAL_PARTNER'].includes(userRole)) {
      if (!organizationName || !registrationNumber) {
        console.error('❌ Validation Failed: Partner registration requires organization details.');
        return res.status(400).json({
          success: false,
          message: `Partner registration requires 'Organization Name' and 'Registration/Permit Number'.`,
        });
      }
    }

    const cleanEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      console.error(`❌ Validation Failed: User with email ${cleanEmail} already exists in MySQL.`);
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists. Please log in.',
      });
    }

    console.log('✓ Hashing password');
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      role: userRole,
      phone: phone || '',
      isVerified: false,
    });

    console.log('User inserted into MySQL');

    let partner = null;
    if (['NGO', 'RECYCLER', 'DISPOSAL_PARTNER'].includes(userRole)) {
      partner = await Partner.create({
        userId: user._id || user.id,
        partnerType: userRole,
        organizationName: organizationName.trim(),
        registrationNumber: registrationNumber.trim(),
        taxExemptionNo: taxExemptionNo ? taxExemptionNo.trim() : null,
        verificationStatus: 'PENDING',
      });
    }

    // Generate 6-Digit OTP and dispatch verification email
    const otpPlaintext = Math.floor(100000 + Math.random() * 900000).toString();
    await emailVerificationRepository.createOtp(user._id || user.id, otpPlaintext);
    console.log('OTP generated');

    console.log('EmailService called');
    try {
      await emailService.sendVerificationOtp(user, otpPlaintext);
    } catch (emailErr) {
      console.error('❌ Failed sending registration OTP email:', emailErr.message);
    }

    console.log('✓ Registration completed (Verification Pending - No JWT Issued)');
    console.log('------------------------------------\n');

    return res.status(201).json({
      success: true,
      requiresVerification: true,
      email: cleanEmail,
      message: 'OTP has been sent to your email. Please verify your email to complete registration.',
    });
  } catch (error) {
    console.error('\n❌ SQL Error during registration:');
    console.error(`Exact Reason: ${error.message}`);
    console.error('------------------------------------\n');
    return res.status(500).json({
      success: false,
      message: 'Server error during registration.',
      error: error.message,
    });
  }
};

/**
 * @desc    Login user
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password.',
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        success: false,
        message: 'Account suspended. Please contact admin support.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash || user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    // Gating Requirement: Unverified users cannot log in or receive JWT
    const isUserVerified = Boolean(user.isVerified !== undefined ? user.isVerified : user.is_verified);
    if (!isUserVerified && user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        requiresVerification: true,
        email: cleanEmail,
        message: 'Please verify your email before logging in.',
      });
    }

    let partner = null;
    if (['NGO', 'RECYCLER', 'DISPOSAL_PARTNER'].includes(user.role)) {
      partner = await Partner.findOne({ userId: user._id || user.id });
    }

    return sendTokenResponse(user, partner, 200, res, 'Logged in successfully.');
  } catch (error) {
    console.error('Login Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during login.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get Current Logged in User Profile
 * @route   GET /api/v1/auth/me
 * @access  Private
 */
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id || req.user.id);
    let partner = null;
    if (user && ['NGO', 'RECYCLER', 'DISPOSAL_PARTNER'].includes(user.role)) {
      partner = await Partner.findOne({ userId: user._id || user.id });
    }

    return res.status(200).json({
      success: true,
      data: {
        user,
        partner,
      },
    });
  } catch (error) {
    console.error('Get Me Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch user profile.',
      error: error.message,
    });
  }
};

/**
 * @desc    Refresh Access Token
 * @route   POST /api/v1/auth/refresh
 * @access  Public
 */
export const refreshToken = async (req, res) => {
  try {
    const token = req.cookies.refreshToken || req.body.refreshToken;
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token not found.',
      });
    }

    const decoded = jwt.verify(token, JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user || user.isSuspended) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token or user suspended.',
      });
    }

    const accessToken = jwt.sign(
      { id: user._id || user.id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRE }
    );

    return res.status(200).json({
      success: true,
      accessToken,
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired refresh token.',
    });
  }
};

/**
 * @desc    Log out user / Clear cookie
 * @route   POST /api/v1/auth/logout
 * @access  Public
 */
export const logout = async (req, res) => {
  res.cookie('refreshToken', '', {
    httpOnly: true,
    expires: new Date(0),
  });

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

/**
 * @desc    Verify Email API Handler
 * @route   POST /api/v1/auth/verify-email
 * @access  Public
 */
export const verifyEmail = async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ success: false, message: 'Email and OTP are required.' });
  }

  const cleanEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: cleanEmail });
  if (!user) {
    return res.status(404).json({ success: false, message: 'Account not found.' });
  }

  const otpRecord = await emailVerificationRepository.getLatestOtp(user._id || user.id);
  if (!otpRecord) {
    return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
  }

  const isMatch = await bcrypt.compare(String(otp).trim(), otpRecord.otp_hash);
  if (!isMatch) {
    return res.status(400).json({ success: false, message: 'Incorrect OTP.' });
  }

  await emailVerificationRepository.markAsUsed(otpRecord.id);
  await User.findByIdAndUpdate(user._id || user.id, { isVerified: true });

  return res.status(200).json({
    success: true,
    message: 'Email verified successfully!',
  });
};

/**
 * @desc    Forgot Password - Dispatch Reset Link & Token
 * @route   POST /api/v1/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Account not found with this email.' });
    }

    const resetToken = crypto.randomBytes(16).toString('hex');
    await passwordResetRepository.createToken(user._id || user.id, resetToken);
    await emailService.sendPasswordResetEmail(user, resetToken);

    return res.status(200).json({
      success: true,
      message: `Password reset instructions dispatched to ${cleanEmail}.`,
    });
  } catch (error) {
    console.error('Forgot Password Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process password reset request.',
      error: error.message,
    });
  }
};

/**
 * @desc    Reset Password with Token
 * @route   POST /api/v1/auth/reset-password
 * @access  Public
 */
export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ success: false, message: 'Token and newPassword are required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    // Find user by active token
    const users = await User.find();
    let targetUser = null;
    let targetTokenRecord = null;

    for (const u of users) {
      const activeToken = await passwordResetRepository.findActiveTokenByUser(u._id || u.id);
      if (activeToken) {
        const isMatch = await bcrypt.compare(token, activeToken.token_hash);
        if (isMatch) {
          targetUser = u;
          targetTokenRecord = activeToken;
          break;
        }
      }
    }

    if (!targetUser || !targetTokenRecord) {
      return res.status(400).json({ success: false, message: 'Invalid or expired password reset token.' });
    }

    await passwordResetRepository.markAsUsed(targetTokenRecord.id);
    await User.findByIdAndUpdate(targetUser._id || targetUser.id, { passwordHash });

    return res.status(200).json({
      success: true,
      message: 'Password reset successful! You can now log in with your new password.',
    });
  } catch (error) {
    console.error('Reset Password Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to reset password.',
      error: error.message,
    });
  }
};
