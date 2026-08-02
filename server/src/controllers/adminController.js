import Partner from '../models/Partner.js';
import User from '../models/User.js';
import Furniture from '../models/Furniture.js';
import PurchaseRequest from '../models/PurchaseRequest.js';
import PickupSchedule from '../models/PickupSchedule.js';
import { emailLogRepository } from '../repositories/emailLogRepository.js';
import { emailQueueService } from '../services/emailQueueService.js';
import { emailService } from '../services/emailService.js';

/**
 * @desc    Get all pending partner accreditation applications
 * @route   GET /api/v1/admin/partners/pending
 * @access  Private (Protected - ADMIN Only)
 */
export const getPendingPartners = async (req, res) => {
  try {
    const pendingPartners = await Partner.find({ verificationStatus: 'PENDING' })
      .populate('userId', 'name email phone role avatarUrl createdAt')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: pendingPartners,
    });
  } catch (error) {
    console.error('Get Pending Partners Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch pending partner applications.',
      error: error.message,
    });
  }
};

/**
 * @desc    Review Partner Accreditation (APPROVE / REJECT)
 * @route   PATCH /api/v1/admin/partners/:id/review
 * @access  Private (Protected - ADMIN Only)
 */
export const reviewPartnerAccreditation = async (req, res) => {
  try {
    const { action, notes } = req.body;

    if (!['APPROVE', 'REJECT'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Action must be 'APPROVE' or 'REJECT'.",
      });
    }

    const partner = await Partner.findById(req.params.id);
    if (!partner) {
      return res.status(404).json({
        success: false,
        message: 'Partner accreditation profile not found.',
      });
    }

    if (action === 'APPROVE') {
      partner.verificationStatus = 'VERIFIED';
      partner.verificationNotes = notes || 'Accreditation documents approved by Admin.';
      await partner.save();

      // Dispatch Partner Accreditation Approval HTML Email
      const user = await User.findById(partner.userId);
      if (user) {
        await emailService.sendPartnerApprovalEmail(user, partner);
      }
    } else {
      partner.verificationStatus = 'REJECTED';
      partner.verificationNotes = notes || 'Accreditation documents rejected by Admin.';
      await partner.save();
    }

    return res.status(200).json({
      success: true,
      message: `Partner accreditation ${action.toLowerCase()}d successfully.`,
      data: partner,
    });
  } catch (error) {
    console.error('Review Partner Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to review partner accreditation.',
      error: error.message,
    });
  }
};

/**
 * @desc    Toggle User Account Suspension Status
 * @route   PATCH /api/v1/admin/users/:id/suspend
 * @access  Private (Protected - ADMIN Only)
 */
export const toggleUserSuspension = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
    }

    const newSuspensionState = !user.isSuspended;
    const updatedUser = await User.findByIdAndUpdate(user._id || user.id, {
      isSuspended: newSuspensionState,
    });

    return res.status(200).json({
      success: true,
      message: `User account ${newSuspensionState ? 'suspended' : 'unsuspended'} successfully.`,
      data: updatedUser,
    });
  } catch (error) {
    console.error('Toggle Suspension Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to toggle user suspension.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get Platform Sustainability Analytics Engine Metrics
 * @route   GET /api/v1/admin/analytics
 * @access  Private (Protected - ADMIN Only)
 */
export const getAnalytics = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const verifiedPartners = await Partner.countDocuments({ verificationStatus: 'VERIFIED' });
    const totalListings = await Furniture.countDocuments();

    const sellListings = await Furniture.countDocuments({ actionType: 'SELL' });
    const donateListings = await Furniture.countDocuments({ actionType: 'DONATE' });
    const recycleListings = await Furniture.countDocuments({ actionType: 'RECYCLE' });
    const disposeListings = await Furniture.countDocuments({ actionType: 'DISPOSE' });

    return res.status(200).json({
      success: true,
      data: {
        totalUsers,
        verifiedPartners,
        totalListings,
        channelBreakdown: {
          SELL: sellListings,
          DONATE: donateListings,
          RECYCLE: recycleListings,
          DISPOSE: disposeListings,
        },
        environmentalImpact: {
          totalWeightDivertedKg: totalListings * 20,
          totalCo2SavedEstimateKg: totalListings * 45,
        },
      },
    });
  } catch (error) {
    console.error('Get Analytics Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve analytics metrics.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get Admin Email Logs Audit Trail
 * @route   GET /api/v1/admin/email-logs
 * @access  Private (Protected - ADMIN Only)
 */
export const getEmailLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const { logs, total } = await emailLogRepository.findAll({ page, limit, status });

    return res.status(200).json({
      success: true,
      data: logs,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get Email Logs Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve email logs.',
      error: error.message,
    });
  }
};

/**
 * @desc    Resend Failed Email via Admin Panel
 * @route   POST /api/v1/admin/email-logs/:id/resend
 * @access  Private (Protected - ADMIN Only)
 */
export const resendFailedEmail = async (req, res) => {
  try {
    const { recipient, subject, template } = req.body;
    if (!recipient || !subject) {
      return res.status(400).json({
        success: false,
        message: 'Recipient and subject are required.',
      });
    }

    emailQueueService.enqueue({
      to: recipient,
      subject: subject || 'ReHome Platform Notification (Resent)',
      html: `<p>This is a re-sent notification for: <strong>${subject}</strong></p>`,
      template: template || 'RESENT',
    });

    return res.status(200).json({
      success: true,
      message: `Email job re-enqueued for ${recipient}.`,
    });
  } catch (error) {
    console.error('Resend Failed Email Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to re-enqueue email job.',
      error: error.message,
    });
  }
};
