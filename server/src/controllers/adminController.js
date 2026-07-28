import Partner from '../models/Partner.js';
import User from '../models/User.js';
import Furniture from '../models/Furniture.js';
import PurchaseRequest from '../models/PurchaseRequest.js';
import PickupSchedule from '../models/PickupSchedule.js';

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

      // Set User.isVerified = true
      await User.findByIdAndUpdate(partner.userId, { isVerified: true });
    } else {
      partner.verificationStatus = 'REJECTED';
      partner.verificationNotes = notes || 'Accreditation application rejected.';
      await partner.save();
    }

    return res.status(200).json({
      success: true,
      message: `Partner accreditation ${action === 'APPROVE' ? 'VERIFIED' : 'REJECTED'} successfully.`,
      data: partner,
    });
  } catch (error) {
    console.error('Review Partner Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process partner accreditation review.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get all listings for admin moderation
 * @route   GET /api/v1/admin/listings
 * @access  Private (Protected - ADMIN Only)
 */
export const getAllListingsAdmin = async (req, res) => {
  try {
    const listings = await Furniture.find({})
      .populate('ownerId', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: listings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch admin listings.',
      error: error.message,
    });
  }
};

/**
 * @desc    Moderate listing (Flag or Delete)
 * @route   PATCH /api/v1/admin/listings/:id/moderate
 * @access  Private (Protected - ADMIN Only)
 */
export const moderateListing = async (req, res) => {
  try {
    const { action } = req.body; // 'FLAG' or 'DELETE'

    if (action === 'DELETE') {
      await Furniture.findByIdAndDelete(req.params.id);
      return res.status(200).json({
        success: true,
        message: 'Listing removed by Admin moderation.',
      });
    }

    const furniture = await Furniture.findByIdAndUpdate(
      req.params.id,
      { status: 'DRAFT' },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Listing flagged and set to DRAFT.',
      data: furniture,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to moderate listing.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get all users for user governance
 * @route   GET /api/v1/admin/users
 * @access  Private (Protected - ADMIN Only)
 */
export const getUsersAdmin = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch platform users.',
      error: error.message,
    });
  }
};

/**
 * @desc    Toggle user account suspension (Suspend / Reinstate)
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

    user.isSuspended = !user.isSuspended;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `User account '${user.name}' ${user.isSuspended ? 'SUSPENDED' : 'REINSTATED'} successfully.`,
      data: user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to toggle user suspension.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get Global Environmental Sustainability Analytics
 * @route   GET /api/v1/admin/analytics
 * @access  Private (Protected - ADMIN Only)
 */
export const getGlobalAnalytics = async (req, res) => {
  try {
    const totalListings = await Furniture.countDocuments({});
    const completedListings = await Furniture.find({ status: 'COMPLETED' });

    let totalLandfillDivertedKg = 0;
    let totalCo2SavedKg = 0;

    const channelBreakdown = { SELL: 0, DONATE: 0, RECYCLE: 0, DISPOSE: 0 };
    const completedChannelCount = { SELL: 0, DONATE: 0, RECYCLE: 0, DISPOSE: 0 };

    const allListings = await Furniture.find({});
    allListings.forEach((item) => {
      channelBreakdown[item.actionType] = (channelBreakdown[item.actionType] || 0) + 1;
    });

    completedListings.forEach((item) => {
      const weight = item.sustainabilityImpact?.estWeightKg || 20;
      const co2 = item.sustainabilityImpact?.co2SavedEstimate || 30;
      totalLandfillDivertedKg += weight;
      totalCo2SavedKg += co2;
      completedChannelCount[item.actionType] = (completedChannelCount[item.actionType] || 0) + 1;
    });

    const completionRate = totalListings > 0 ? Math.round((completedListings.length / totalListings) * 100) : 0;

    return res.status(200).json({
      success: true,
      data: {
        totalListings,
        completedCount: completedListings.length,
        completionRatePercent: completionRate,
        totalLandfillDivertedKg,
        totalLandfillDivertedTonnes: Number((totalLandfillDivertedKg / 1000).toFixed(2)),
        totalCo2SavedKg,
        channelBreakdown,
        completedChannelCount,
      },
    });
  } catch (error) {
    console.error('Get Global Analytics Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to compute platform sustainability analytics.',
      error: error.message,
    });
  }
};
