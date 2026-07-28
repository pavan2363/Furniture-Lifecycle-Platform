import express from 'express';
import { analyzeFurnitureAI } from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// AI analysis endpoint (Public or Protected)
router.post('/analyze', analyzeFurnitureAI);

export default router;
