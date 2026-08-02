import express from 'express';
import { sendVerificationOtp, verifyOtp, resendVerificationOtp, sendTestEmail } from '../controllers/emailController.js';

const router = express.Router();

router.post('/send-verification', sendVerificationOtp);
router.post('/verify', verifyOtp);
router.post('/resend', resendVerificationOtp);

// Task 5: Direct Brevo SMTP Test Endpoint
router.post('/test', sendTestEmail);

export default router;
