import express from 'express';
import {
  getPendingPartners,
  reviewPartnerAccreditation,
  getAllListingsAdmin,
  moderateListing,
  getUsersAdmin,
  toggleUserSuspension,
  getGlobalAnalytics,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Admin-only routes
router.use(protect, authorize('ADMIN'));

router.get('/partners/pending', getPendingPartners);
router.patch('/partners/:id/review', reviewPartnerAccreditation);

router.get('/listings', getAllListingsAdmin);
router.patch('/listings/:id/moderate', moderateListing);

router.get('/users', getUsersAdmin);
router.patch('/users/:id/suspend', toggleUserSuspension);

router.get('/analytics', getGlobalAnalytics);

export default router;
