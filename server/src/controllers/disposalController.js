import Furniture from '../models/Furniture.js';
import PickupSchedule from '../models/PickupSchedule.js';
import Partner from '../models/Partner.js';

/**
 * Helper: Parse hazard & bulk handling categories from furniture attributes
 */
const inferHazardCategory = (category, description = '', ageYears = 1) => {
  const descLower = description.toLowerCase();
  
  if (descLower.includes('glass') || descLower.includes('mirror') || descLower.includes('sharp')) {
    return { requiresSpecialHandling: true, hazardCategory: 'sharp_glass' };
  }
  if (descLower.includes('mould') || descLower.includes('damp') || descLower.includes('rot') || ageYears > 10) {
    return { requiresSpecialHandling: true, hazardCategory: 'mould_moisture' };
  }
  if (category === 'Sofas & Couches' || category === 'Beds & Mattresses' || descLower.includes('heavy') || descLower.includes('bulk')) {
    return { requiresSpecialHandling: true, hazardCategory: 'heavy_bulk' };
  }

  return { requiresSpecialHandling: false, hazardCategory: 'standard' };
};

/**
 * @desc    Get available DISPOSE channel listings (Accessible ONLY to VERIFIED Disposal Partners & Admins)
 * @route   GET /api/v1/disposal
 * @access  Private (Protected - VERIFIED DISPOSAL_PARTNER / ADMIN)
 */
export const getDisposalFeed = async (req, res) => {
  try {
    const { specialHandlingOnly, search, page = 1, limit = 20 } = req.query;

    const query = {
      actionType: 'DISPOSE',
      status: 'AVAILABLE',
    };

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const rawListings = await Furniture.find(query)
      .populate('ownerId', 'name email phone avatarUrl')
      .sort({ createdAt: -1 });

    // Enrich listings with Hazard & Bulk Special Handling flags
    let enriched = rawListings.map((item) => {
      const obj = item.toObject();
      const hazardInfo = inferHazardCategory(item.category, item.description, item.ageYears);
      obj.requiresSpecialHandling = hazardInfo.requiresSpecialHandling;
      obj.hazardCategory = hazardInfo.hazardCategory;
      return obj;
    });

    if (specialHandlingOnly === 'true') {
      enriched = enriched.filter((item) => item.requiresSpecialHandling);
    }

    const total = enriched.length;
    const skip = (Number(page) - 1) * Number(limit);
    const paginated = enriched.slice(skip, skip + Number(limit));

    return res.status(200).json({
      success: true,
      channel: 'DISPOSE',
      data: paginated,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get Disposal Feed Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch eco-disposal feed.',
      error: error.message,
    });
  }
};

/**
 * @desc    Book an Eco-Disposal Pickup task (Accessible ONLY to VERIFIED Disposal Partners)
 * @route   POST /api/v1/disposal/book/:id
 * @access  Private (Protected - VERIFIED DISPOSAL_PARTNER Only)
 */
export const bookDisposalPickup = async (req, res) => {
  try {
    const furnitureId = req.params.id;
    const { pickupDate, timeSlot, notes } = req.body;

    const furniture = await Furniture.findById(furnitureId);
    if (!furniture) {
      return res.status(404).json({
        success: false,
        message: 'Disposal furniture listing not found.',
      });
    }

    if (furniture.actionType !== 'DISPOSE') {
      return res.status(400).json({
        success: false,
        message: 'This listing is not under the DISPOSE channel.',
      });
    }

    if (furniture.status !== 'AVAILABLE') {
      return res.status(400).json({
        success: false,
        message: `This disposal task is no longer available (Current Status: ${furniture.status}).`,
      });
    }

    const partner = req.partner || (await Partner.findOne({ userId: req.user._id }));

    // Create Pickup Schedule with zero-landfill manifest tracking
    const pickupSchedule = await PickupSchedule.create({
      furnitureId: furniture._id,
      requesterId: req.user._id,
      partnerId: partner ? partner._id : null,
      pickupDate: pickupDate || new Date(Date.now() + 24 * 60 * 60 * 1000),
      timeSlot: timeSlot || 'MORNING_9_12',
      status: 'SCHEDULED',
      manifestUrl: `https://cloudinary.com/docs/zero_landfill_manifest_${Date.now()}.pdf`,
      notes: notes || 'Certified zero-landfill disposal breakdown transport scheduled.',
    });

    // Update Furniture Status to RESERVED
    furniture.status = 'RESERVED';
    await furniture.save();

    return res.status(200).json({
      success: true,
      message: 'Eco-Disposal pickup task booked successfully! Zero-landfill manifest generated.',
      data: {
        furniture,
        pickupSchedule,
      },
    });
  } catch (error) {
    console.error('Book Disposal Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to book eco-disposal pickup task.',
      error: error.message,
    });
  }
};

/**
 * @desc    Upload Zero-Landfill Breakdown Manifest Certificate
 * @route   PATCH /api/v1/disposal/manifest/:id
 * @access  Private (Protected - VERIFIED DISPOSAL_PARTNER)
 */
export const uploadZeroLandfillManifest = async (req, res) => {
  try {
    const { manifestUrl } = req.body;

    if (!manifestUrl) {
      return res.status(400).json({
        success: false,
        message: 'manifestUrl is required.',
      });
    }

    const pickupSchedule = await PickupSchedule.findById(req.params.id);
    if (!pickupSchedule) {
      return res.status(404).json({
        success: false,
        message: 'Pickup schedule not found.',
      });
    }

    pickupSchedule.manifestUrl = manifestUrl;
    pickupSchedule.status = 'COMPLETED';
    await pickupSchedule.save();

    // Mark furniture as COMPLETED
    await Furniture.findByIdAndUpdate(pickupSchedule.furnitureId, { status: 'COMPLETED' });

    return res.status(200).json({
      success: true,
      message: 'Zero-landfill manifest certificate uploaded & disposal completed successfully!',
      data: pickupSchedule,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to upload zero-landfill manifest.',
      error: error.message,
    });
  }
};
