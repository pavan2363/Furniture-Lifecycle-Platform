import express from 'express';
import {
  getDonateListings,
  claimDonation,
  getMatchedDonations,
} from '../controllers/donationController.js';
import { protect, authorize, requireVerifiedPartner } from '../middleware/auth.js';

const router = express.Router();

// Protected routes (Requires Auth + NGO/ADMIN Role + VERIFIED Partner Status)
router.use(protect);

router.get('/', authorize('NGO', 'ADMIN'), requireVerifiedPartner, getDonateListings);
router.post('/claim/:id', authorize('NGO'), requireVerifiedPartner, claimDonation);
router.get('/matched', authorize('NGO'), requireVerifiedPartner, getMatchedDonations);

export default router;
