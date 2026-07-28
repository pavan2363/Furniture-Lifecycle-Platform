import express from 'express';
import {
  createPurchaseRequest,
  getSellerRequests,
  getBuyerRequests,
  respondToPurchaseRequest,
  completePurchaseTransaction,
} from '../controllers/purchaseController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Protected routes
router.use(protect);

router.post('/', createPurchaseRequest);
router.get('/seller', getSellerRequests);
router.get('/buyer', getBuyerRequests);
router.patch('/:id/respond', respondToPurchaseRequest);
router.patch('/:id/complete', completePurchaseTransaction);

export default router;
