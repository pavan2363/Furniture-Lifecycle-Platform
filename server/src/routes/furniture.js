import express from 'express';
import {
  createFurniture,
  getAllFurniture,
  getBrowseBuyListings,
  getFurnitureById,
  getMyListings,
  updateFurniture,
  deleteFurniture,
} from '../controllers/furnitureController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.get('/', getAllFurniture);
router.get('/browse-buy', getBrowseBuyListings);
router.get('/my-listings', protect, getMyListings);
router.get('/:id', getFurnitureById);

// Protected routes
router.post('/', protect, createFurniture);
router.put('/:id', protect, updateFurniture);
router.delete('/:id', protect, deleteFurniture);

export default router;
