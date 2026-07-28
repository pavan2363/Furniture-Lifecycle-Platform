import express from 'express';
import {
  createPaymentOrder,
  verifyPaymentSignature,
  releaseEscrowFunds,
  handlePaymentWebhook,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Public Webhook route (HMAC Signature Verified)
router.post('/webhook', handlePaymentWebhook);

// Protected routes
router.use(protect);

router.post('/create-order', createPaymentOrder);
router.post('/verify', verifyPaymentSignature);
router.post('/release/:id', releaseEscrowFunds);

export default router;
