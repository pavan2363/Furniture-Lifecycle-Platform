import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';
import Partner from '../models/Partner.js';
import { notificationService } from '../services/notificationService.js';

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

  return { accessToken, refreshToken };
};

/**
 * Send Auth Token Response with Cookie
 */
const sendTokenResponse = (user, partner, statusCode, res, message) => {
  const { accessToken, refreshToken } = generateTokens(user);

  const cookieOptions = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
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
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        isVerified: user.isVerified,
      },
      partner: partner
        ? {
            _id: partner._id || partner.id,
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
  try {
    const { name, email, password, role, phone, organizationName, registrationNumber, taxExemptionNo } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const userRole = role && ['CUSTOMER', 'NGO', 'RECYCLER', 'DISPOSAL_PARTNER', 'ADMIN'].includes(role)
      ? role
      : 'CUSTOMER';

    // 1. Validate partner fields BEFORE creating user record
    if (['NGO', 'RECYCLER', 'DISPOSAL_PARTNER'].includes(userRole)) {
      if (!organizationName || !registrationNumber) {
        return res.status(400).json({
          success: false,
          message: `Partner registration requires 'Organization Name' and 'Registration/Permit Number'.`,
        });
      }
    }

    // 2. Check for duplicate email in MySQL
    const cleanEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists. Please log in.',
      });
    }

    // 3. Hash password using bcryptjs (10 salt rounds)
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 4. Create User Record in MySQL
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      role: userRole,
      phone: phone || '',
      isVerified: false,
    });

    let partner = null;

    // 5. Create Partner record in PENDING state if partner role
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

    const responseMsg = partner
      ? `Registration successful! Partner account created in PENDING verification state.`
      : `Registration successful! Account created.`;

    return sendTokenResponse(user, partner, 201, res, responseMsg);
  } catch (error) {
    console.error('Registration Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during registration.',
      error: error.message,
    });
  }
};

/**
 * @desc    Login User via MySQL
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
    const user = await User.findOne({ email: cleanEmail }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended by platform Admin.',
      });
    }

    let partner = null;
    if (['NGO', 'RECYCLER', 'DISPOSAL_PARTNER'].includes(user.role)) {
      partner = await Partner.findOne({ userId: user._id || user.id });
    }

    return sendTokenResponse(user, partner, 200, res, 'Login successful.');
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
 * @desc    Get current authenticated user session from MySQL
 * @route   GET /api/v1/auth/me
 * @access  Private (Protected)
 */
export const getMe = async (req, res) => {
  try {
    let partner = null;
    if (['NGO', 'RECYCLER', 'DISPOSAL_PARTNER'].includes(req.user.role)) {
      partner = await Partner.findOne({ userId: req.user._id || req.user.id });
    }

    return res.status(200).json({
      success: true,
      data: {
        user: req.user,
        partner,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error retrieving user profile.',
      error: error.message,
    });
  }
};

/**
 * @desc    Email Verification Architecture - Confirm Email Token
 * @route   POST /api/v1/auth/verify-email
 * @access  Public
 */
export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Verification token is required.',
      });
    }

    const user = await User.findOne({ verificationToken: token });
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification token.',
      });
    }

    await User.findByIdAndUpdate(user._id || user.id, {
      isVerified: true,
      verificationToken: null,
    });

    return res.status(200).json({
      success: true,
      message: 'Email address verified successfully!',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to verify email.',
      error: error.message,
    });
  }
};

/**
 * @desc    Forgot Password - Generate Reset Token
 * @route   POST /api/v1/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required.',
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an account with that email exists, a password reset token has been generated.',
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');

    await User.findByIdAndUpdate(user._id || user.id, {
      resetPasswordToken: resetToken,
    });

    await notificationService.notify({
      userId: user._id || user.id,
      title: 'Password Reset Requested',
      message: `Use your password reset token: ${resetToken}`,
      type: 'SYSTEM',
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset token generated and sent to your email.',
      resetToken,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error handling forgot password.',
      error: error.message,
    });
  }
};

/**
 * @desc    Reset Password - Set New Password with Token
 * @route   POST /api/v1/auth/reset-password
 * @access  Public
 */
export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Reset token and new password are required.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    const user = await User.findOne({ resetPasswordToken: token });
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset token.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await User.findByIdAndUpdate(user._id || user.id, {
      passwordHash,
      resetPasswordToken: null,
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset successful! You can now log in with your new password.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to reset password.',
      error: error.message,
    });
  }
};

/**
 * @desc    Refresh Access Token
 * @route   POST /api/v1/auth/refresh
 * @access  Public (Cookie verified)
 */
export const refreshToken = async (req, res) => {
  const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({
      success: false,
      message: 'No refresh token provided.',
    });
  }

  try {
    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token.',
      });
    }

    const { accessToken } = generateTokens(user);

    return res.status(200).json({
      success: true,
      message: 'Access token refreshed successfully.',
      data: { accessToken },
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Expired or invalid refresh token.',
    });
  }
};

/**
 * @desc    Logout user & clear cookie
 * @route   POST /api/v1/auth/logout
 * @access  Public
 */
export const logout = (req, res) => {
  res.cookie('refreshToken', '', {
    expires: new Date(0),
    httpOnly: true,
  });

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};
