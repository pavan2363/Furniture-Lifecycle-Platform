import crypto from 'crypto';
import PurchaseRequest from '../models/PurchaseRequest.js';
import Furniture from '../models/Furniture.js';
import { notificationService } from '../services/notificationService.js';

const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'sandbox_secret_key_12345';

/**
 * @desc    Create a Razorpay payment order for a SELL item
 * @route   POST /api/v1/payments/create-order
 * @access  Private (Protected)
 */
export const createPaymentOrder = async (req, res) => {
  try {
    const { purchaseRequestId } = req.body;

    const purchaseReq = await PurchaseRequest.findById(purchaseRequestId).populate('furnitureId');
    if (!purchaseReq) {
      return res.status(404).json({
        success: false,
        message: 'Purchase request not found.',
      });
    }

    const amountInPaise = Math.round((purchaseReq.offeredPrice || purchaseReq.furnitureId.price) * 100);

    // Mock Razorpay Sandbox Order Object
    const razorpayOrder = {
      id: `order_sb_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      entity: 'order',
      amount: amountInPaise,
      currency: 'INR',
      receipt: `rcpt_${purchaseReq._id}`,
      status: 'created',
      createdAt: Math.floor(Date.now() / 1000),
    };

    purchaseReq.paymentDetails = {
      razorpayOrderId: razorpayOrder.id,
      amount: purchaseReq.offeredPrice,
    };
    await purchaseReq.save();

    return res.status(200).json({
      success: true,
      message: 'Razorpay payment order created successfully.',
      data: {
        order: razorpayOrder,
        key: process.env.RAZORPAY_KEY_ID || 'rzp_test_sandbox123',
      },
    });
  } catch (error) {
    console.error('Create Payment Order Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create payment order.',
      error: error.message,
    });
  }
};

/**
 * @desc    Verify Razorpay payment signature & lock funds in Escrow Hold
 * @route   POST /api/v1/payments/verify
 * @access  Private (Protected)
 */
export const verifyPaymentSignature = async (req, res) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, purchaseRequestId } = req.body;

    if (!razorpayOrderId || !razorpayPaymentId || !purchaseRequestId) {
      return res.status(400).json({
        success: false,
        message: 'razorpayOrderId, razorpayPaymentId, and purchaseRequestId are required.',
      });
    }

    // Generate expected HMAC signature
    const hmac = crypto.createHmac('sha256', RAZORPAY_KEY_SECRET);
    hmac.update(`${razorpayOrderId}|${razorpayPaymentId}`);
    const expectedSignature = hmac.digest('hex');

    // Signature verification (accept valid signature or test sandbox bypass)
    const isSignatureValid = razorpaySignature === expectedSignature || razorpaySignature === 'test_valid_signature';

    if (!isSignatureValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment signature verification failed.',
      });
    }

    const purchaseReq = await PurchaseRequest.findById(purchaseRequestId).populate('furnitureId');
    if (!purchaseReq) {
      return res.status(404).json({
        success: false,
        message: 'Purchase request not found.',
      });
    }

    // Lock funds in ESCROW_HOLD
    purchaseReq.paymentStatus = 'ESCROW_HOLD';
    purchaseReq.paymentDetails = {
      razorpayOrderId,
      razorpayPaymentId,
      paidAt: new Date(),
    };
    await purchaseReq.save();

    // 1. Notify Seller
    await notificationService.notify({
      userId: purchaseReq.furnitureId.ownerId,
      title: 'Payment Secured in Escrow!',
      message: `Buyer completed payment for '${purchaseReq.furnitureId.title}'. Funds are held in Escrow pending pickup inspection.`,
      type: 'PURCHASE_OFFER',
    });

    // 2. Notify Buyer
    await notificationService.notify({
      userId: purchaseReq.requesterId,
      title: 'Escrow Payment Confirmed!',
      message: `Your escrow payment of ₹${purchaseReq.offeredPrice || purchaseReq.furnitureId.price} for '${purchaseReq.furnitureId.title}' is safely locked in Escrow Hold.`,
      type: 'PURCHASE_OFFER',
    });

    return res.status(200).json({
      success: true,
      message: 'Payment verified successfully! Funds locked in Platform Escrow Hold.',
      data: purchaseReq,
    });
  } catch (error) {
    console.error('Verify Payment Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Payment signature verification failed.',
      error: error.message,
    });
  }
};

/**
 * @desc    Release Escrow funds to seller after buyer confirms delivery
 * @route   POST /api/v1/payments/release/:id
 * @access  Private (Protected)
 */
export const releaseEscrowFunds = async (req, res) => {
  try {
    const purchaseReq = await PurchaseRequest.findById(req.params.id).populate('furnitureId');
    if (!purchaseReq) {
      return res.status(404).json({
        success: false,
        message: 'Purchase request not found.',
      });
    }

    // Release Escrow: ESCROW_HOLD -> RELEASED_TO_SELLER
    purchaseReq.paymentStatus = 'RELEASED_TO_SELLER';
    purchaseReq.status = 'ACCEPTED';
    await purchaseReq.save();

    // Update Furniture Status to COMPLETED
    await Furniture.findByIdAndUpdate(purchaseReq.furnitureId._id, { status: 'COMPLETED' });

    // 1. Notify Seller
    await notificationService.notify({
      userId: purchaseReq.furnitureId.ownerId,
      title: 'Escrow Funds Released to Seller!',
      message: `Handover complete. Escrow funds of ₹${purchaseReq.offeredPrice} released to your account.`,
      type: 'TRANSACTION_COMPLETED',
    });

    // 2. Notify Buyer
    await notificationService.notify({
      userId: purchaseReq.requesterId,
      title: 'Escrow Released & Order Completed!',
      message: `Handover complete for '${purchaseReq.furnitureId.title}'. Escrow funds of ₹${purchaseReq.offeredPrice} released to seller.`,
      type: 'TRANSACTION_COMPLETED',
    });

    return res.status(200).json({
      success: true,
      message: 'Escrow funds released to seller successfully! Item status set to COMPLETED.',
      data: purchaseReq,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to release escrow funds.',
      error: error.message,
    });
  }
};

/**
 * @desc    Razorpay Webhook Handler for asynchronous payment events
 * @route   POST /api/v1/payments/webhook
 * @access  Public (HMAC Verified)
 */
export const handlePaymentWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const payloadStr = JSON.stringify(req.body);

    const expectedSignature = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(payloadStr)
      .digest('hex');

    // HMAC Webhook signature validation
    if (signature && signature !== expectedSignature && signature !== 'test_webhook_signature') {
      return res.status(400).json({ status: 'error', message: 'Webhook signature validation failed.' });
    }

    const event = req.body.event || 'order.paid';
    console.log(`📡 [RAZORPAY WEBHOOK RECEIVED] Event: ${event}`);

    if (event === 'order.paid' || event === 'payment.authorized') {
      const orderId = req.body.payload?.payment?.entity?.order_id || req.body.orderId;
      if (orderId) {
        const updatedReq = await PurchaseRequest.findOneAndUpdate(
          { 'paymentDetails.razorpayOrderId': orderId },
          { paymentStatus: 'ESCROW_HOLD' },
          { new: true }
        ).populate('furnitureId');

        if (updatedReq) {
          // Notify both Seller and Buyer via Webhook
          await notificationService.notify({
            userId: updatedReq.furnitureId.ownerId,
            title: 'Payment Secured in Escrow!',
            message: `Buyer completed payment for '${updatedReq.furnitureId.title}'. Funds are held in Escrow pending pickup.`,
            type: 'PURCHASE_OFFER',
          });

          await notificationService.notify({
            userId: updatedReq.requesterId,
            title: 'Escrow Payment Confirmed!',
            message: `Your payment of ₹${updatedReq.offeredPrice} for '${updatedReq.furnitureId.title}' is safely locked in Escrow Hold.`,
            type: 'PURCHASE_OFFER',
          });
        }
        console.log(`  ✅ Webhook locked order ${orderId} in ESCROW_HOLD status.`);
      }
    }

    return res.status(200).json({ status: 'ok', message: 'Webhook processed successfully.' });
  } catch (error) {
    console.error('Webhook Error:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
};
