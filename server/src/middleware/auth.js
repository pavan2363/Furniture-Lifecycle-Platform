import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Partner from '../models/Partner.js';

const JWT_SECRET = process.env.JWT_SECRET || 'furniture_lifecycle_jwt_secret_key_2026';

/**
 * Middleware: Verify JWT Access Token & Authenticate User
 */
export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route. No token provided.',
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User belonging to this token no longer exists.',
      });
    }

    // Account suspension check
    if (user.isSuspended) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended by platform Admin.',
      });
    }

    // Mandatory Email Verification Gating
    const isVerified = Boolean(user.isVerified !== undefined ? user.isVerified : user.is_verified);
    if (!isVerified && user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        requiresVerification: true,
        email: user.email,
        message: 'Unauthorized: Email verification required before accessing platform features.',
      });
    }

    req.user = user;

    // Attach partner profile if exists
    if (['NGO', 'RECYCLER', 'DISPOSAL_PARTNER'].includes(user.role)) {
      const partner = await Partner.findOne({ userId: user._id });
      req.partner = partner;
    }

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
      error: error.message,
    });
  }
};

/**
 * Middleware: Authorize specific user roles
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role '${req.user?.role}' is not authorized to access this resource.`,
      });
    }
    next();
  };
};

/**
 * Middleware: Enforce verified partner status for NGO / RECYCLER / DISPOSAL_PARTNER
 */
export const requireVerifiedPartner = async (req, res, next) => {
  if (req.user && req.user.role === 'ADMIN') {
    return next();
  }

  const partner = req.partner || (await Partner.findOne({ userId: req.user._id }));

  if (!partner) {
    return res.status(403).json({
      success: false,
      message: 'Partner accreditation profile not found.',
    });
  }

  if (partner.verificationStatus !== 'VERIFIED') {
    return res.status(403).json({
      success: false,
      message: `Partner accreditation status is '${partner.verificationStatus}'. Full access requires ADMIN verification approval.`,
    });
  }

  req.partner = partner;
  next();
};
