import express from 'express';
import {
  getDisposalFeed,
  bookDisposalPickup,
  uploadZeroLandfillManifest,
} from '../controllers/disposalController.js';
import { protect, authorize, requireVerifiedPartner } from '../middleware/auth.js';

const router = express.Router();

// Protected routes (Requires Auth + DISPOSAL_PARTNER/ADMIN Role + VERIFIED Partner Status)
router.use(protect);

router.get('/', authorize('DISPOSAL_PARTNER', 'ADMIN'), requireVerifiedPartner, getDisposalFeed);
router.post('/book/:id', authorize('DISPOSAL_PARTNER'), requireVerifiedPartner, bookDisposalPickup);
router.patch('/manifest/:id', authorize('DISPOSAL_PARTNER'), requireVerifiedPartner, uploadZeroLandfillManifest);

export default router;
