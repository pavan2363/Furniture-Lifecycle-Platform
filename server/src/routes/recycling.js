import express from 'express';
import {
  getRecyclingFeed,
  claimRecyclingBatch,
  getMaterialMetrics,
} from '../controllers/recyclingController.js';
import { protect, authorize, requireVerifiedPartner } from '../middleware/auth.js';

const router = express.Router();

// Public metric endpoint
router.get('/metrics', getMaterialMetrics);

// Protected routes (Requires Auth + RECYCLER/ADMIN Role + VERIFIED Partner Status)
router.get('/', protect, authorize('RECYCLER', 'ADMIN'), requireVerifiedPartner, getRecyclingFeed);
router.post('/claim/:id', protect, authorize('RECYCLER'), requireVerifiedPartner, claimRecyclingBatch);

export default router;
