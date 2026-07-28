import PurchaseRequest from '../models/PurchaseRequest.js';
import Furniture from '../models/Furniture.js';
import { notificationService } from '../services/notificationService.js';

/**
 * @desc    Create a new purchase request / offer for a SELL item
 * @route   POST /api/v1/purchase-requests
 * @access  Private (Protected)
 */
export const createPurchaseRequest = async (req, res) => {
  try {
    const { furnitureId, offeredPrice, message } = req.body;

    if (!furnitureId) {
      return res.status(400).json({
        success: false,
        message: 'furnitureId is required.',
      });
    }

    const furniture = await Furniture.findById(furnitureId);
    if (!furniture) {
      return res.status(404).json({
        success: false,
        message: 'Furniture listing not found.',
      });
    }

    if (furniture.actionType !== 'SELL') {
      return res.status(400).json({
        success: false,
        message: 'Purchase requests can only be placed on SELL channel listings.',
      });
    }

    if (furniture.status !== 'AVAILABLE') {
      return res.status(400).json({
        success: false,
        message: `Furniture is no longer available (Current Status: ${furniture.status}).`,
      });
    }

    if (furniture.ownerId.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot submit a purchase request for your own listing.',
      });
    }

    const existingReq = await PurchaseRequest.findOne({
      furnitureId,
      requesterId: req.user._id,
      status: 'PENDING',
    });

    if (existingReq) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active pending purchase request for this item.',
      });
    }

    const purchaseReq = await PurchaseRequest.create({
      furnitureId,
      requesterId: req.user._id,
      offeredPrice: offeredPrice !== undefined ? Number(offeredPrice) : furniture.price,
      message: message || 'Hi, I would like to purchase this item.',
      status: 'PENDING',
      paymentStatus: 'ESCROW_HOLD',
    });

    // 1. Notify Seller
    await notificationService.notify({
      userId: furniture.ownerId,
      title: 'New Purchase Offer Received!',
      message: `Buyer submitted a purchase offer of ₹${purchaseReq.offeredPrice} for '${furniture.title}'.`,
      type: 'PURCHASE_OFFER',
    });

    // 2. Notify Buyer
    await notificationService.notify({
      userId: req.user._id,
      title: 'Escrow Purchase Request Created!',
      message: `Your purchase offer of ₹${purchaseReq.offeredPrice} for '${furniture.title}' has been created with Escrow Hold.`,
      type: 'PURCHASE_OFFER',
    });

    return res.status(201).json({
      success: true,
      message: 'Purchase request submitted successfully with Escrow Hold.',
      data: purchaseReq,
    });
  } catch (error) {
    console.error('Create Purchase Request Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create purchase request.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get purchase requests received by seller
 * @route   GET /api/v1/purchase-requests/seller
 * @access  Private (Protected)
 */
export const getSellerRequests = async (req, res) => {
  try {
    const sellerFurnitureIds = await Furniture.find({ ownerId: req.user._id }).distinct('_id');

    const requests = await PurchaseRequest.find({ furnitureId: { $in: sellerFurnitureIds } })
      .populate('furnitureId', 'title price images actionType status')
      .populate('requesterId', 'name email phone avatarUrl')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch seller purchase requests.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get purchase requests sent by buyer
 * @route   GET /api/v1/purchase-requests/buyer
 * @access  Private (Protected)
 */
export const getBuyerRequests = async (req, res) => {
  try {
    const requests = await PurchaseRequest.find({ requesterId: req.user._id })
      .populate('furnitureId', 'title price images actionType status ownerId')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch buyer purchase requests.',
      error: error.message,
    });
  }
};

/**
 * @desc    Seller responds (ACCEPT / REJECT) to a purchase request
 * @route   PATCH /api/v1/purchase-requests/:id/respond
 * @access  Private (Protected - Seller Only)
 */
export const respondToPurchaseRequest = async (req, res) => {
  try {
    const { action } = req.body; // 'ACCEPT' or 'REJECT'

    if (!['ACCEPT', 'REJECT'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Action must be 'ACCEPT' or 'REJECT'.",
      });
    }

    const purchaseReq = await PurchaseRequest.findById(req.params.id).populate('furnitureId');
    if (!purchaseReq) {
      return res.status(404).json({
        success: false,
        message: 'Purchase request not found.',
      });
    }

    const furniture = await Furniture.findById(purchaseReq.furnitureId._id);
    if (furniture.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to respond to this purchase request.',
      });
    }

    if (action === 'ACCEPT') {
      purchaseReq.status = 'ACCEPTED';
      furniture.status = 'RESERVED'; // Move status: AVAILABLE -> RESERVED
      await furniture.save();

      // Notify Buyer
      await notificationService.notify({
        userId: purchaseReq.requesterId,
        title: 'Purchase Request Accepted!',
        message: `Seller accepted your purchase offer for '${furniture.title}'. Escrow funds remain locked pending pickup.`,
        type: 'PURCHASE_OFFER',
      });
    } else {
      purchaseReq.status = 'REJECTED';
      purchaseReq.paymentStatus = 'REFUNDED';

      // Notify Buyer
      await notificationService.notify({
        userId: purchaseReq.requesterId,
        title: 'Purchase Request Declined',
        message: `Seller declined your offer for '${furniture.title}'. Escrow funds have been refunded to your account.`,
        type: 'PURCHASE_OFFER',
      });
    }

    await purchaseReq.save();

    return res.status(200).json({
      success: true,
      message: `Purchase request ${action === 'ACCEPT' ? 'accepted' : 'rejected'} successfully.`,
      data: purchaseReq,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to respond to purchase request.',
      error: error.message,
    });
  }
};

/**
 * @desc    Complete transaction (Handover complete)
 * @route   PATCH /api/v1/purchase-requests/:id/complete
 * @access  Private (Protected - Seller or Buyer)
 */
export const completePurchaseTransaction = async (req, res) => {
  try {
    const purchaseReq = await PurchaseRequest.findById(req.params.id);
    if (!purchaseReq) {
      return res.status(404).json({
        success: false,
        message: 'Purchase request not found.',
      });
    }

    const furniture = await Furniture.findById(purchaseReq.furnitureId);
    if (!furniture) {
      return res.status(404).json({
        success: false,
        message: 'Associated furniture listing not found.',
      });
    }

    const isOwner = furniture.ownerId.toString() === req.user._id.toString();
    const isBuyer = purchaseReq.requesterId.toString() === req.user._id.toString();

    if (!isOwner && !isBuyer && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to complete this transaction.',
      });
    }

    purchaseReq.status = 'ACCEPTED';
    purchaseReq.paymentStatus = 'RELEASED_TO_SELLER';
    await purchaseReq.save();

    furniture.status = 'COMPLETED'; // Move status: RESERVED -> COMPLETED
    await furniture.save();

    // Notify Both Parties
    await notificationService.notify({
      userId: furniture.ownerId,
      title: 'Escrow Funds Released to Seller!',
      message: `Handover complete. Escrow funds of ₹${purchaseReq.offeredPrice} released to your account.`,
      type: 'TRANSACTION_COMPLETED',
    });

    await notificationService.notify({
      userId: purchaseReq.requesterId,
      title: 'Transaction Completed Successfully!',
      message: `Handover complete for '${furniture.title}'. Thank you for using Furniture LifeCycle!`,
      type: 'TRANSACTION_COMPLETED',
    });

    return res.status(200).json({
      success: true,
      message: 'Transaction completed successfully! Item status updated to COMPLETED.',
      data: { purchaseReq, furniture },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to complete transaction.',
      error: error.message,
    });
  }
};
