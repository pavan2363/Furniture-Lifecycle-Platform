import Furniture from '../models/Furniture.js';
import PickupSchedule from '../models/PickupSchedule.js';
import Partner from '../models/Partner.js';

/**
 * Helper: Map furniture category to primary recyclable material type
 */
const inferMaterialType = (category, description = '') => {
  const descLower = description.toLowerCase();
  if (descLower.includes('metal') || descLower.includes('iron') || descLower.includes('steel') || descLower.includes('aluminum')) {
    return 'metal';
  }
  if (descLower.includes('wood') || descLower.includes('timber') || descLower.includes('teak') || descLower.includes('oak')) {
    return 'wood';
  }
  if (descLower.includes('foam') || descLower.includes('upholstery') || descLower.includes('leather') || descLower.includes('fabric')) {
    return 'upholstery';
  }

  const categoryMap = {
    'Tables & Desks': 'wood',
    'Storage & Cabinets': 'wood',
    'Beds & Mattresses': 'metal',
    'Chairs & Seating': 'upholstery',
    'Sofas & Couches': 'upholstery',
  };

  return categoryMap[category] || 'mixed';
};

/**
 * @desc    Get available RECYCLE channel listings (Accessible ONLY to VERIFIED Recyclers & Admins)
 * @route   GET /api/v1/recycling
 * @access  Private (Protected - VERIFIED RECYCLER / ADMIN)
 */
export const getRecyclingFeed = async (req, res) => {
  try {
    const { materialType, search, page = 1, limit = 20 } = req.query;

    const query = {
      actionType: 'RECYCLE',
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

    // Enrich listings with materialType tag
    let enriched = rawListings.map((item) => {
      const obj = item.toObject();
      obj.materialType = inferMaterialType(item.category, item.description);
      return obj;
    });

    // Material-type filtering
    if (materialType && materialType !== 'All') {
      enriched = enriched.filter((item) => item.materialType === materialType.toLowerCase());
    }

    const total = enriched.length;
    const skip = (Number(page) - 1) * Number(limit);
    const paginated = enriched.slice(skip, skip + Number(limit));

    return res.status(200).json({
      success: true,
      channel: 'RECYCLE',
      data: paginated,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get Recycling Feed Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch recycling material feed.',
      error: error.message,
    });
  }
};

/**
 * @desc    Claim/Bid for a RECYCLE material batch (Accessible ONLY to VERIFIED Recyclers)
 * @route   POST /api/v1/recycling/claim/:id
 * @access  Private (Protected - VERIFIED RECYCLER Only)
 */
export const claimRecyclingBatch = async (req, res) => {
  try {
    const furnitureId = req.params.id;
    const { pickupDate, timeSlot, notes } = req.body;

    const furniture = await Furniture.findById(furnitureId);
    if (!furniture) {
      return res.status(404).json({
        success: false,
        message: 'Recycling furniture listing not found.',
      });
    }

    if (furniture.actionType !== 'RECYCLE') {
      return res.status(400).json({
        success: false,
        message: 'This listing is not under the RECYCLE channel.',
      });
    }

    if (furniture.status !== 'AVAILABLE') {
      return res.status(400).json({
        success: false,
        message: `This recycling batch is no longer available (Current Status: ${furniture.status}).`,
      });
    }

    const partner = req.partner || (await Partner.findOne({ userId: req.user._id }));

    // Create Pickup Schedule with recycling manifest details
    const pickupSchedule = await PickupSchedule.create({
      furnitureId: furniture._id,
      requesterId: req.user._id,
      partnerId: partner ? partner._id : null,
      pickupDate: pickupDate || new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      timeSlot: timeSlot || 'AFTERNOON_12_3',
      status: 'SCHEDULED',
      manifestUrl: `https://cloudinary.com/docs/recycling_manifest_${Date.now()}.pdf`,
      notes: notes || 'Recycler raw material pickup scheduled for extraction processing.',
    });

    // Update Furniture Status to RESERVED
    furniture.status = 'RESERVED';
    await furniture.save();

    return res.status(200).json({
      success: true,
      message: 'Recycling material batch claimed successfully! Transport manifest generated.',
      data: {
        furniture,
        pickupSchedule,
      },
    });
  } catch (error) {
    console.error('Claim Recycling Batch Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to claim recycling batch.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get Material Recycling Metrics Summary
 * @route   GET /api/v1/recycling/metrics
 * @access  Public
 */
export const getMaterialMetrics = async (req, res) => {
  try {
    const recycledItems = await Furniture.find({ actionType: 'RECYCLE', status: 'COMPLETED' });

    let totalWeightKg = 0;
    const materialBreakdown = { wood: 0, metal: 0, upholstery: 0, mixed: 0 };

    recycledItems.forEach((item) => {
      const weight = item.sustainabilityImpact?.estWeightKg || 20;
      totalWeightKg += weight;
      const type = inferMaterialType(item.category, item.description);
      materialBreakdown[type] = (materialBreakdown[type] || 0) + weight;
    });

    return res.status(200).json({
      success: true,
      data: {
        totalRecycledTonnageKg: totalWeightKg,
        completedBatches: recycledItems.length,
        materialBreakdown,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch recycling metrics.',
      error: error.message,
    });
  }
};
