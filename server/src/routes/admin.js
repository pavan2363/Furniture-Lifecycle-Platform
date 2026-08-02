import express from 'express';
import {
  getPendingPartners,
  reviewPartnerAccreditation,
  toggleUserSuspension,
  getAnalytics,
  getEmailLogs,
  resendFailedEmail,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Admin-only routes
router.use(protect, authorize('ADMIN'));

router.get('/partners/pending', getPendingPartners);
router.patch('/partners/:id/review', reviewPartnerAccreditation);

router.patch('/users/:id/suspend', toggleUserSuspension);
router.get('/analytics', getAnalytics);

// Phase 9: Admin Email Audit Logs & Resend
router.get('/email-logs', getEmailLogs);
router.post('/email-logs/:id/resend', resendFailedEmail);

export default router;
