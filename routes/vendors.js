import express from 'express';
import { protect, restrictTo } from '../middleware/auth.js';
import {
  getAllVendors, getVendorById, getVendorByUserId,
  getAvailableSlots, updateVendorProfile, addVendorImages,
  removeVendorImage, getVendorDashboard, rateVendor,
} from '../controller/VendorController.js';
import { uploadProfile, uploadVendorImages } from '../config/cloudinary.js';

export const vendorRouter = express.Router();

// Public
vendorRouter.get('/',                      getAllVendors);
vendorRouter.get('/by-user/:userId',       getVendorByUserId);
vendorRouter.get('/:id',                   getVendorById);
vendorRouter.get('/:id/available-slots',   protect, getAvailableSlots);

// Vendor only
vendorRouter.get('/me/dashboard',          protect, restrictTo('vendor'), getVendorDashboard);
vendorRouter.put('/me/profile',            protect, restrictTo('vendor'), updateVendorProfile);
vendorRouter.post('/me/images',            protect, restrictTo('vendor'), uploadVendorImages.array('images', 4), addVendorImages);
vendorRouter.delete('/me/images',          protect, restrictTo('vendor'), removeVendorImage);

// Customer only
vendorRouter.post('/:vendorId/rate',       protect, restrictTo('customer'), rateVendor);
