import Furniture from '../models/Furniture.js';
import PickupSchedule from '../models/PickupSchedule.js';
import Partner from '../models/Partner.js';

/**
 * @desc    Get available DONATE channel listings (Accessible to VERIFIED NGOs & Admins)
 * @route   GET /api/v1/donations
 * @access  Private (Protected - VERIFIED NGO / ADMIN)
 */
export const getDonateListings = async (req, res) => {
  try {
    const { category, search, page = 1, limit = 20 } = req.query;

    const query = {
      actionType: 'DONATE',
      status: 'AVAILABLE',
    };

    if (category && category !== 'All') {
      query.category = category;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const listings = await Furniture.find(query)
      .populate('ownerId', 'name email phone avatarUrl')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await Furniture.countDocuments(query);

    return res.status(200).json({
      success: true,
      channel: 'DONATE',
      data: listings,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get Donate Listings Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch donation listings.',
      error: error.message,
    });
  }
};

/**
 * @desc    Claim a DONATE furniture listing (Accessible ONLY to VERIFIED NGOs)
 * @route   POST /api/v1/donations/claim/:id
 * @access  Private (Protected - VERIFIED NGO Only)
 */
export const claimDonation = async (req, res) => {
  try {
    const furnitureId = req.params.id;
    const { pickupDate, timeSlot, notes } = req.body;

    const furniture = await Furniture.findById(furnitureId);
    if (!furniture) {
      return res.status(404).json({
        success: false,
        message: 'Donation furniture listing not found.',
      });
    }

    if (furniture.actionType !== 'DONATE') {
      return res.status(400).json({
        success: false,
        message: 'This listing is not under the DONATE channel.',
      });
    }

    if (furniture.status !== 'AVAILABLE') {
      return res.status(400).json({
        success: false,
        message: `This donation is no longer available (Current Status: ${furniture.status}).`,
      });
    }

    const partner = req.partner || (await Partner.findOne({ userId: req.user._id }));

    // Create Pickup Schedule for NGO claim with 80G tax receipt URL
    const pickupSchedule = await PickupSchedule.create({
      furnitureId: furniture._id,
      requesterId: req.user._id,
      partnerId: partner ? partner._id : null,
      pickupDate: pickupDate || new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // Default 48h
      timeSlot: timeSlot || 'MORNING_9_12',
      status: 'SCHEDULED',
      taxReceiptUrl: `https://cloudinary.com/docs/80g_tax_receipt_${Date.now()}.pdf`,
      notes: notes || 'NGO donation claim pickup scheduled.',
    });

    // Update Furniture Status to RESERVED
    furniture.status = 'RESERVED';
    await furniture.save();

    return res.status(200).json({
      success: true,
      message: 'Donation item claimed successfully! 80G Tax Receipt generated and pickup scheduled.',
      data: {
        furniture,
        pickupSchedule,
      },
    });
  } catch (error) {
    console.error('Claim Donation Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to claim donation item.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get Matched Donations based on NGO accepted categories
 * @route   GET /api/v1/donations/matched
 * @access  Private (Protected - VERIFIED NGO)
 */
export const getMatchedDonations = async (req, res) => {
  try {
    const partner = req.partner || (await Partner.findOne({ userId: req.user._id }));

    const categoryFilter = partner && partner.acceptedCategories?.length > 0
      ? { category: { $in: partner.acceptedCategories } }
      : {};

    const matched = await Furniture.find({
      actionType: 'DONATE',
      status: 'AVAILABLE',
      ...categoryFilter,
    }).populate('ownerId', 'name email phone avatarUrl');

    return res.status(200).json({
      success: true,
      data: matched,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch matched donations.',
      error: error.message,
    });
  }
};
