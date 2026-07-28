import Furniture from '../models/Furniture.js';

/**
 * Helper: Compute sustainability impact estimates based on category & action
 */
const calculateSustainabilityImpact = (category, actionType) => {
  const weightMap = {
    'Chairs & Seating': 12,
    'Tables & Desks': 25,
    'Sofas & Couches': 45,
    'Beds & Mattresses': 40,
    'Storage & Cabinets': 35,
    'Outdoor': 15,
    'Decor & Others': 8,
  };

  const estWeightKg = weightMap[category] || 20;

  const co2MultiplierMap = {
    SELL: 2.0,
    DONATE: 2.2,
    RECYCLE: 1.5,
    DISPOSE: 0.5,
  };

  const multiplier = co2MultiplierMap[actionType] || 1.5;
  const co2SavedEstimate = Math.round(estWeightKg * multiplier);

  return { estWeightKg, co2SavedEstimate };
};

/**
 * @desc    Create a new furniture listing
 * @route   POST /api/v1/furniture
 * @access  Private (Protected)
 */
export const createFurniture = async (req, res) => {
  try {
    const {
      title,
      category,
      description,
      condition,
      ageYears,
      images,
      longitude,
      latitude,
      address,
      formattedAddress,
      actionType,
      price,
    } = req.body;

    if (!title || !category || !description || !condition || !actionType) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title, category, description, condition, and actionType.',
      });
    }

    if (actionType === 'SELL' && (price === undefined || price === null || price < 0)) {
      return res.status(400).json({
        success: false,
        message: 'Price is required and must be non-negative when actionType is SELL.',
      });
    }

    const defaultImages = [
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80',
    ];

    const imageList = Array.isArray(images) && images.length > 0 ? images : defaultImages;

    const lng = longitude ? parseFloat(longitude) : 77.5946;
    const lat = latitude ? parseFloat(latitude) : 12.9716;
    const finalAddress = formattedAddress || address || 'Bengaluru, India';

    const sustainabilityImpact = calculateSustainabilityImpact(category, actionType);

    const furniture = await Furniture.create({
      title,
      category,
      description,
      condition,
      ageYears: ageYears ? Number(ageYears) : 1,
      images: imageList,
      location: {
        type: 'Point',
        coordinates: [lng, lat],
        address: finalAddress,
      },
      ownerId: req.user._id,
      actionType,
      price: actionType === 'SELL' ? Number(price) : undefined,
      status: 'AVAILABLE',
      sustainabilityImpact,
    });

    return res.status(201).json({
      success: true,
      message: 'Furniture listing created successfully.',
      data: furniture,
    });
  } catch (error) {
    console.error('Create Furniture Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create furniture listing.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get all active furniture listings with filters (General query)
 * @route   GET /api/v1/furniture
 * @access  Public
 */
export const getAllFurniture = async (req, res) => {
  try {
    const { actionType, category, search, city, status, page = 1, limit = 20 } = req.query;

    const query = {};

    if (actionType) query.actionType = actionType;
    if (category) query.category = category;
    if (status) {
      query.status = status;
    } else {
      query.status = 'AVAILABLE';
    }

    if (city) {
      query['location.address'] = { $regex: city, $options: 'i' };
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const listings = await Furniture.find(query)
      .populate('ownerId', 'name email avatarUrl role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await Furniture.countDocuments(query);

    return res.status(200).json({
      success: true,
      data: listings,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get All Furniture Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch furniture listings.',
      error: error.message,
    });
  }
};

/**
 * @desc    Browse & Buy Feed - STRICTLY filters actionType: 'SELL' only!
 *          DONATE, RECYCLE, DISPOSE listings NEVER appear in this feed.
 * @route   GET /api/v1/furniture/browse-buy
 * @access  Public
 */
export const getBrowseBuyListings = async (req, res) => {
  try {
    const { category, condition, city, minPrice, maxPrice, search, sort = 'newest', page = 1, limit = 20 } = req.query;

    // STRICT CHANNEL ISOLATION RULE: actionType MUST be 'SELL'
    const query = {
      actionType: 'SELL',
      status: 'AVAILABLE',
    };

    if (category && category !== 'All') {
      query.category = category;
    }

    if (condition && condition !== 'All') {
      query.condition = condition;
    }

    if (city && city.trim()) {
      query['location.address'] = { $regex: city.trim(), $options: 'i' };
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') sortOption = { price: 1 };
    if (sort === 'price_desc') sortOption = { price: -1 };
    if (sort === 'oldest') sortOption = { createdAt: 1 };

    const skip = (Number(page) - 1) * Number(limit);

    const listings = await Furniture.find(query)
      .populate('ownerId', 'name email avatarUrl role')
      .sort(sortOption)
      .skip(skip)
      .limit(Number(limit));

    const total = await Furniture.countDocuments(query);

    return res.status(200).json({
      success: true,
      channel: 'SELL',
      data: listings,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Browse Buy Feed Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch Browse & Buy marketplace listings.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get furniture details by ID
 * @route   GET /api/v1/furniture/:id
 * @access  Public
 */
export const getFurnitureById = async (req, res) => {
  try {
    const furniture = await Furniture.findById(req.params.id).populate(
      'ownerId',
      'name email phone avatarUrl role'
    );

    if (!furniture) {
      return res.status(404).json({
        success: false,
        message: 'Furniture listing not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: furniture,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching furniture listing details.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get listings owned by the logged-in user
 * @route   GET /api/v1/furniture/my-listings
 * @access  Private (Protected)
 */
export const getMyListings = async (req, res) => {
  try {
    const listings = await Furniture.find({ ownerId: req.user._id }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: listings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch your listings.',
      error: error.message,
    });
  }
};

/**
 * @desc    Update a furniture listing
 * @route   PUT /api/v1/furniture/:id
 * @access  Private (Protected - Owner or Admin)
 */
export const updateFurniture = async (req, res) => {
  try {
    let furniture = await Furniture.findById(req.params.id);

    if (!furniture) {
      return res.status(404).json({
        success: false,
        message: 'Furniture listing not found.',
      });
    }

    if (furniture.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this listing.',
      });
    }

    const fieldsToUpdate = { ...req.body };

    if (fieldsToUpdate.actionType === 'SELL' && fieldsToUpdate.price !== undefined) {
      if (fieldsToUpdate.price < 0) {
        return res.status(400).json({
          success: false,
          message: 'Price cannot be negative.',
        });
      }
    }

    furniture = await Furniture.findByIdAndUpdate(req.params.id, fieldsToUpdate, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      success: true,
      message: 'Furniture listing updated successfully.',
      data: furniture,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update furniture listing.',
      error: error.message,
    });
  }
};

/**
 * @desc    Delete a furniture listing
 * @route   DELETE /api/v1/furniture/:id
 * @access  Private (Protected - Owner or Admin)
 */
export const deleteFurniture = async (req, res) => {
  try {
    const furniture = await Furniture.findById(req.params.id);

    if (!furniture) {
      return res.status(404).json({
        success: false,
        message: 'Furniture listing not found.',
      });
    }

    if (furniture.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this listing.',
      });
    }

    await Furniture.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Furniture listing deleted successfully.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete furniture listing.',
      error: error.message,
    });
  }
};
